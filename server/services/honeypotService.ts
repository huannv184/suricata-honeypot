import net from "net";
import http from "http";
import { storage } from "../storage";
import type { InsertHoneypotInteraction, InsertAlert } from "@shared/schema";

export class HoneypotService {
  private activeHoneypots = new Map<string, any>();
  private sshServer: net.Server | null = null;
  private httpServer: http.Server | null = null;
  private ftpServer: net.Server | null = null;
  
  // Configuration - Using non-standard ports to avoid conflicts
  private readonly SSH_PORT = 2222;  // Non-standard SSH port for honeypot
  private readonly HTTP_PORT = 8080; // Non-standard HTTP port for honeypot  
  private readonly FTP_PORT = 2121;  // Non-standard FTP port for honeypot

  async initializeHoneypots(): Promise<void> {
    console.log("Initializing real honeypot services...");
    
    try {
      // Initialize real honeypot services
      await this.setupSSHHoneypot();
      await this.setupHTTPHoneypot();
      await this.setupFTPHoneypot();
      
      console.log(`Honeypots started on ports: SSH:${this.SSH_PORT}, HTTP:${this.HTTP_PORT}, FTP:${this.FTP_PORT}`);
    } catch (error) {
      console.error("Failed to initialize honeypots:", error);
      // Fallback to simulation mode
      this.setupSimulationMode();
    }
  }

