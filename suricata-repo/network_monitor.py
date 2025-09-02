import json
import subprocess
import requests
import time
from datetime import datetime
from collections import defaultdict
import logging

# Handle nmap import
try:
    import nmap
    NMAP_AVAILABLE = True
    logging.info("✅ python-nmap module is available")
except ImportError:
    NMAP_AVAILABLE = False
    logging.warning("⚠️ python-nmap not installed, network scanning will be disabled")
    # Create fake nmap class to prevent errors
    class FakeNmap:
        def PortScanner(self):
            class FakePortScanner:
                def scan(self, *args, **kwargs):
                    return {}
                def all_hosts(self):
                    return []
                def __getitem__(self, key):
                    class FakeHost:
                        def state(self):
                            return 'up'
                        def hostname(self):
                            return 'Unknown'
                        def __getitem__(self, key):
                            if key == 'addresses':
                                return {'mac': 'Unknown'}
                            elif key == 'vendor':
                                return {}
                    return FakeHost()
            return FakePortScanner()
    nmap = FakeNmap()

class NetworkMonitor:
    def __init__(self, config):
        self.config = config
        # Hỗ trợ nhiều dải mạng
        self.network_ranges = self._parse_network_ranges(config.NETWORK_RANGE)
        self.devices = {}
        self.network_stats = {
            'total_devices': 0,
            'online_devices': 0,
            'new_devices': 0,
            'offline_devices': 0,
            'last_scan': None,
            'networks_scanned': len(self.network_ranges),
            'network_details': {}
        }
        
        self.nmap_available = NMAP_AVAILABLE
        if NMAP_AVAILABLE:
            self.nm = nmap.PortScanner()
            logging.info("✅ Nmap scanner initialized")
        else:
            self.nm = None
            logging.warning("⚠️ Nmap scanner disabled")
        
        self.running = False
        logging.info(f"🌐 Monitoring {len(self.network_ranges)} network ranges: {', '.join(self.network_ranges)}")
    
    def _parse_network_ranges(self, network_range_config):
        """Parse network ranges from config - supports single or multiple ranges"""
        if isinstance(network_range_config, str):
            # Hỗ trợ nhiều dải mạng cách nhau bằng dấu phẩy
            ranges = [r.strip() for r in network_range_config.split(',')]
        elif isinstance(network_range_config, list):
            ranges = network_range_config
        else:
            ranges = [str(network_range_config)]
        
        # Validate và làm sạch các dải mạng
        valid_ranges = []
        for r in ranges:
            if r and r not in ['', 'None']:
                valid_ranges.append(r)
        
        return valid_ranges if valid_ranges else ['192.168.1.0/24']
    
    def get_network_info(self):
        """Get network interface information automatically"""
        try:
            result = subprocess.run(['ip', '-j', 'route'], capture_output=True, text=True)
            routes = json.loads(result.stdout)
            
            discovered_ranges = []
            for route in routes:
                if route.get('dst') == 'default':
                    dev = route.get('dev')
                    if dev:
                        ip_result = subprocess.run(['ip', '-j', 'addr', 'show', dev], 
                                                 capture_output=True, text=True)
                        ip_info = json.loads(ip_result.stdout)
                        if ip_info and 'addr_info' in ip_info[0]:
                            for addr in ip_info[0]['addr_info']:
                                if addr['family'] == 'inet':
                                    ip_parts = addr['local'].split('.')
                                    network_range = f"{ip_parts[0]}.{ip_parts[1]}.{ip_parts[2]}.0/24"
                                    discovered_ranges.append(network_range)
            
            if discovered_ranges:
                self.network_ranges = discovered_ranges
                logging.info(f"📡 Auto-discovered network ranges: {', '.join(discovered_ranges)}")
                return discovered_ranges
        except Exception as e:
            logging.error(f"Error getting network info: {e}")
        
        return self.network_ranges
    
    def scan_network(self):
        """Scan all configured networks"""
        if not self.nmap_available or self.nm is None:
            logging.warning("⚠️ Nmap not available, skipping network scan")
            return False
            
        try:
            logging.info(f"[{datetime.now()}] Scanning {len(self.network_ranges)} networks: {', '.join(self.network_ranges)}")
            
            all_devices = {}
            total_new_devices = 0
            network_details = {}
            
            for network_range in self.network_ranges:
                try:
                    logging.info(f"🔍 Scanning network range: {network_range}")
                    
                    # Scan với nmap cho từng dải mạng
                    self.nm.scan(hosts=network_range, arguments='-sn -T4')
                    
                    range_devices = []
                    range_new_devices = 0
                    
                    for host in self.nm.all_hosts():
                        if self.nm[host].state() == 'up':
                            mac_address = self.nm[host]['addresses'].get('mac', 'Unknown')
                            vendor = self.nm[host]['vendor'].get(mac_address, 'Unknown') if mac_address != 'Unknown' else 'Unknown'
                            
                            device_info = {
                                'ip': host,
                                'mac': mac_address,
                                'vendor': vendor,
                                'hostname': self.nm[host].hostname() or 'Unknown',
                                'status': 'online',
                                'network_range': network_range,
                                'last_seen': datetime.now().isoformat(),
                                'first_seen': datetime.now().isoformat()
                            }
                            
                            # Kiểm tra thiết bị mới
                            if host not in self.devices:
                                device_info['first_seen'] = datetime.now().isoformat()
                                range_new_devices += 1
                                total_new_devices += 1
                                logging.warning(f"⚠️ New device in {network_range}: {host} ({mac_address})")
                                
                                # Gửi cảnh báo Telegram
                                message = f"🚨 New Device Detected\n"
                                message += f"🌐 Network: {network_range}\n"
                                message += f"📡 IP: {host}\n"
                                message += f"🔗 MAC: {mac_address}\n"
                                message += f"🏷️ Vendor: {vendor}\n"
                                message += f"⏰ Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"
                                self.send_telegram_alert(message)
                            else:
                                device_info['first_seen'] = self.devices[host]['first_seen']
                            
                            all_devices[host] = device_info
                            range_devices.append(device_info)
                    
                    # Lưu thống kê cho từng mạng
                    network_details[network_range] = {
                        'total_devices': len(range_devices),
                        'new_devices': range_new_devices,
                        'devices': range_devices
                    }
                    
                    logging.info(f"✅ {network_range}: Found {len(range_devices)} devices ({range_new_devices} new)")
                    
                except Exception as e:
                    logging.error(f"Error scanning {network_range}: {e}")
                    network_details[network_range] = {
                        'total_devices': 0,
                        'new_devices': 0,
                        'devices': [],
                        'error': str(e)
                    }
            
            # Cập nhật thống kê tổng
            self.network_stats = {
                'total_devices': len(all_devices),
                'online_devices': len(all_devices),
                'new_devices': total_new_devices,
                'offline_devices': len(self.devices) - len(all_devices),
                'last_scan': datetime.now().isoformat(),
                'networks_scanned': len(self.network_ranges),
                'network_details': network_details
            }
            
            self.devices = all_devices
            logging.info(f"🎯 Scan completed: {len(all_devices)} total devices across {len(self.network_ranges)} networks")
            return True
            
        except Exception as e:
            logging.error(f"Multi-network scan error: {e}")
            return False
    
    def send_telegram_alert(self, message):
        """Send alert via Telegram"""
        if self.config.TELEGRAM_BOT_TOKEN in ["YOUR_TELEGRAM_BOT_TOKEN", ""]:
            return False
        
        url = f"https://api.telegram.org/bot{self.config.TELEGRAM_BOT_TOKEN}/sendMessage"
        payload = {
            'chat_id': self.config.TELEGRAM_CHAT_ID,
            'text': message,
            'parse_mode': 'HTML'
        }
        try:
            response = requests.post(url, json=payload, timeout=10)
            return response.status_code == 200
        except Exception as e:
            logging.error(f"Telegram notification error: {e}")
            return False
    
    def continuous_monitoring(self):
        """Continuous monitoring loop"""
        self.running = True
        while self.running:
            self.scan_network()
            time.sleep(self.config.SCAN_INTERVAL)
    
    def stop_monitoring(self):
        """Stop monitoring"""
        self.running = False
    
    def get_network_stats(self):
        """Get network statistics"""
        return self.network_stats
    
    def get_all_devices(self):
        """Get all devices list"""
        return list(self.devices.values())
    
    def get_device_by_ip(self, ip_address):
        """Get device by IP address"""
        return self.devices.get(ip_address)
    
    def get_devices_by_network(self, network_range):
        """Get devices from specific network range"""
        return [device for device in self.devices.values() 
                if device.get('network_range') == network_range]
    
    def add_network_range(self, network_range):
        """Add new network range for monitoring"""
        if network_range not in self.network_ranges:
            self.network_ranges.append(network_range)
            self.network_stats['networks_scanned'] = len(self.network_ranges)
            logging.info(f"➕ Added network range: {network_range}")
            return True
        return False
    
    def remove_network_range(self, network_range):
        """Remove network range from monitoring"""
        if network_range in self.network_ranges and len(self.network_ranges) > 1:
            self.network_ranges.remove(network_range)
            self.network_stats['networks_scanned'] = len(self.network_ranges)
            # Remove devices from this network
            devices_to_remove = [ip for ip, device in self.devices.items() 
                               if device.get('network_range') == network_range]
            for ip in devices_to_remove:
                del self.devices[ip]
            logging.info(f"➖ Removed network range: {network_range}")
            return True
        return False
    
    def get_network_summary(self):
        """Get summary of all monitored networks"""
        summary = {
            'total_networks': len(self.network_ranges),
            'network_ranges': self.network_ranges,
            'total_devices': len(self.devices),
            'networks_detail': {}
        }
        
        for network_range in self.network_ranges:
            devices_in_network = self.get_devices_by_network(network_range)
            summary['networks_detail'][network_range] = {
                'device_count': len(devices_in_network),
                'online_devices': len([d for d in devices_in_network if d.get('status') == 'online']),
                'devices': devices_in_network[:10]  # Limit to first 10 for summary
            }
        
        return summary