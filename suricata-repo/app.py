import os
import logging
from datetime import datetime, timedelta
from flask import Flask, render_template, request, jsonify, redirect, url_for, flash, session
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from flask_wtf.csrf import CSRFProtect
from flask_socketio import SocketIO, emit
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy.orm import DeclarativeBase
import subprocess
import threading
import time
import json

# Import our services
from network_monitor import NetworkMonitor
from honeypot_service import HoneypotService

# Set up logging
logging.basicConfig(level=logging.DEBUG)

class Base(DeclarativeBase):
    pass

# Initialize Flask app
app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "suricata-portal-secret-key-2024")

# Database configuration
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    'pool_pre_ping': True,
    "pool_recycle": 300,
}

# Initialize extensions
db = SQLAlchemy(app, model_class=Base)
migrate = Migrate(app, db)
csrf = CSRFProtect(app)
socketio = SocketIO(app, cors_allowed_origins="*")
CORS(app)

# Flask-Login setup
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'
login_manager.login_message = 'Please log in to access this page.'
login_manager.login_message_category = 'info'

# Configuration
class Config:
    TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "YOUR_TELEGRAM_BOT_TOKEN")
    TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "YOUR_TELEGRAM_CHAT_ID")
    ROUTER_IP = os.getenv("ROUTER_IP", "192.168.1.1")
    ROUTER_USER = os.getenv("ROUTER_USER", "admin")
    ROUTER_PASS = os.getenv("ROUTER_PASS", "admin")
    # Support multiple network ranges: comma-separated
    # Example: "192.168.1.0/24,10.0.0.0/24,172.16.0.0/24"
    NETWORK_RANGE = os.getenv("NETWORK_RANGE", "192.168.1.0/24,10.0.0.0/24,172.16.0.0/24")
    SURICATA_SERVICE = "suricata"
    EVE_LOG_PATH = "/var/log/suricata/eve.json"
    SCAN_INTERVAL = 300  # 5 minutes
    ALERT_CHECK_INTERVAL = 60  # 1 minute

# Import and initialize models
from models import init_models
model_classes = init_models(db)
User = model_classes['User']
APIKey = model_classes['APIKey']
NetworkDevice = model_classes['NetworkDevice']
OpenPort = model_classes['OpenPort']

# Import API routes and WebSocket events
try:
    from api_routes import api_bp
    app.register_blueprint(api_bp)
    print("API routes registered successfully")
except ImportError as e:
    print(f"Failed to import API routes: {e}")

# Import WebSocket events
try:
    from websocket_events import start_background_monitoring
    # Start background monitoring in a separate thread
    def init_background_monitoring():
        time.sleep(5)  # Wait for app to fully initialize
        start_background_monitoring()
    
    monitoring_thread = threading.Thread(target=init_background_monitoring)
    monitoring_thread.daemon = True
    monitoring_thread.start()
    print("Background monitoring initialized")
except ImportError as e:
    print(f"Failed to import WebSocket events: {e}")
SecurityAlert = model_classes['SecurityAlert']
HoneypotInteraction = model_classes['HoneypotInteraction']
AuditLog = model_classes['AuditLog']
SystemConfiguration = model_classes['SystemConfiguration']

# Global instances
network_monitor = NetworkMonitor(Config)
honeypot_service = HoneypotService(Config)

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# Create tables and admin user
def create_default_data():
    """Create default admin user and system configuration"""
    with app.app_context():
        db.create_all()
        
        # Create default admin user if not exists
        admin = User.query.filter_by(username='admin').first()
        if not admin:
            admin = User(
                username='admin',
                email='admin@suricata-portal.local',
                first_name='System',
                last_name='Administrator',
                role='admin',
                is_active=True,
                is_verified=True
            )
            admin.set_password('admin123')  # Change this in production!
            db.session.add(admin)
            
            # Create default configuration
            default_configs = [
                {
                    'key': 'alert_retention_days',
                    'value': '90',
                    'value_type': 'int',
                    'category': 'alerts',
                    'description': 'Number of days to retain security alerts'
                },
                {
                    'key': 'notification_email_enabled',
                    'value': 'true',
                    'value_type': 'bool',
                    'category': 'notifications',
                    'description': 'Enable email notifications for alerts'
                },
                {
                    'key': 'threat_intel_auto_update',
                    'value': 'true',
                    'value_type': 'bool',
                    'category': 'threat_intelligence',
                    'description': 'Automatically update threat intelligence feeds'
                },
                {
                    'key': 'max_login_attempts',
                    'value': '5',
                    'value_type': 'int',
                    'category': 'security',
                    'description': 'Maximum failed login attempts before account lockout'
                }
            ]
            
            for config in default_configs:
                existing = SystemConfiguration.query.filter_by(key=config['key']).first()
                if not existing:
                    new_config = SystemConfiguration(**config)
                    db.session.add(new_config)
            
            db.session.commit()
            logging.info("Created default admin user and configuration")