  private async setupSSHHoneypot(): Promise<void> {
    this.sshServer = net.createServer((socket) => {
      const clientInfo = {
        sourceIp: socket.remoteAddress?.replace('::ffff:', '') || 'unknown',
        sourcePort: socket.remotePort || 0,
        destinationPort: this.SSH_PORT
      };
      
      console.log(`SSH Honeypot: Connection from ${clientInfo.sourceIp}:${clientInfo.sourcePort}`);
      
      // Send SSH banner
      socket.write('SSH-2.0-OpenSSH_7.4\r\n');
      
      let dataBuffer = '';
      
      socket.on('data', async (data) => {
        dataBuffer += data.toString();
        
        // Log the interaction
        const interaction: InsertHoneypotInteraction = {
          service: "ssh",
          sourceIp: clientInfo.sourceIp,
          sourcePort: clientInfo.sourcePort,
          destinationPort: this.SSH_PORT,
          protocol: "tcp",
          details: `SSH connection attempt: ${dataBuffer.substring(0, 100)}`,
          geoLocation: this.getGeoLocation(clientInfo.sourceIp),
        };
        
        await storage.createHoneypotInteraction(interaction);
        
        // Create alert
        const alert: InsertAlert = {
          severity: "medium",
          title: "SSH Honeypot Access",
          description: `SSH connection attempt from ${clientInfo.sourceIp}`,
          sourceIp: clientInfo.sourceIp,
          destinationIp: "honeypot-ssh",
          destinationPort: this.SSH_PORT,
          rule: "HONEYPOT SSH Access",
          ruleId: "9000001",
          isResolved: false,
        };
        
        await storage.createAlert(alert);
        
        // Close connection after logging
        setTimeout(() => socket.end(), 1000);
      });
      
      socket.on('error', (err) => {
        console.log('SSH Honeypot socket error:', err.message);
      });
      
      // Close idle connections
      setTimeout(() => {
        if (!socket.destroyed) {
          socket.end();
        }
      }, 10000);
    });
    
    this.sshServer.listen(this.SSH_PORT, () => {
      console.log(`SSH Honeypot listening on port ${this.SSH_PORT}`);
    });
    
    this.sshServer.on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`SSH Honeypot port ${this.SSH_PORT} already in use`);
      } else {
        console.error('SSH Honeypot error:', err);
      }
    });
    
    this.activeHoneypots.set('ssh', this.sshServer);
  }

  private async setupHTTPHoneypot(): Promise<void> {
    this.httpServer = http.createServer(async (req, res) => {
      const clientIp = req.socket.remoteAddress?.replace('::ffff:', '') || 'unknown';
      const clientPort = req.socket.remotePort || 0;
      
      console.log(`HTTP Honeypot: ${req.method} ${req.url} from ${clientIp}`);
      
      // Log the interaction
      const interaction: InsertHoneypotInteraction = {
        service: "http",
        sourceIp: clientIp,
        sourcePort: clientPort,
        destinationPort: this.HTTP_PORT,
        protocol: "tcp",
        details: `${req.method} ${req.url} - User-Agent: ${req.headers['user-agent'] || 'Unknown'}`,
        geoLocation: this.getGeoLocation(clientIp),
      };
      
      await storage.createHoneypotInteraction(interaction);
      
      // Create alert for suspicious requests
      const suspiciousPatterns = ['/admin', '/wp-admin', '/.env', '/config', '/backup', '/phpmyadmin'];
      const isSuspicious = suspiciousPatterns.some(pattern => req.url?.includes(pattern));
      
      if (isSuspicious) {
        const alert: InsertAlert = {
          severity: "medium",
          title: "HTTP Honeypot Suspicious Access",
          description: `Suspicious HTTP request: ${req.method} ${req.url} from ${clientIp}`,
          sourceIp: clientIp,
          destinationIp: "honeypot-http",
          destinationPort: this.HTTP_PORT,
          rule: "HONEYPOT HTTP Suspicious Access",
          ruleId: "9000002",
          isResolved: false,
        };
        
        await storage.createAlert(alert);
      }
      
      // Send fake response
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(`
        <html>
          <head><title>Welcome</title></head>
          <body>
            <h1>Server Status: Online</h1>
            <p>System running normally.</p>
          </body>
        </html>
      `);
    });
    
    this.httpServer.listen(this.HTTP_PORT, () => {
      console.log(`HTTP Honeypot listening on port ${this.HTTP_PORT}`);
    });
    
    this.httpServer.on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`HTTP Honeypot port ${this.HTTP_PORT} already in use`);
      } else {
        console.error('HTTP Honeypot error:', err);
      }
    });
    
    this.activeHoneypots.set('http', this.httpServer);
  }

  private async setupFTPHoneypot(): Promise<void> {
    this.ftpServer = net.createServer((socket) => {
      const clientInfo = {
        sourceIp: socket.remoteAddress?.replace('::ffff:', '') || 'unknown',
        sourcePort: socket.remotePort || 0,
        destinationPort: this.FTP_PORT
      };
      
      console.log(`FTP Honeypot: Connection from ${clientInfo.sourceIp}:${clientInfo.sourcePort}`);
      
      // Send FTP welcome message
      socket.write('220 Welcome to FTP server\r\n');
      
      let commandBuffer = '';
      
      socket.on('data', async (data) => {
        commandBuffer += data.toString();
        const commands = commandBuffer.split('\r\n');
        
        for (let i = 0; i < commands.length - 1; i++) {
          const command = commands[i].trim();
          if (command) {
            await this.handleFTPCommand(socket, command, clientInfo);
          }
        }
        
        commandBuffer = commands[commands.length - 1];
      });
      
      socket.on('error', (err) => {
        console.log('FTP Honeypot socket error:', err.message);
      });
      
      // Close idle connections
      setTimeout(() => {
        if (!socket.destroyed) {
          socket.write('421 Timeout\r\n');
          socket.end();
        }
      }, 30000);
    });
    
    this.ftpServer.listen(this.FTP_PORT, () => {
      console.log(`FTP Honeypot listening on port ${this.FTP_PORT}`);
    });
    
    this.ftpServer.on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`FTP Honeypot port ${this.FTP_PORT} already in use`);
      } else {
        console.error('FTP Honeypot error:', err);
      }
    });
    
    this.activeHoneypots.set('ftp', this.ftpServer);
  }
  
  private async handleFTPCommand(socket: net.Socket, command: string, clientInfo: any): Promise<void> {
    console.log(`FTP Command from ${clientInfo.sourceIp}: ${command}`);
    
    // Log the interaction
    const interaction: InsertHoneypotInteraction = {
      service: "ftp",
      sourceIp: clientInfo.sourceIp,
      sourcePort: clientInfo.sourcePort,
      destinationPort: this.FTP_PORT,
      protocol: "tcp",
      details: `FTP Command: ${command}`,
      geoLocation: this.getGeoLocation(clientInfo.sourceIp),
    };
    
    await storage.createHoneypotInteraction(interaction);
    
    // Handle basic FTP commands
    const cmd = command.split(' ')[0].toUpperCase();
    
    switch (cmd) {
      case 'USER':
        socket.write('331 Username OK, need password\r\n');
        break;
      case 'PASS':
        socket.write('230 Login successful\r\n');
        // Create alert for login attempt
        const alert: InsertAlert = {
          severity: "low",
          title: "FTP Honeypot Login",
          description: `FTP login attempt from ${clientInfo.sourceIp}: ${command}`,
          sourceIp: clientInfo.sourceIp,
          destinationIp: "honeypot-ftp",
          destinationPort: this.FTP_PORT,
          rule: "HONEYPOT FTP Access",
          ruleId: "9000003",
          isResolved: false,
        };
        await storage.createAlert(alert);
        break;
      case 'LIST':
      case 'NLST':
        socket.write('150 Here comes the directory listing\r\n');
        socket.write('-rw-r--r-- 1 user user 1024 Jan 01 12:00 readme.txt\r\n');
        socket.write('226 Directory send OK\r\n');
        break;
      case 'PWD':
        socket.write('257 "/" is current directory\r\n');
        break;
      case 'QUIT':
        socket.write('221 Goodbye\r\n');
        socket.end();
        break;
      default:
        socket.write('502 Command not implemented\r\n');
        break;
    }
  }
  
  private setupSimulationMode(): void {
    console.log("Starting honeypot simulation mode...");
    
    // Fallback simulation if real honeypots can't start
    setInterval(async () => {
      if (Math.random() < 0.1) { // 10% chance
        const services = ['ssh', 'http', 'ftp'];
        const service = services[Math.floor(Math.random() * services.length)];
        
        const sourceIps = [
          "198.51.100.23",
          "203.0.113.45",
          "192.0.2.15"
        ];
        
        const sourceIp = sourceIps[Math.floor(Math.random() * sourceIps.length)];
        
        const interaction: InsertHoneypotInteraction = {
          service,
          sourceIp,
          sourcePort: 40000 + Math.floor(Math.random() * 20000),
          destinationPort: service === 'ssh' ? 22 : service === 'http' ? 80 : 21,
          protocol: "tcp",
          details: `Simulated ${service} connection`,
          geoLocation: this.getGeoLocation(sourceIp),
        };
        
        await storage.createHoneypotInteraction(interaction);
      }
    }, 60000); // Every minute
  }

  async stopHoneypots(): Promise<void> {
    console.log("Stopping honeypot services...");
    
    if (this.sshServer) {
      this.sshServer.close();
      this.sshServer = null;
    }
    
    if (this.httpServer) {
      this.httpServer.close();
      this.httpServer = null;
    }
    
    if (this.ftpServer) {
      this.ftpServer.close();
      this.ftpServer = null;
    }
    
    this.activeHoneypots.clear();
    console.log("All honeypots stopped");
  }
  
  getHoneypotStatus(): { ssh: boolean; http: boolean; ftp: boolean } {
    return {
      ssh: this.sshServer?.listening || false,
      http: this.httpServer?.listening || false,
      ftp: this.ftpServer?.listening || false
    };
  }
  
  private getGeoLocation(ip: string) {
    // Simple mock geo location - in production, use MaxMind GeoIP or similar
    const locations = [
      { country: "US", city: "New York", lat: 40.7128, lon: -74.0060 },
      { country: "CN", city: "Beijing", lat: 39.9042, lon: 116.4074 },
      { country: "RU", city: "Moscow", lat: 55.7558, lon: 37.6176 },
      { country: "DE", city: "Berlin", lat: 52.5200, lon: 13.4050 },
      { country: "BR", city: "São Paulo", lat: -23.5505, lon: -46.6333 },
      { country: "Unknown", city: "Unknown", lat: 0, lon: 0 }
    ];
    
    // Hash IP to get consistent location for same IP
    const hash = ip.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    return locations[Math.abs(hash) % locations.length];
  }

  async getHoneypotStats(): Promise<{ ssh: number; http: number; ftp: number }> {
    const interactions = await storage.getHoneypotInteractions(1000);
    const stats = { ssh: 0, http: 0, ftp: 0 };

    // Count interactions from last 24 hours
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    interactions.forEach(interaction => {
      if (new Date(interaction.createdAt!) > oneDayAgo) {
        const service = interaction.service.toLowerCase();
        if (service === "ssh") stats.ssh++;
        else if (service === "http") stats.http++;
        else if (service === "ftp") stats.ftp++;
      }
    });

    return stats;
  }
}

export const honeypotService = new HoneypotService();