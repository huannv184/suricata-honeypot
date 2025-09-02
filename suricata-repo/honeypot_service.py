import socket
import threading
import json
import time
from datetime import datetime
import logging
from collections import defaultdict

class HoneypotService:
    def __init__(self, config):
        self.config = config
        self.running = False
        self.stats = {
            'total_connections': 0,
            'unique_ips': set(),
            'top_ports': defaultdict(int),
            'attack_types': defaultdict(int),
            'last_interaction': None
        }
        self.interactions = []
        self.honeypot_ports = [22, 23, 25, 53, 80, 110, 143, 443, 993, 995, 1433, 3306, 3389, 5432, 6379]
    
    def start_monitoring(self):
        """Start honeypot monitoring"""
        self.running = True
        logging.info("Starting honeypot services...")
        
        # Start honeypot listeners for each port
        for port in self.honeypot_ports:
            thread = threading.Thread(target=self.start_honeypot_listener, args=(port,), daemon=True)
            thread.start()
        
        # Start interaction processor
        processor_thread = threading.Thread(target=self.process_interactions, daemon=True)
        processor_thread.start()
    
    def start_honeypot_listener(self, port):
        """Start honeypot listener on specific port"""
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            sock.bind(('0.0.0.0', port))
            sock.listen(5)
            sock.settimeout(1)  # Non-blocking with timeout
            
            logging.info(f"Honeypot listening on port {port}")
            
            while self.running:
                try:
                    client_sock, client_addr = sock.accept()
                    # Handle connection in separate thread
                    handler_thread = threading.Thread(
                        target=self.handle_connection, 
                        args=(client_sock, client_addr, port),
                        daemon=True
                    )
                    handler_thread.start()
                except socket.timeout:
                    continue
                except Exception as e:
                    if self.running:  # Only log if we're supposed to be running
                        logging.error(f"Error in honeypot listener on port {port}: {e}")
                    break
                    
        except Exception as e:
            logging.error(f"Failed to start honeypot on port {port}: {e}")
        finally:
            try:
                sock.close()
            except:
                pass
    
    def handle_connection(self, client_sock, client_addr, port):
        """Handle honeypot connection"""
        try:
            client_ip = client_addr[0]
            timestamp = datetime.now().isoformat()
            
            # Log the interaction
            interaction = {
                'timestamp': timestamp,
                'source_ip': client_ip,
                'source_port': client_addr[1],
                'target_port': port,
                'service': self.get_service_name(port),
                'data': ''
            }
            
            # Try to read data from connection
            client_sock.settimeout(5)
            try:
                data = client_sock.recv(1024).decode('utf-8', errors='ignore')
                interaction['data'] = data[:200]  # Limit data size
            except:
                pass
            
            # Send fake response based on service
            response = self.get_fake_response(port)
            if response:
                try:
                    client_sock.send(response.encode())
                except:
                    pass
            
            # Update statistics
            self.update_stats(client_ip, port, interaction)
            
            # Store interaction
            self.interactions.append(interaction)
            if len(self.interactions) > 1000:  # Keep only last 1000 interactions
                self.interactions.pop(0)
            
            # Send alert for suspicious activity
            self.send_honeypot_alert(interaction)
            
            logging.info(f"Honeypot interaction: {client_ip}:{client_addr[1]} -> port {port}")
            
        except Exception as e:
            logging.error(f"Error handling honeypot connection: {e}")
        finally:
            try:
                client_sock.close()
            except:
                pass
    
    def get_service_name(self, port):
        """Get service name for port"""
        services = {
            22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 80: 'HTTP',
            110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 993: 'IMAPS', 995: 'POP3S',
            1433: 'MSSQL', 3306: 'MySQL', 3389: 'RDP', 5432: 'PostgreSQL', 6379: 'Redis'
        }
        return services.get(port, f'Port-{port}')
    
    def get_fake_response(self, port):
        """Get fake response for service"""
        responses = {
            22: 'SSH-2.0-OpenSSH_7.4\r\n',
            23: 'Welcome to Linux Telnet Server\r\nLogin: ',
            25: '220 mail.example.com ESMTP Service ready\r\n',
            80: 'HTTP/1.1 200 OK\r\nServer: Apache/2.4.41\r\nContent-Type: text/html\r\n\r\n<html><body>Welcome</body></html>',
            443: 'HTTP/1.1 200 OK\r\nServer: nginx/1.18.0\r\nContent-Type: text/html\r\n\r\n<html><body>Secure Site</body></html>',
            3306: '\x5a\x00\x00\x00\x0a5.7.32\x00',  # MySQL handshake
            3389: '\x03\x00\x00\x13\x0e\xd0\x00\x00\x12\x34\x00'  # RDP response
        }
        return responses.get(port, '')
    
    def update_stats(self, client_ip, port, interaction):
        """Update honeypot statistics"""
        self.stats['total_connections'] += 1
        self.stats['unique_ips'].add(client_ip)
        self.stats['top_ports'][port] += 1
        self.stats['last_interaction'] = interaction['timestamp']
        
        # Analyze attack type
        service = self.get_service_name(port)
        data = interaction.get('data', '').lower()
        
        if port in [22, 23] and ('admin' in data or 'root' in data or 'password' in data):
            self.stats['attack_types']['Brute Force'] += 1
        elif port in [80, 443] and any(x in data for x in ['script', 'sql', 'union', 'select']):
            self.stats['attack_types']['Web Attack'] += 1
        elif port in [1433, 3306, 5432] and any(x in data for x in ['select', 'union', 'drop', 'insert']):
            self.stats['attack_types']['SQL Injection'] += 1
        else:
            self.stats['attack_types']['Port Scan'] += 1
    
    def send_honeypot_alert(self, interaction):
        """Send honeypot alert via Telegram"""
        if self.config.TELEGRAM_BOT_TOKEN in ["YOUR_TELEGRAM_BOT_TOKEN", ""]:
            return
        
        message = f"🍯 Honeypot Alert\n"
        message += f"🎯 Target: {interaction['service']} (Port {interaction['target_port']})\n"
        message += f"📡 Source: {interaction['source_ip']}:{interaction['source_port']}\n"
        message += f"⏰ Time: {interaction['timestamp']}\n"
        if interaction['data']:
            message += f"📝 Data: {interaction['data'][:100]}..."
        
        # Send to Telegram (implement using requests)
        url = f"https://api.telegram.org/bot{self.config.TELEGRAM_BOT_TOKEN}/sendMessage"
        payload = {
            'chat_id': self.config.TELEGRAM_CHAT_ID,
            'text': message,
            'parse_mode': 'HTML'
        }
        try:
            import requests
            requests.post(url, json=payload, timeout=10)
        except Exception as e:
            logging.error(f"Failed to send honeypot alert: {e}")
    
    def process_interactions(self):
        """Process and analyze interactions"""
        while self.running:
            try:
                # Perform periodic analysis
                self.analyze_attack_patterns()
                time.sleep(60)  # Run every minute
            except Exception as e:
                logging.error(f"Error processing interactions: {e}")
                time.sleep(60)
    
    def analyze_attack_patterns(self):
        """Analyze attack patterns"""
        # This is where we could implement more sophisticated analysis
        # For now, we'll just log some basic statistics
        if self.interactions:
            recent_interactions = [i for i in self.interactions if 
                                 (datetime.now() - datetime.fromisoformat(i['timestamp'])).total_seconds() < 3600]
            if len(recent_interactions) > 10:
                logging.warning(f"High honeypot activity: {len(recent_interactions)} interactions in last hour")
    
    def get_stats(self):
        """Get honeypot statistics"""
        stats_copy = self.stats.copy()
        stats_copy['unique_ips'] = len(self.stats['unique_ips'])
        stats_copy['top_ports'] = dict(sorted(self.stats['top_ports'].items(), key=lambda x: x[1], reverse=True)[:5])
        stats_copy['attack_types'] = dict(self.stats['attack_types'])
        return stats_copy
    
    def get_recent_interactions(self, limit=50):
        """Get recent interactions"""
        return self.interactions[-limit:]
    
    def stop_monitoring(self):
        """Stop honeypot monitoring"""
        self.running = False
