"""
WebSocket Events for Real-time Updates
Handles real-time communication between server and clients
"""

from flask_socketio import SocketIO, emit, join_room, leave_room
from flask import current_app
from flask_login import current_user
import json
import threading
import time
from datetime import datetime

# Initialize SocketIO
socketio = SocketIO(cors_allowed_origins="*")

# Active connections tracking
active_connections = {}
background_tasks = {}

@socketio.on('connect')
def handle_connect():
    """Handle client connection"""
    if not current_user.is_authenticated:
        return False
    
    user_id = current_user.id
    active_connections[user_id] = {
        'connected_at': datetime.now(),
        'user': current_user.username,
        'role': current_user.role
    }
    
    # Join user-specific room for targeted updates
    join_room(f"user_{user_id}")
    
    # Join role-based rooms
    join_room(f"role_{current_user.role}")
    
    # Send initial connection confirmation
    emit('connection_status', {
        'status': 'connected',
        'message': 'Connected to real-time monitoring',
        'timestamp': datetime.now().isoformat()
    })
    
    print(f"User {current_user.username} connected to WebSocket")

@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection"""
    if current_user.is_authenticated:
        user_id = current_user.id
        if user_id in active_connections:
            del active_connections[user_id]
        
        leave_room(f"user_{user_id}")
        leave_room(f"role_{current_user.role}")
        
        print(f"User {current_user.username} disconnected from WebSocket")

@socketio.on('subscribe_alerts')
def handle_subscribe_alerts():
    """Subscribe to alert updates"""
    if current_user.is_authenticated:
        join_room('alerts')
        emit('subscription_status', {
            'channel': 'alerts',
            'status': 'subscribed'
        })

@socketio.on('subscribe_network')
def handle_subscribe_network():
    """Subscribe to network updates"""
    if current_user.is_authenticated and current_user.can_access_network():
        join_room('network')
        emit('subscription_status', {
            'channel': 'network',
            'status': 'subscribed'
        })

@socketio.on('subscribe_honeypot')
def handle_subscribe_honeypot():
    """Subscribe to honeypot updates"""
    if current_user.is_authenticated:
        join_room('honeypot')
        emit('subscription_status', {
            'channel': 'honeypot',
            'status': 'subscribed'
        })

@socketio.on('get_system_status')
def handle_get_system_status():
    """Get current system status"""
    if current_user.is_authenticated:
        try:
            # Get system status from services
            import psutil
            import subprocess
            
            # Get basic system info
            cpu_percent = psutil.cpu_percent()
            memory_percent = psutil.virtual_memory().percent
            disk_percent = psutil.disk_usage('/').percent if psutil.disk_usage('/').total > 0 else 0
            
            # Check Suricata status
            suricata_status = False
            try:
                result = subprocess.run(['systemctl', 'is-active', 'suricata'], 
                                      capture_output=True, text=True, timeout=5)
                suricata_status = result.stdout.strip() == 'active'
            except:
                pass
            
            system_info = {
                'cpu_percent': cpu_percent,
                'memory_percent': memory_percent,
                'disk_percent': disk_percent,
                'suricata_status': suricata_status,
                'uptime': time.time() - psutil.boot_time()
            }
            
            emit('system_status', {
                'suricata_status': system_info.get('suricata_status', False),
                'cpu_percent': system_info.get('cpu_percent', 0),
                'memory_percent': system_info.get('memory_percent', 0),
                'disk_percent': system_info.get('disk_percent', 0),
                'uptime': system_info.get('uptime', 0),
                'timestamp': datetime.now().isoformat()
            })
        except Exception as e:
            emit('error', {
                'message': f'Failed to get system status: {str(e)}'
            })

@socketio.on('trigger_network_scan')
def handle_trigger_network_scan():
    """Trigger network scan via WebSocket"""
    if current_user.is_authenticated and current_user.can_access_network():
        try:
            # Import and trigger network scan
            try:
                from network_monitor import NetworkMonitor
                monitor = NetworkMonitor()
                
                # Start scan in background thread
                def run_scan():
                    try:
                        results = monitor.scan_network()
                        result_count = len(results) if results else 0
                        socketio.emit('network_scan_complete', {
                            'success': True,
                            'devices_found': result_count,
                            'timestamp': datetime.now().isoformat()
                        }, to='network')
                    except Exception as e:
                        socketio.emit('network_scan_error', {
                            'success': False,
                            'error': str(e)
                        }, to='network')
            except ImportError:
                def run_scan():
                    socketio.emit('network_scan_error', {
                        'success': False,
                        'error': 'Network monitor not available'
                    }, to='network')
            
            scan_thread = threading.Thread(target=run_scan)
            scan_thread.daemon = True
            scan_thread.start()
            
            emit('scan_initiated', {
                'message': 'Network scan started',
                'timestamp': datetime.now().isoformat()
            })
            
        except Exception as e:
            emit('error', {
                'message': f'Failed to start network scan: {str(e)}'
            })

# Real-time event emitters (called from other parts of the application)

def emit_new_alert(alert_data):
    """Emit new alert to all subscribed clients"""
    socketio.emit('new_alert', {
        'id': alert_data.get('id'),
        'title': alert_data.get('title', 'New Security Alert'),
        'severity': alert_data.get('severity', 'medium'),
        'source_ip': alert_data.get('source_ip'),
        'description': alert_data.get('description', ''),
        'timestamp': alert_data.get('detected_at', datetime.now().isoformat())
    }, to='alerts')

def emit_device_update(device_data):
    """Emit device update to network subscribers"""
    socketio.emit('device_update', {
        'action': device_data.get('action', 'update'),
        'ip_address': device_data.get('ip_address'),
        'hostname': device_data.get('hostname'),
        'status': device_data.get('status'),
        'timestamp': datetime.now().isoformat()
    }, to='network')

def emit_honeypot_hit(interaction_data):
    """Emit honeypot interaction to subscribers"""
    socketio.emit('honeypot_interaction', {
        'source_ip': interaction_data.get('source_ip'),
        'target_port': interaction_data.get('target_port'),
        'service_type': interaction_data.get('service_type', 'unknown'),
        'country': interaction_data.get('country'),
        'timestamp': datetime.now().isoformat()
    }, to='honeypot')

def emit_system_update(system_data):
    """Emit system status update to all connected clients"""
    socketio.emit('system_update', {
        'type': system_data.get('type', 'status'),
        'cpu_percent': system_data.get('cpu_percent'),
        'memory_percent': system_data.get('memory_percent'),
        'suricata_status': system_data.get('suricata_status'),
        'timestamp': datetime.now().isoformat()
    })

def emit_scan_progress(progress_data):
    """Emit network scan progress"""
    socketio.emit('scan_progress', {
        'progress': progress_data.get('progress', 0),
        'current_ip': progress_data.get('current_ip'),
        'total_ips': progress_data.get('total_ips'),
        'devices_found': progress_data.get('devices_found', 0),
        'timestamp': datetime.now().isoformat()
    }, to='network')

# Background monitoring tasks

def start_background_monitoring():
    """Start background monitoring tasks"""
    def system_monitor():
        """Monitor system status every 30 seconds"""
        while True:
            try:
                if active_connections:  # Only monitor if clients are connected
                    import psutil
                    system_info = {
                        'cpu_percent': psutil.cpu_percent(),
                        'memory_percent': psutil.virtual_memory().percent,
                        'disk_percent': psutil.disk_usage('/').percent if psutil.disk_usage('/').total > 0 else 0
                    }
                    emit_system_update(system_info)
                
                time.sleep(30)
            except Exception as e:
                print(f"System monitoring error: {e}")
                time.sleep(30)
    
    def alert_monitor():
        """Monitor for new alerts every 10 seconds"""
        last_check = datetime.now()
        
        while True:
            try:
                if active_connections:
                    try:
                        from models import SecurityAlert, db
                        
                        # Get new alerts since last check
                        new_alerts = SecurityAlert.query.filter(
                            SecurityAlert.detected_at > last_check
                        ).order_by(SecurityAlert.detected_at.desc()).all()
                        
                        for alert in new_alerts:
                            emit_new_alert({
                                'id': alert.id,
                                'title': alert.title,
                                'severity': alert.severity,
                                'source_ip': alert.source_ip,
                                'description': alert.description,
                                'detected_at': alert.detected_at.isoformat()
                            })
                        
                        last_check = datetime.now()
                    except ImportError:
                        # Models not available, skip this check
                        pass
                
                time.sleep(10)
            except Exception as e:
                print(f"Alert monitoring error: {e}")
                time.sleep(10)
    
    def honeypot_monitor():
        """Monitor honeypot interactions every 5 seconds"""
        last_check = datetime.now()
        
        while True:
            try:
                if active_connections:
                    try:
                        from models import HoneypotInteraction, db
                        
                        # Get new interactions since last check
                        new_interactions = HoneypotInteraction.query.filter(
                            HoneypotInteraction.timestamp > last_check
                        ).order_by(HoneypotInteraction.timestamp.desc()).all()
                        
                        for interaction in new_interactions:
                            emit_honeypot_hit({
                                'source_ip': interaction.source_ip,
                                'target_port': interaction.target_port,
                                'service_type': interaction.service_type,
                                'country': interaction.country
                            })
                        
                        last_check = datetime.now()
                    except ImportError:
                        # Models not available, skip this check
                        pass
                
                time.sleep(5)
            except Exception as e:
                print(f"Honeypot monitoring error: {e}")
                time.sleep(5)
    
    # Start monitoring threads
    if 'system_monitor' not in background_tasks:
        system_thread = threading.Thread(target=system_monitor)
        system_thread.daemon = True
        system_thread.start()
        background_tasks['system_monitor'] = system_thread
    
    if 'alert_monitor' not in background_tasks:
        alert_thread = threading.Thread(target=alert_monitor)
        alert_thread.daemon = True
        alert_thread.start()
        background_tasks['alert_monitor'] = alert_thread
    
    if 'honeypot_monitor' not in background_tasks:
        honeypot_thread = threading.Thread(target=honeypot_monitor)
        honeypot_thread.daemon = True
        honeypot_thread.start()
        background_tasks['honeypot_monitor'] = honeypot_thread

# Utility functions

def get_active_connections():
    """Get list of active WebSocket connections"""
    return active_connections

def broadcast_message(message, message_type='info'):
    """Broadcast message to all connected clients"""
    socketio.emit('broadcast_message', {
        'message': message,
        'type': message_type,
        'timestamp': datetime.now().isoformat()
    })

def send_user_notification(user_id, title, message, notification_type='info'):
    """Send notification to specific user"""
    socketio.emit('user_notification', {
        'title': title,
        'message': message,
        'type': notification_type,
        'timestamp': datetime.now().isoformat()
    }, to=f"user_{user_id}")

def send_role_notification(role, title, message, notification_type='info'):
    """Send notification to users with specific role"""
    socketio.emit('role_notification', {
        'title': title,
        'message': message,
        'type': notification_type,
        'role': role,
        'timestamp': datetime.now().isoformat()
    }, to=f"role_{role}")

# Export the socketio instance and functions
__all__ = [
    'socketio',
    'emit_new_alert',
    'emit_device_update', 
    'emit_honeypot_hit',
    'emit_system_update',
    'emit_scan_progress',
    'start_background_monitoring',
    'get_active_connections',
    'broadcast_message',
    'send_user_notification',
    'send_role_notification'
]