# Create tables on startup
create_default_data()

# Auth routes
@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('index'))
    
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        remember = bool(request.form.get('remember'))
        
        user = User.query.filter_by(username=username).first()
        
        if user and user.check_password(password):
            if user.is_account_locked():
                flash('Account is temporarily locked due to multiple failed login attempts.', 'error')
                return render_template('auth/login.html')
            
            if not user.is_active:
                flash('Account is disabled. Please contact administrator.', 'error')
                return render_template('auth/login.html')
            
            login_user(user, remember=remember)
            user.reset_login_attempts()
            
            # Log successful login
            AuditLog.log_action(
                user_id=user.id,
                action='login',
                description='User logged in successfully',
                ip_address=request.remote_addr,
                user_agent=request.headers.get('User-Agent')
            )
            
            next_page = request.args.get('next')
            if next_page:
                return redirect(next_page)
            return redirect(url_for('index'))
        else:
            if user:
                user.increment_login_attempts()
                AuditLog.log_action(
                    user_id=user.id,
                    action='login_failed',
                    description='Failed login attempt',
                    ip_address=request.remote_addr,
                    user_agent=request.headers.get('User-Agent'),
                    status='failed'
                )
            flash('Invalid username or password.', 'error')
    
    return render_template('auth/login.html')

@app.route('/logout')
@login_required
def logout():
    # Log logout
    AuditLog.log_action(
        user_id=current_user.id,
        action='logout',
        description='User logged out',
        ip_address=request.remote_addr,
        user_agent=request.headers.get('User-Agent')
    )
    logout_user()
    flash('You have been logged out successfully.', 'info')
    return redirect(url_for('login'))

@app.route('/register', methods=['GET', 'POST'])
def register():
    """User registration (admin only in production)"""
    if request.method == 'POST':
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('password')
        confirm_password = request.form.get('confirm_password')
        
        # Validation
        if not username or not email or not password:
            flash('All fields are required.', 'error')
            return render_template('auth/register.html')
        
        if password != confirm_password:
            flash('Passwords do not match.', 'error')
            return render_template('auth/register.html')
        
        if len(password) < 8:
            flash('Password must be at least 8 characters long.', 'error')
            return render_template('auth/register.html')
        
        # Check if user exists
        if User.query.filter_by(username=username).first():
            flash('Username already exists.', 'error')
            return render_template('auth/register.html')
        
        if User.query.filter_by(email=email).first():
            flash('Email already registered.', 'error')
            return render_template('auth/register.html')
        
        # Create new user
        user = User(
            username=username,
            email=email,
            role='user',  # Default role
            is_active=True
        )
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        
        # Log registration
        AuditLog.log_action(
            user_id=user.id,
            action='register',
            description='New user registered',
            ip_address=request.remote_addr,
            user_agent=request.headers.get('User-Agent')
        )
        
        flash('Registration successful! You can now log in.', 'success')
        return redirect(url_for('login'))
    
    return render_template('auth/register.html')

# Main application routes
@app.route('/')
@login_required
def index():
    """Dashboard page"""
    current_user.update_activity()
    
    # Get system information
    system_info = get_system_info()
    
    # Get statistics
    stats = get_dashboard_stats()
    
    # Get recent alerts
    recent_alerts = SecurityAlert.query.filter(
        SecurityAlert.detected_at >= datetime.utcnow() - timedelta(hours=24)
    ).order_by(SecurityAlert.detected_at.desc()).limit(10).all()
    
    # Get honeypot stats
    honeypot_stats = get_honeypot_stats()
    
    return render_template('index.html', 
                         system_info=system_info,
                         stats=stats,
                         alerts=recent_alerts,
                         honeypot_stats=honeypot_stats)

@app.route('/network')
@login_required
def network():
    """Network monitoring page"""
    if not current_user.can_access_network():
        flash('Access denied. Insufficient permissions.', 'error')
        return redirect(url_for('index'))
    
    current_user.update_activity()
    
    # Get network statistics
    stats = get_network_stats()
    
    # Get recent devices
    devices = NetworkDevice.query.order_by(NetworkDevice.last_seen.desc()).limit(50).all()
    
    return render_template('network.html', stats=stats, devices=devices)

@app.route('/alerts')
@login_required
def alerts():
    """Security alerts page"""
    current_user.update_activity()
    
    page = request.args.get('page', 1, type=int)
    severity = request.args.get('severity', '')
    status = request.args.get('status', '')
    
    query = SecurityAlert.query
    
    if severity:
        query = query.filter(SecurityAlert.severity == severity)
    if status:
        query = query.filter(SecurityAlert.status == status)
    
    alerts = query.order_by(SecurityAlert.detected_at.desc()).paginate(
        page=page, per_page=50, error_out=False)
    
    return render_template('alerts.html', alerts=alerts, 
                         current_severity=severity, current_status=status)

