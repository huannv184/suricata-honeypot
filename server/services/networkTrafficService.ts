import { exec } from "child_process";
import { promisify } from "util";
import { storage } from "../storage";
import type { InsertNetworkTraffic } from "@shared/schema";

const execAsync = promisify(exec);

export class NetworkTrafficService {
  private isMonitoring = false;
  private monitoringInterval: NodeJS.Timeout | null = null;

  async startMonitoring(): Promise<{ success: boolean; message: string }> {
    if (this.isMonitoring) {
      return { success: false, message: "Network traffic monitoring is already running" };
    }

    try {
      // Check if we can access network interfaces
      await this.checkNetworkAccess();
      
      this.isMonitoring = true;
      
      // Start real-time network monitoring
      this.startRealTimeMonitoring();
      
      // Start netstat monitoring for connections
      this.startConnectionMonitoring();
      
      return { success: true, message: "Network traffic monitoring started successfully" };
    } catch (error) {
      return {
        success: false,
        message: `Failed to start network monitoring: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  async stopMonitoring(): Promise<{ success: boolean; message: string }> {
    this.isMonitoring = false;
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    
    return { success: true, message: "Network traffic monitoring stopped" };
  }

  private async checkNetworkAccess(): Promise<void> {
    // Check if we can read network statistics
    await execAsync("cat /proc/net/dev");
  }

  private startRealTimeMonitoring(): void {
    // Monitor network statistics every 10 seconds
    this.monitoringInterval = setInterval(async () => {
      try {
        await this.captureNetworkStats();
        await this.captureActiveConnections();
      } catch (error) {
        console.error("Network monitoring error:", error);
      }
    }, 10000);
  }

  private async captureNetworkStats(): Promise<void> {
    try {
      // Get network interface statistics
      const { stdout } = await execAsync("cat /proc/net/dev");
      const lines = stdout.split('\n').slice(2); // Skip headers
      
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 17) continue;
        
        const interface_name = parts[0].replace(':', '');
        if (interface_name === 'lo') continue; // Skip loopback
        
        const rxBytes = parseInt(parts[1]);
        const rxPackets = parseInt(parts[2]);
        const txBytes = parseInt(parts[9]);
        const txPackets = parseInt(parts[10]);
        
        // Only log if there's actual traffic
        if (rxBytes > 0 || txBytes > 0) {
          const traffic: InsertNetworkTraffic = {
            sourceIp: 'system',
            destinationIp: 'system',
            sourcePort: 0,
            destinationPort: 0,
            protocol: 'system',
            bytes: rxBytes + txBytes,
            packets: rxPackets + txPackets,
            action: 'monitored'
          };
          
          await storage.createNetworkTraffic(traffic);
        }
      }
    } catch (error) {
      console.error("Failed to capture network stats:", error);
    }
  }

  private async captureActiveConnections(): Promise<void> {
    try {
      // Get active TCP connections
      const { stdout: tcpConnections } = await execAsync("netstat -tn 2>/dev/null | grep ESTABLISHED");
      const tcpLines = tcpConnections.split('\n').filter(line => line.trim());
      
      for (const line of tcpLines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 6) continue;
        
        const localAddress = parts[3];
        const remoteAddress = parts[4];
        
        const [sourceIp, sourcePort] = this.parseAddress(localAddress);
        const [destinationIp, destinationPort] = this.parseAddress(remoteAddress);
        
        // Only log external connections (not localhost)
        if (sourceIp !== '127.0.0.1' && destinationIp !== '127.0.0.1') {
          const traffic: InsertNetworkTraffic = {
            sourceIp,
            destinationIp,
            sourcePort: parseInt(sourcePort) || 0,
            destinationPort: parseInt(destinationPort) || 0,
            protocol: 'tcp',
            bytes: 0, // Connection info, not byte count
            packets: 1, // Mark as one connection
            action: 'established'
          };
          
          await storage.createNetworkTraffic(traffic);
        }
      }
      
      // Get active UDP connections
      const { stdout: udpConnections } = await execAsync("netstat -un 2>/dev/null | grep -v '0.0.0.0'");
      const udpLines = udpConnections.split('\n').filter(line => line.trim());
      
      for (const line of udpLines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 5) continue;
        
        const localAddress = parts[3];
        const [sourceIp, sourcePort] = this.parseAddress(localAddress);
        
        // Only log non-localhost UDP services
        if (sourceIp !== '127.0.0.1' && sourceIp !== '0.0.0.0') {
          const traffic: InsertNetworkTraffic = {
            sourceIp,
            destinationIp: 'any',
            sourcePort: parseInt(sourcePort) || 0,
            destinationPort: 0,
            protocol: 'udp',
            bytes: 0,
            packets: 1,
            action: 'listening'
          };
          
          await storage.createNetworkTraffic(traffic);
        }
      }
    } catch (error) {
      console.error("Failed to capture active connections:", error);
    }
  }

  private parseAddress(address: string): [string, string] {
    const lastColon = address.lastIndexOf(':');
    if (lastColon === -1) return [address, '0'];
    
    const ip = address.substring(0, lastColon);
    const port = address.substring(lastColon + 1);
    
    return [ip, port];
  }

  private startConnectionMonitoring(): void {
    // Monitor for suspicious connection patterns
    setInterval(async () => {
      try {
        await this.detectSuspiciousActivity();
      } catch (error) {
        console.error("Suspicious activity detection error:", error);
      }
    }, 30000); // Every 30 seconds
  }

  private async detectSuspiciousActivity(): Promise<void> {
    try {
      // Check for connections to suspicious ports
      const { stdout } = await execAsync("netstat -tn 2>/dev/null");
      const lines = stdout.split('\n');
      
      const suspiciousPorts = [6667, 6668, 6669, 1337, 31337, 4444, 5555]; // Common backdoor ports
      
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 6) continue;
        
        const remoteAddress = parts[4];
        const [ip, portStr] = this.parseAddress(remoteAddress);
        const port = parseInt(portStr);
        
        if (suspiciousPorts.includes(port)) {
          console.warn(`Suspicious connection detected: ${remoteAddress}`);
          
          // Log suspicious traffic
          const traffic: InsertNetworkTraffic = {
            sourceIp: 'system',
            destinationIp: ip,
            sourcePort: 0,
            destinationPort: port,
            protocol: 'tcp',
            bytes: 0,
            packets: 1,
            action: 'suspicious'
          };
          
          await storage.createNetworkTraffic(traffic);
        }
      }
    } catch (error) {
      console.error("Failed to detect suspicious activity:", error);
    }
  }

  async getTrafficStats(): Promise<{
    totalBytes: number;
    totalPackets: number;
    topSourceIps: Array<{ ip: string; count: number }>;
    topPorts: Array<{ port: number; count: number }>;
  }> {
    const traffic = await storage.getNetworkTraffic(1000);
    
    const stats = {
      totalBytes: 0,
      totalPackets: 0,
      sourceIps: new Map<string, number>(),
      ports: new Map<number, number>()
    };
    
    // Process last 24 hours
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    traffic.forEach(entry => {
      if (new Date(entry.createdAt!) > oneDayAgo) {
        stats.totalBytes += entry.bytes;
        stats.totalPackets += entry.packets;
        
        // Count source IPs
        const count = stats.sourceIps.get(entry.sourceIp) || 0;
        stats.sourceIps.set(entry.sourceIp, count + 1);
        
        // Count destination ports
        if (entry.destinationPort > 0) {
          const portCount = stats.ports.get(entry.destinationPort) || 0;
          stats.ports.set(entry.destinationPort, portCount + 1);
        }
      }
    });
    
    return {
      totalBytes: stats.totalBytes,
      totalPackets: stats.totalPackets,
      topSourceIps: Array.from(stats.sourceIps.entries())
        .map(([ip, count]) => ({ ip, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      topPorts: Array.from(stats.ports.entries())
        .map(([port, count]) => ({ port, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)
    };
  }

  getMonitoringStatus(): { monitoring: boolean; uptime: number } {
    return {
      monitoring: this.isMonitoring,
      uptime: this.isMonitoring ? Date.now() : 0
    };
  }
}

export const networkTrafficService = new NetworkTrafficService();