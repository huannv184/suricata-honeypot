from datetime import datetime, timedelta
from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
import json
from sqlalchemy import event

def init_models(db):
    """Initialize models with database instance"""
    
    # User Management Models
    class User(UserMixin, db.Model):
        __tablename__ = 'users'
        
        id = db.Column(db.Integer, primary_key=True)
        username = db.Column(db.String(80), unique=True, nullable=False, index=True)
        email = db.Column(db.String(120), unique=True, nullable=False, index=True)
        password_hash = db.Column(db.String(256), nullable=False)
        
        # User Profile
        first_name = db.Column(db.String(50))
        last_name = db.Column(db.String(50))
        phone = db.Column(db.String(20))
        
        # Role and Permissions
        role = db.Column(db.String(20), default='user')  # admin, analyst, user
        is_active = db.Column(db.Boolean, default=True, index=True)
        is_verified = db.Column(db.Boolean, default=False)
        
        # Security Settings
        two_factor_enabled = db.Column(db.Boolean, default=False)
        two_factor_secret = db.Column(db.String(32))
        last_login = db.Column(db.DateTime)
        login_attempts = db.Column(db.Integer, default=0)
        locked_until = db.Column(db.DateTime)
        
        # Notification Preferences
        email_notifications = db.Column(db.Boolean, default=True)
        sms_notifications = db.Column(db.Boolean, default=False)
        notification_level = db.Column(db.String(20), default='medium')  # low, medium, high, critical
        
        # Metadata
        created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
        updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
        last_activity = db.Column(db.DateTime, default=datetime.utcnow)
        
        # Relationships
        audit_logs = db.relationship('AuditLog', backref='user', lazy='dynamic')
        api_keys = db.relationship('APIKey', backref='user', lazy='dynamic')
        
        def set_password(self, password):
            """Set hashed password"""
            self.password_hash = generate_password_hash(password)
        
        def check_password(self, password):
            """Check password against hash"""
            return check_password_hash(self.password_hash, password)
        
        def is_admin(self):
            """Check if user is admin"""
            return self.role == 'admin'
        
        def is_analyst(self):
            """Check if user is analyst or admin"""
            return self.role in ['admin', 'analyst']
        
        def can_access_network(self):
            """Check network access permissions"""
            return self.role in ['admin', 'analyst']
        
        def can_manage_users(self):
            """Check user management permissions"""
            return self.role == 'admin'
        
        def is_account_locked(self):
            """Check if account is locked"""
            if self.locked_until and self.locked_until > datetime.utcnow():
                return True
            return False
        
        def increment_login_attempts(self):
            """Increment failed login attempts"""
            self.login_attempts += 1
            if self.login_attempts >= 5:
                self.locked_until = datetime.utcnow() + timedelta(minutes=30)
            db.session.commit()
        
        def reset_login_attempts(self):
            """Reset login attempts on successful login"""
            self.login_attempts = 0
            self.locked_until = None
            self.last_login = datetime.utcnow()
            self.last_activity = datetime.utcnow()
            db.session.commit()
        
        def update_activity(self):
            """Update last activity timestamp"""
            self.last_activity = datetime.utcnow()
            db.session.commit()
        
        def to_dict(self):
            """Convert to dictionary for JSON serialization"""
            return {
                'id': self.id,
                'username': self.username,
                'email': self.email,
                'first_name': self.first_name,
                'last_name': self.last_name,
                'role': self.role,
                'is_active': self.is_active,
                'is_verified': self.is_verified,
                'created_at': self.created_at.isoformat() if self.created_at else None,
                'last_login': self.last_login.isoformat() if self.last_login else None,
                'last_activity': self.last_activity.isoformat() if self.last_activity else None
            }

    class APIKey(db.Model):
        __tablename__ = 'api_keys'
        
        id = db.Column(db.Integer, primary_key=True)
        user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
        name = db.Column(db.String(100), nullable=False)
        key_hash = db.Column(db.String(256), nullable=False, unique=True)
        key_prefix = db.Column(db.String(10), nullable=False)  # First 8 chars for display
        
        # Permissions
        permissions = db.Column(db.Text)  # JSON string of permissions
        
        # Usage tracking
        last_used = db.Column(db.DateTime)
        usage_count = db.Column(db.Integer, default=0)
        rate_limit = db.Column(db.Integer, default=1000)  # requests per hour
        
        # Status
        is_active = db.Column(db.Boolean, default=True)
        expires_at = db.Column(db.DateTime)
        
        # Metadata
        created_at = db.Column(db.DateTime, default=datetime.utcnow)
        updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Network and Device Models
    class NetworkDevice(db.Model):
        __tablename__ = 'network_devices'
        
        id = db.Column(db.Integer, primary_key=True)
        ip_address = db.Column(db.String(45), nullable=False, index=True)  # IPv4 or IPv6
        mac_address = db.Column(db.String(17), index=True)
        hostname = db.Column(db.String(255))
        device_type = db.Column(db.String(50))
        vendor = db.Column(db.String(100))
        model = db.Column(db.String(100))
        
        # Network Information
        network_range = db.Column(db.String(20), nullable=False, index=True)
        subnet = db.Column(db.String(20))
        vlan_id = db.Column(db.Integer)
        
        # Status and Monitoring
        status = db.Column(db.String(20), default='unknown')  # online, offline, unknown
        last_seen = db.Column(db.DateTime, default=datetime.utcnow, index=True)
        first_seen = db.Column(db.DateTime, default=datetime.utcnow)
        response_time = db.Column(db.Float)  # ping response time in ms
        
        # Operating System
        os_family = db.Column(db.String(50))
        os_version = db.Column(db.String(100))
        os_accuracy = db.Column(db.Integer)
        
        # Geographic Information
        country = db.Column(db.String(50))
        city = db.Column(db.String(100))
        latitude = db.Column(db.Float)
        longitude = db.Column(db.Float)
        isp = db.Column(db.String(100))
        
        # Security Assessment
        risk_score = db.Column(db.Integer, default=0)  # 0-100
        threat_level = db.Column(db.String(20), default='low')  # low, medium, high, critical
        is_trusted = db.Column(db.Boolean, default=False)
        is_monitored = db.Column(db.Boolean, default=True)
        
        # Metadata
        created_at = db.Column(db.DateTime, default=datetime.utcnow)
        updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
        
        # Relationships
        open_ports = db.relationship('OpenPort', backref='device', lazy='dynamic', cascade='all, delete-orphan')
        device_alerts = db.relationship('SecurityAlert', backref='device', lazy='dynamic')
        
        def to_dict(self):
            """Convert to dictionary for JSON serialization"""
            return {
                'id': self.id,
                'ip_address': self.ip_address,
                'mac_address': self.mac_address,
                'hostname': self.hostname,
                'device_type': self.device_type,
                'vendor': self.vendor,
                'model': self.model,
                'network_range': self.network_range,
                'status': self.status,
                'last_seen': self.last_seen.isoformat() if self.last_seen else None,
                'first_seen': self.first_seen.isoformat() if self.first_seen else None,
                'response_time': self.response_time,
                'os_family': self.os_family,
                'os_version': self.os_version,
                'country': self.country,
                'city': self.city,
                'risk_score': self.risk_score,
                'threat_level': self.threat_level,
                'is_trusted': self.is_trusted
            }

    class OpenPort(db.Model):
        __tablename__ = 'open_ports'
        
        id = db.Column(db.Integer, primary_key=True)
        device_id = db.Column(db.Integer, db.ForeignKey('network_devices.id'), nullable=False)
        port = db.Column(db.Integer, nullable=False)
        protocol = db.Column(db.String(10), default='tcp')  # tcp, udp
        service = db.Column(db.String(50))
        version = db.Column(db.String(100))
        banner = db.Column(db.Text)
        
        # Security
        is_vulnerable = db.Column(db.Boolean, default=False)
        vulnerability_details = db.Column(db.Text)
        
        # Status
        state = db.Column(db.String(20), default='open')  # open, closed, filtered
        last_scanned = db.Column(db.DateTime, default=datetime.utcnow)
        first_detected = db.Column(db.DateTime, default=datetime.utcnow)
        
        def to_dict(self):
            return {
                'port': self.port,
                'protocol': self.protocol,
                'service': self.service,
                'version': self.version,
                'state': self.state,
                'is_vulnerable': self.is_vulnerable,
                'last_scanned': self.last_scanned.isoformat() if self.last_scanned else None
            }

    # Security and Monitoring Models
    class SecurityAlert(db.Model):
        __tablename__ = 'security_alerts'
        
        id = db.Column(db.Integer, primary_key=True)
        alert_id = db.Column(db.String(100), unique=True, nullable=False, index=True)
        
        # Alert Classification
        category = db.Column(db.String(50), nullable=False, index=True)  # intrusion, malware, suspicious, etc.
        severity = db.Column(db.String(20), nullable=False, index=True)  # low, medium, high, critical
        confidence = db.Column(db.Integer, default=50)  # 0-100
        
        # Alert Details
        title = db.Column(db.String(200), nullable=False)
        description = db.Column(db.Text)
        raw_data = db.Column(db.Text)  # Raw Suricata/other tool output
        
        # Network Context
        source_ip = db.Column(db.String(45), index=True)
        destination_ip = db.Column(db.String(45), index=True)
        source_port = db.Column(db.Integer)
        destination_port = db.Column(db.Integer)
        protocol = db.Column(db.String(10))
        
        # Device Association
        device_id = db.Column(db.Integer, db.ForeignKey('network_devices.id'))
        
        # Status and Resolution
        status = db.Column(db.String(20), default='new', index=True)  # new, investigating, resolved, false_positive
        resolution = db.Column(db.Text)
        resolved_by = db.Column(db.Integer, db.ForeignKey('users.id'))
        resolved_at = db.Column(db.DateTime)
        
        # MITRE ATT&CK Framework
        mitre_technique = db.Column(db.String(20))  # T1234
        mitre_tactic = db.Column(db.String(50))
        
        # Timestamps
        detected_at = db.Column(db.DateTime, nullable=False, index=True)
        created_at = db.Column(db.DateTime, default=datetime.utcnow)
        updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
        
        # Relationships
        resolver = db.relationship('User', foreign_keys=[resolved_by])
        
        def to_dict(self):
            return {
                'id': self.id,
                'alert_id': self.alert_id,
                'category': self.category,
                'severity': self.severity,
                'confidence': self.confidence,
                'title': self.title,
                'description': self.description,
                'source_ip': self.source_ip,
                'destination_ip': self.destination_ip,
                'source_port': self.source_port,
                'destination_port': self.destination_port,
                'protocol': self.protocol,
                'status': self.status,
                'detected_at': self.detected_at.isoformat() if self.detected_at else None,
                'device': self.device.to_dict() if self.device else None
            }

    class HoneypotInteraction(db.Model):
        __tablename__ = 'honeypot_interactions'
        
        id = db.Column(db.Integer, primary_key=True)
        
        # Connection Details
        source_ip = db.Column(db.String(45), nullable=False, index=True)
        source_port = db.Column(db.Integer)
        target_port = db.Column(db.Integer, nullable=False, index=True)
        protocol = db.Column(db.String(10), default='tcp')
        
        # Interaction Data
        connection_duration = db.Column(db.Integer)  # seconds
        bytes_received = db.Column(db.Integer, default=0)
        bytes_sent = db.Column(db.Integer, default=0)
        payload = db.Column(db.Text)  # Data sent by attacker
        
        # Classification
        interaction_type = db.Column(db.String(50), index=True)  # scan, brute_force, exploit, etc.
        threat_level = db.Column(db.String(20), default='medium')
        is_malicious = db.Column(db.Boolean, default=True)
        
        # Geographic Information
        country = db.Column(db.String(50))
        city = db.Column(db.String(100))
        isp = db.Column(db.String(100))
        
        # Metadata
        created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
        user_agent = db.Column(db.String(500))
        session_id = db.Column(db.String(100))
        
        def to_dict(self):
            return {
                'id': self.id,
                'source_ip': self.source_ip,
                'source_port': self.source_port,
                'target_port': self.target_port,
                'protocol': self.protocol,
                'connection_duration': self.connection_duration,
                'bytes_received': self.bytes_received,
                'bytes_sent': self.bytes_sent,
                'interaction_type': self.interaction_type,
                'threat_level': self.threat_level,
                'country': self.country,
                'city': self.city,
                'created_at': self.created_at.isoformat() if self.created_at else None
            }

    class AuditLog(db.Model):
        __tablename__ = 'audit_logs'
        
        id = db.Column(db.Integer, primary_key=True)
        user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
        
        # Action Details
        action = db.Column(db.String(100), nullable=False, index=True)
        resource = db.Column(db.String(100), index=True)
        resource_id = db.Column(db.String(50))
        
        # Context
        description = db.Column(db.Text)
        old_values = db.Column(db.Text)  # JSON
        new_values = db.Column(db.Text)  # JSON
        
        # Request Context
        ip_address = db.Column(db.String(45), index=True)
        user_agent = db.Column(db.Text)
        endpoint = db.Column(db.String(200))
        method = db.Column(db.String(10))
        
        # Status
        status = db.Column(db.String(20), default='success')  # success, failed, error
        error_message = db.Column(db.Text)
        
        # Metadata
        created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
        
        @staticmethod
        def log_action(user_id, action, resource=None, resource_id=None, description=None,
                       old_values=None, new_values=None, ip_address=None, user_agent=None,
                       endpoint=None, method=None, status='success', error_message=None):
            """Create audit log entry"""
            log = AuditLog(
                user_id=user_id,
                action=action,
                resource=resource,
                resource_id=str(resource_id) if resource_id else None,
                description=description,
                old_values=json.dumps(old_values) if old_values else None,
                new_values=json.dumps(new_values) if new_values else None,
                ip_address=ip_address,
                user_agent=user_agent,
                endpoint=endpoint,
                method=method,
                status=status,
                error_message=error_message
            )
            db.session.add(log)
            db.session.commit()
            return log

    class SystemConfiguration(db.Model):
        __tablename__ = 'system_configuration'
        
        id = db.Column(db.Integer, primary_key=True)
        key = db.Column(db.String(100), unique=True, nullable=False, index=True)
        value = db.Column(db.Text)
        value_type = db.Column(db.String(20), default='string')  # string, int, float, bool, json
        
        # Metadata
        description = db.Column(db.Text)
        category = db.Column(db.String(50), index=True)
        is_sensitive = db.Column(db.Boolean, default=False)
        
        # Versioning
        version = db.Column(db.Integer, default=1)
        created_at = db.Column(db.DateTime, default=datetime.utcnow)
        updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
        updated_by = db.Column(db.Integer, db.ForeignKey('users.id'))
        
        def get_value(self):
            """Get typed value"""
            if self.value_type == 'int':
                return int(self.value)
            elif self.value_type == 'float':
                return float(self.value)
            elif self.value_type == 'bool':
                return self.value.lower() in ['true', '1', 'yes']
            elif self.value_type == 'json':
                return json.loads(self.value)
            return self.value
        
        def set_value(self, value):
            """Set typed value"""
            if self.value_type == 'json':
                self.value = json.dumps(value)
            else:
                self.value = str(value)
    
    return {
        'User': User,
        'APIKey': APIKey,
        'NetworkDevice': NetworkDevice,
        'OpenPort': OpenPort,
        'SecurityAlert': SecurityAlert,
        'HoneypotInteraction': HoneypotInteraction,
        'AuditLog': AuditLog,
        'SystemConfiguration': SystemConfiguration
    }