@app.route('/honeypot')
@login_required
def honeypot():
    """Honeypot monitoring page"""
    current_user.update_activity()
    
    page = request.args.get('page', 1, type=int)
    
    interactions = HoneypotInteraction.query.order_by(
        HoneypotInteraction.created_at.desc()).paginate(
        page=page, per_page=50, error_out=False)
    
    # Get honeypot statistics
    stats = get_honeypot_stats()
    
    return render_template('honeypot.html', interactions=interactions, stats=stats)

@app.route('/admin')
@login_required
def admin():
    """Admin panel"""
    if not current_user.is_admin():
        flash('Access denied. Admin privileges required.', 'error')
        return redirect(url_for('index'))
    
    current_user.update_activity()
    
    # Get system statistics
    user_count = User.query.count()
    active_users = User.query.filter_by(is_active=True).count()
    recent_logins = User.query.filter(
        User.last_login >= datetime.utcnow() - timedelta(hours=24)
    ).count()
    
    # Get recent audit logs
    audit_logs = AuditLog.query.order_by(AuditLog.created_at.desc()).limit(20).all()
    
    return render_template('admin/dashboard.html',
                         user_count=user_count,
                         active_users=active_users,
                         recent_logins=recent_logins,
                         audit_logs=audit_logs)

# API Routes
@app.route('/api/status')
@login_required
def api_status():
    """Get system status"""
    current_user.update_activity()
    
    return jsonify({
        'status': 'running',
        'timestamp': datetime.utcnow().isoformat(),
        'suricata_status': check_suricata_status(),
        'network_monitor_running': network_monitor.running,
        'honeypot_running': honeypot_service.running,
        'user': current_user.username,
        'role': current_user.role
    })

@app.route('/api/network/devices')
@login_required
def api_network_devices():
    """Get network devices via API"""
    if not current_user.can_access_network():
        return jsonify({'error': 'Access denied'}), 403
    
    current_user.update_activity()
    devices = NetworkDevice.query.all()
    return jsonify([device.to_dict() for device in devices])

@app.route('/api/network/summary')
@login_required
def api_network_summary():
    """Get multi-network summary"""
    if not current_user.can_access_network():
        return jsonify({'error': 'Access denied'}), 403
    
    current_user.update_activity()
    summary = get_network_summary()
    return jsonify(summary)

@app.route('/api/network/ranges', methods=['GET', 'POST'])
@login_required
def api_network_ranges():
    """Manage network ranges"""
    if not current_user.can_access_network():
        return jsonify({'error': 'Access denied'}), 403
    
    current_user.update_activity()
    
    if request.method == 'GET':
        return jsonify({
            'network_ranges': network_monitor.network_ranges,
            'total_networks': len(network_monitor.network_ranges)
        })
    elif request.method == 'POST':
        data = request.get_json()
        action = data.get('action')
        network_range = data.get('network_range')
        
        if action == 'add' and network_range:
            success = network_monitor.add_network_range(network_range)
            if success:
                AuditLog.log_action(
                    user_id=current_user.id,
                    action='add_network_range',
                    description=f'Added network range: {network_range}',
                    ip_address=request.remote_addr
                )
            return jsonify({'success': success, 'message': f'Network range {"added" if success else "already exists"}'})
        elif action == 'remove' and network_range:
            success = network_monitor.remove_network_range(network_range)
            if success:
                AuditLog.log_action(
                    user_id=current_user.id,
                    action='remove_network_range',
                    description=f'Removed network range: {network_range}',
                    ip_address=request.remote_addr
                )
            return jsonify({'success': success, 'message': f'Network range {"removed" if success else "not found or cannot remove last range"}'})
        
        return jsonify({'success': False, 'message': 'Invalid action or missing network_range'})

