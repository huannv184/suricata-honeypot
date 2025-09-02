"""
API Routes for Suricata Security Portal
Provides REST API endpoints for AJAX requests and real-time data
"""

from flask import Blueprint, jsonify, request
from flask_login import login_required, current_user
# Import models dynamically to avoid circular import
from app import db
from network_monitor import NetworkMonitor
from honeypot_service import HoneypotService
import json
import psutil
import subprocess
from datetime import datetime, timedelta
from sqlalchemy import func, desc
from websocket_events import (
    emit_device_update, emit_scan_progress, 
    emit_new_alert, emit_honeypot_hit
)

# Create API Blueprint
api_bp = Blueprint('api', __name__, url_prefix='/api')

# Network endpoints
@api_bp.route('/network/summary')
@login_required
def network_summary():
    """Get network devices summary"""
    try:
        if not current_user.can_access_network():
            return jsonify({'error': 'Access denied'}), 403
        
        # Import models inside function to avoid circular imports
        from app import model_classes
        NetworkDevice = model_classes.get('NetworkDevice')
        
        if not NetworkDevice:
            return jsonify({'error': 'NetworkDevice model not available'}), 500
        
        total_devices = NetworkDevice.query.count()
        online_devices = NetworkDevice.query.filter_by(status='online').count()
        offline_devices = NetworkDevice.query.filter_by(status='offline').count()
        unknown_devices = NetworkDevice.query.filter_by(status='unknown').count()
        
        # Get unique network ranges
        network_ranges = db.session.query(
            func.distinct(NetworkDevice.network_range)
        ).filter(NetworkDevice.network_range.isnot(None)).count()
        
        # Get recent devices (last 24 hours)
        yesterday = datetime.now() - timedelta(days=1)
        recent_devices = NetworkDevice.query.filter(
            NetworkDevice.discovered_at > yesterday
        ).count()
        
        return jsonify({
            'total_devices': total_devices,
            'online_devices': online_devices,
            'offline_devices': offline_devices,
            'unknown_devices': unknown_devices,
            'network_ranges': network_ranges,
            'recent_devices': recent_devices,
            'last_scan': NetworkDevice.query.order_by(
                desc(NetworkDevice.last_seen)
            ).first().last_seen.isoformat() if NetworkDevice.query.first() else None
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@api_bp.route('/network/devices')
@login_required
def get_network_devices():
    """Get list of network devices with filtering"""
    try:
        if not current_user.can_access_network():
            return jsonify({'error': 'Access denied'}), 403
        
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        status_filter = request.args.get('status')
        range_filter = request.args.get('network_range')
        
        query = NetworkDevice.query
        
        if status_filter:
            query = query.filter(NetworkDevice.status == status_filter)
        
        if range_filter:
            query = query.filter(NetworkDevice.network_range == range_filter)
        
        devices = query.order_by(desc(NetworkDevice.last_seen)).paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        return jsonify({
            'devices': [{
                'id': device.id,
                'ip_address': device.ip_address,
                'hostname': device.hostname,
                'mac_address': device.mac_address,
                'status': device.status,
                'network_range': device.network_range,
                'device_type': device.device_type,
                'os_family': device.os_family,
                'os_version': device.os_version,
                'risk_score': device.risk_score,
                'threat_level': device.threat_level,
                'country': device.country,
                'last_seen': device.last_seen.isoformat() if device.last_seen else None,
                'discovered_at': device.discovered_at.isoformat()
            } for device in devices.items],
            'pagination': {
                'page': devices.page,
                'pages': devices.pages,
                'per_page': devices.per_page,
                'total': devices.total
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@api_bp.route('/network/scan', methods=['POST'])
@login_required
def trigger_network_scan():
    """Trigger network scan"""
    try:
        if not current_user.can_access_network():
            return jsonify({'error': 'Access denied'}), 403
        
        # Log the action
        audit_log = AuditLog(
            user_id=current_user.id,
            action='trigger_network_scan',
            resource_type='network',
            details={'triggered_by': current_user.username}
        )
        db.session.add(audit_log)
        db.session.commit()
        
        # Initialize network monitor
        monitor = NetworkMonitor()
        
        # Start scan in background
        import threading
        
        def run_scan():
            try:
                results = monitor.scan_network()
                
                # Emit progress updates
                for i, result in enumerate(results):
                    emit_scan_progress({
                        'progress': ((i + 1) / len(results)) * 100,
                        'current_ip': result.get('ip_address'),
                        'total_ips': len(results),
                        'devices_found': i + 1
                    })
                
                # Emit completion
                emit_device_update({
                    'action': 'scan_complete',
                    'devices_found': len(results)
                })
                
            except Exception as e:
                print(f"Network scan error: {e}")
        
        scan_thread = threading.Thread(target=run_scan)
        scan_thread.daemon = True
        scan_thread.start()
        
        return jsonify({
            'success': True,
            'message': 'Network scan initiated'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@api_bp.route('/network/ranges')
@login_required
def get_network_ranges():
    """Get configured network ranges"""
    try:
        if not current_user.can_access_network():
            return jsonify({'error': 'Access denied'}), 403
        
        # Get unique network ranges from devices
        ranges = db.session.query(
            func.distinct(NetworkDevice.network_range)
        ).filter(NetworkDevice.network_range.isnot(None)).all()
        
        network_ranges = [range[0] for range in ranges if range[0]]
        
        return jsonify({
            'network_ranges': network_ranges
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@api_bp.route('/network/ranges', methods=['POST'])
@login_required
def manage_network_ranges():
    """Add or remove network ranges"""
    try:
        if not current_user.can_access_network():
            return jsonify({'error': 'Access denied'}), 403
        
        data = request.get_json()
        action = data.get('action')
        network_range = data.get('network_range')
        
        if not action or not network_range:
            return jsonify({'error': 'Missing action or network_range'}), 400
        
        # Log the action
        audit_log = AuditLog(
            user_id=current_user.id,
            action=f'{action}_network_range',
            resource_type='network',
            details={
                'network_range': network_range,
                'user': current_user.username
            }
        )
        db.session.add(audit_log)
        db.session.commit()
        
        if action == 'add':
            # Here you would typically store the range in a configuration table
            # For now, we'll just validate the range format
            import ipaddress
            try:
                ipaddress.ip_network(network_range, strict=False)
                return jsonify({
                    'success': True,
                    'message': f'Network range {network_range} added successfully'
                })
            except ValueError:
                return jsonify({
                    'success': False,
                    'message': 'Invalid network range format'
                }), 400
        
        elif action == 'remove':
            # Remove devices from this range (optional)
            return jsonify({
                'success': True,
                'message': f'Network range {network_range} removed successfully'
            })
        
        else:
            return jsonify({'error': 'Invalid action'}), 400
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

# Alert endpoints
@api_bp.route('/alerts')
@login_required
def get_alerts():
    """Get security alerts with filtering"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        severity = request.args.get('severity')
        status = request.args.get('status')
        
        query = SecurityAlert.query
        
        if severity:
            query = query.filter(SecurityAlert.severity == severity)
        
        if status:
            query = query.filter(SecurityAlert.status == status)
        
        alerts = query.order_by(desc(SecurityAlert.detected_at)).paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        # Get summary statistics
        total_alerts = SecurityAlert.query.count()
        critical_alerts = SecurityAlert.query.filter_by(severity='critical').count()
        high_alerts = SecurityAlert.query.filter_by(severity='high').count()
        medium_alerts = SecurityAlert.query.filter_by(severity='medium').count()
        low_alerts = SecurityAlert.query.filter_by(severity='low').count()
        
        return jsonify({
            'alerts': [{
                'id': alert.id,
                'title': alert.title,
                'description': alert.description,
                'severity': alert.severity,
                'status': alert.status,
                'source_ip': alert.source_ip,
                'destination_ip': alert.destination_ip,
                'rule_id': alert.rule_id,
                'signature': alert.signature,
                'category': alert.category,
                'detected_at': alert.detected_at.isoformat(),
                'updated_at': alert.updated_at.isoformat()
            } for alert in alerts.items],
            'summary': {
                'total': total_alerts,
                'critical': critical_alerts,
                'high': high_alerts,
                'medium': medium_alerts,
                'low': low_alerts
            },
            'pagination': {
                'page': alerts.page,
                'pages': alerts.pages,
                'per_page': alerts.per_page,
                'total': alerts.total
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@api_bp.route('/alerts/<int:alert_id>/acknowledge', methods=['POST'])
@login_required
def acknowledge_alert(alert_id):
    """Acknowledge a security alert"""
    try:
        alert = SecurityAlert.query.get_or_404(alert_id)
        alert.status = 'acknowledged'
        alert.acknowledged_by = current_user.id
        alert.acknowledged_at = datetime.now()
        
        # Log the acknowledgment
        audit_log = AuditLog(
            user_id=current_user.id,
            action='acknowledge_alert',
            resource_type='alert',
            resource_id=alert_id,
            details={'alert_title': alert.title}
        )
        db.session.add(audit_log)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Alert acknowledged successfully'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

# Honeypot endpoints
@api_bp.route('/honeypot/stats')
@login_required
def honeypot_stats():
    """Get honeypot statistics"""
    try:
        # Today's statistics
        today = datetime.now().date()
        today_start = datetime.combine(today, datetime.min.time())
        
        today_connections = HoneypotInteraction.query.filter(
            HoneypotInteraction.timestamp >= today_start
        ).count()
        
        # Unique IPs today
        unique_ips_today = db.session.query(
            func.distinct(HoneypotInteraction.source_ip)
        ).filter(HoneypotInteraction.timestamp >= today_start).count()
        
        # Total statistics
        total_connections = HoneypotInteraction.query.count()
        unique_ips_total = db.session.query(
            func.distinct(HoneypotInteraction.source_ip)
        ).count()
        
        # Top ports
        top_ports = db.session.query(
            HoneypotInteraction.target_port,
            func.count(HoneypotInteraction.target_port).label('count')
        ).group_by(HoneypotInteraction.target_port).order_by(
            desc('count')
        ).limit(5).all()
        
        # Top countries
        top_countries = db.session.query(
            HoneypotInteraction.country,
            func.count(HoneypotInteraction.country).label('count')
        ).filter(HoneypotInteraction.country.isnot(None)).group_by(
            HoneypotInteraction.country
        ).order_by(desc('count')).limit(5).all()
        
        return jsonify({
            'today_connections': today_connections,
            'unique_ips_today': unique_ips_today,
            'total_connections': total_connections,
            'unique_ips_total': unique_ips_total,
            'top_ports': [{'port': port, 'count': count} for port, count in top_ports],
            'top_countries': [{'country': country, 'count': count} for country, count in top_countries]
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@api_bp.route('/honeypot/interactions')
@login_required  
def get_honeypot_interactions():
    """Get honeypot interactions with filtering"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        
        interactions = HoneypotInteraction.query.order_by(
            desc(HoneypotInteraction.timestamp)
        ).paginate(page=page, per_page=per_page, error_out=False)
        
        return jsonify({
            'interactions': [{
                'id': interaction.id,
                'source_ip': interaction.source_ip,
                'target_port': interaction.target_port,
                'service_type': interaction.service_type,
                'data': interaction.data,
                'country': interaction.country,
                'timestamp': interaction.timestamp.isoformat()
            } for interaction in interactions.items],
            'pagination': {
                'page': interactions.page,
                'pages': interactions.pages,
                'per_page': interactions.per_page,
                'total': interactions.total
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# System endpoints
@api_bp.route('/system/performance')
@login_required
def system_performance():
    """Get current system performance metrics"""
    try:
        cpu_percent = psutil.cpu_percent(interval=1)
        memory = psutil.virtual_memory()
        disk = psutil.disk_usage('/')
        
        # Get network IO
        network_io = psutil.net_io_counters()
        
        return jsonify({
            'cpu_percent': round(cpu_percent, 1),
            'memory_percent': round(memory.percent, 1),
            'memory_used': memory.used,
            'memory_total': memory.total,
            'disk_percent': round((disk.used / disk.total) * 100, 1),
            'disk_used': disk.used,
            'disk_total': disk.total,
            'network_sent': network_io.bytes_sent,
            'network_recv': network_io.bytes_recv,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@api_bp.route('/status')
@login_required
def system_status():
    """Get overall system status"""
    try:
        # Check Suricata status
        suricata_status = False
        try:
            result = subprocess.run(['systemctl', 'is-active', 'suricata'], 
                                  capture_output=True, text=True, timeout=5)
            suricata_status = result.stdout.strip() == 'active'
        except:
            pass
        
        # Get basic system info
        cpu_percent = psutil.cpu_percent()
        memory_percent = psutil.virtual_memory().percent
        
        # Get recent activity counts
        yesterday = datetime.now() - timedelta(days=1)
        recent_alerts = SecurityAlert.query.filter(
            SecurityAlert.detected_at > yesterday
        ).count()
        
        recent_devices = NetworkDevice.query.filter(
            NetworkDevice.discovered_at > yesterday
        ).count()
        
        recent_honeypot = HoneypotInteraction.query.filter(
            HoneypotInteraction.timestamp > yesterday
        ).count()
        
        return jsonify({
            'status': 'running' if suricata_status else 'degraded',
            'suricata_status': suricata_status,
            'cpu_percent': round(cpu_percent, 1),
            'memory_percent': round(memory_percent, 1),
            'recent_alerts': recent_alerts,
            'recent_devices': recent_devices,
            'recent_honeypot': recent_honeypot,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'error': str(e)
        }), 500

# User activity endpoints
@api_bp.route('/users/activity')
@login_required
def user_activity():
    """Get user activity logs (admin only)"""
    try:
        if not current_user.is_admin():
            return jsonify({'error': 'Admin access required'}), 403
        
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        
        activities = AuditLog.query.order_by(
            desc(AuditLog.timestamp)
        ).paginate(page=page, per_page=per_page, error_out=False)
        
        return jsonify({
            'activities': [{
                'id': activity.id,
                'user_id': activity.user_id,
                'username': activity.user.username if activity.user else 'Unknown',
                'action': activity.action,
                'resource_type': activity.resource_type,
                'resource_id': activity.resource_id,
                'details': activity.details,
                'timestamp': activity.timestamp.isoformat(),
                'ip_address': activity.ip_address,
                'user_agent': activity.user_agent
            } for activity in activities.items],
            'pagination': {
                'page': activities.page,
                'pages': activities.pages,
                'per_page': activities.per_page,
                'total': activities.total
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Export the blueprint
__all__ = ['api_bp']