@app.route('/api/network/scan', methods=['POST'])
@login_required
def api_network_scan():
    """Trigger network scan"""
    if not current_user.can_access_network():
        return jsonify({'error': 'Access denied'}), 403
    
    current_user.update_activity()
    
    try:
        # Run scan in background to avoid timeout
        def run_scan():
            network_monitor.scan_network()
        
        scan_thread = threading.Thread(target=run_scan)
        scan_thread.daemon = True
        scan_thread.start()
        
        AuditLog.log_action(
            user_id=current_user.id,
            action='trigger_network_scan',
            description='Triggered manual network scan',
            ip_address=request.remote_addr
        )
        
        return jsonify({'success': True, 'message': 'Network scan initiated'})
    except Exception as e:
        logging.error(f"Network scan failed: {e}")
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/alerts/<int:alert_id>/resolve', methods=['POST'])
@login_required
def api_resolve_alert(alert_id):
    """Resolve security alert"""
    current_user.update_activity()
    
    alert = SecurityAlert.query.get_or_404(alert_id)
    data = request.get_json()
    
    alert.status = 'resolved'
    alert.resolution = data.get('resolution', '')
    alert.resolved_by = current_user.id
    alert.resolved_at = datetime.utcnow()
    
    db.session.commit()
    
    AuditLog.log_action(
        user_id=current_user.id,
        action='resolve_alert',
        resource='alert',
        resource_id=alert_id,
        description=f'Resolved alert: {alert.title}',
        ip_address=request.remote_addr
    )
    
    return jsonify({'success': True, 'message': 'Alert resolved successfully'})

# WebSocket events
@socketio.on('connect')
@login_required
def handle_connect():
    """Handle WebSocket connection"""
    current_user.update_activity()
    emit('status', {'message': 'Connected to real-time updates'})

@socketio.on('subscribe_alerts')
@login_required
def handle_subscribe_alerts():
    """Subscribe to real-time alerts"""
    current_user.update_activity()
    # Add user to alerts room for real-time notifications
    # Implementation depends on your real-time needs

# Helper functions
def get_system_info():
    """Get system information"""
    try:
        import psutil
        return {
            'suricata_status': check_suricata_status(),
            'cpu_percent': psutil.cpu_percent(interval=1),
            'memory_percent': psutil.virtual_memory().percent,
            'disk_percent': psutil.disk_usage('/').percent,
            'uptime': time.time() - psutil.boot_time()
        }
    except ImportError:
        return {
            'suricata_status': check_suricata_status(),
            'cpu_percent': 0,
            'memory_percent': 0,
            'disk_percent': 0,
            'uptime': 0
        }

def check_suricata_status():
    """Check if Suricata service is running"""
    try:
        result = subprocess.run(['systemctl', 'is-active', Config.SURICATA_SERVICE], 
                              capture_output=True, text=True, timeout=5)
        return result.returncode == 0
    except (subprocess.TimeoutExpired, FileNotFoundError) as e:
        logging.error(f"Error checking Suricata status: {e}")
        return False

def get_dashboard_stats():
    """Get dashboard statistics"""
    total_devices = NetworkDevice.query.count()
    online_devices = NetworkDevice.query.filter_by(status='online').count()
    recent_alerts = SecurityAlert.query.filter(
        SecurityAlert.detected_at >= datetime.utcnow() - timedelta(hours=24)
    ).count()
    
    return {
        'total_devices': total_devices,
        'online_devices': online_devices,
        'offline_devices': total_devices - online_devices,
        'recent_alerts': recent_alerts,
        'networks_scanned': len(network_monitor.network_ranges),
        'last_scan': getattr(network_monitor, 'last_scan_time', None)
    }

def get_network_stats():
    """Get network monitoring statistics"""
    stats = get_dashboard_stats()
    stats.update({
        'new_devices': NetworkDevice.query.filter(
            NetworkDevice.first_seen >= datetime.utcnow() - timedelta(hours=24)
        ).count()
    })
    return stats

def get_network_summary():
    """Get detailed network summary"""
    networks_detail = {}
    
    for network_range in network_monitor.network_ranges:
        devices = NetworkDevice.query.filter_by(network_range=network_range).all()
        online_count = len([d for d in devices if d.status == 'online'])
        
        networks_detail[network_range] = {
            'device_count': len(devices),
            'online_devices': online_count,
            'offline_devices': len(devices) - online_count,
            'last_scan': getattr(network_monitor, 'last_scan_time', None)
        }
    
    return {
        'total_networks': len(network_monitor.network_ranges),
        'networks_detail': networks_detail
    }

def get_honeypot_stats():
    """Get honeypot statistics"""
    total_interactions = HoneypotInteraction.query.count()
    today_interactions = HoneypotInteraction.query.filter(
        HoneypotInteraction.created_at >= datetime.utcnow() - timedelta(days=1)
    ).count()
    
    return {
        'total_connections': total_interactions,
        'today_connections': today_interactions,
        'unique_ips': db.session.query(HoneypotInteraction.source_ip).distinct().count(),
        'ports_monitored': len(getattr(honeypot_service, 'ports', [])) if hasattr(honeypot_service, 'ports') else 0
    }

# Error handlers
@app.errorhandler(404)
def not_found_error(error):
    return render_template('errors/404.html'), 404

@app.errorhandler(403)  
def forbidden_error(error):
    return render_template('errors/403.html'), 403

@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    return render_template('errors/500.html'), 500

if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=5000, debug=True, use_reloader=False, log_output=True)