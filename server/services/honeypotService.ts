import { storage } from "../storage";
import type { InsertHoneypotInteraction, InsertAlert } from "@shared/schema";

export class HoneypotService {
  private activeHoneypots = new Map<string, any>();

  async initializeHoneypots(): Promise<void> {
    // Initialize SSH honeypot
    this.setupSSHHoneypot();
    // Initialize HTTP honeypot
    this.setupHTTPHoneypot();
    // Initialize FTP honeypot
    this.setupFTPHoneypot();
  }

  private setupSSHHoneypot(): void {
    // Simulate SSH honeypot interactions
    setInterval(async () => {
      if (Math.random() < 0.3) { // 30% chance of interaction
        const sourceIps = [
          "198.51.100.23",
          "203.0.113.45",
          "192.0.2.15",
          "198.51.100.99",
          "203.0.113.123"
        ];
        
        const credentials = [
          "admin/password123",
          "root/123456",
          "admin/admin",
          "user/password",
          "test/test"
        ];

        const sourceIp = sourceIps[Math.floor(Math.random() * sourceIps.length)];
        const credential = credentials[Math.floor(Math.random() * credentials.length)];

        const interaction: InsertHoneypotInteraction = {
          service: "SSH",
          sourceIp,
          sourcePort: 22000 + Math.floor(Math.random() * 1000),
          destinationPort: 22,
          protocol: "TCP",
          details: `Login attempt: ${credential}`,
          geoLocation: this.getGeoLocation(sourceIp),
        };

        await storage.createHoneypotInteraction(interaction);

        // Create corresponding alert
        const alert: InsertAlert = {
          severity: "info",
          title: "Honeypot SSH Interaction",
          description: `SSH login attempt on honeypot from ${sourceIp}`,
          sourceIp,
          destinationIp: "honeypot-ssh-01",
          destinationPort: 22,
          rule: "HONEYPOT SSH Access",
          ruleId: "9000001",
          isResolved: false,
        };

        await storage.createAlert(alert);
      }
    }, 30000); // Every 30 seconds
  }

  private setupHTTPHoneypot(): void {
    setInterval(async () => {
      if (Math.random() < 0.2) { // 20% chance of interaction
        const sourceIps = [
          "203.0.113.15",
          "198.51.100.45",
          "192.0.2.99",
          "203.0.113.200"
        ];
        
        const paths = [
          "/admin/config.php",
          "/wp-admin/",
          "/.env",
          "/backup.sql",
          "/admin/login.php"
        ];

        const sourceIp = sourceIps[Math.floor(Math.random() * sourceIps.length)];
        const path = paths[Math.floor(Math.random() * paths.length)];

        const interaction: InsertHoneypotInteraction = {
          service: "HTTP",
          sourceIp,
          sourcePort: 40000 + Math.floor(Math.random() * 20000),
          destinationPort: 80,
          protocol: "TCP",
          details: `GET ${path}`,
          geoLocation: this.getGeoLocation(sourceIp),
        };

        await storage.createHoneypotInteraction(interaction);
      }
    }, 45000); // Every 45 seconds
  }

  private setupFTPHoneypot(): void {
    setInterval(async () => {
      if (Math.random() < 0.15) { // 15% chance of interaction
        const sourceIps = [
          "192.0.2.45",
          "203.0.113.78",
          "198.51.100.156"
        ];

        const sourceIp = sourceIps[Math.floor(Math.random() * sourceIps.length)];

        const interaction: InsertHoneypotInteraction = {
          service: "FTP",
          sourceIp,
          sourcePort: 50000 + Math.floor(Math.random() * 10000),
          destinationPort: 21,
          protocol: "TCP",
          details: "Anonymous login attempt",
          geoLocation: this.getGeoLocation(sourceIp),
        };

        await storage.createHoneypotInteraction(interaction);
      }
    }, 60000); // Every minute
  }

  private getGeoLocation(ip: string): any {
    // Mock geo location data based on IP patterns
    const geoData = {
      "198.51.100.23": { country: "Russia", countryCode: "RU", city: "Moscow" },
      "203.0.113.45": { country: "China", countryCode: "CN", city: "Beijing" },
      "192.0.2.15": { country: "Iran", countryCode: "IR", city: "Tehran" },
      "198.51.100.99": { country: "North Korea", countryCode: "KP", city: "Pyongyang" },
    };

    return geoData[ip as keyof typeof geoData] || { country: "Unknown", countryCode: "XX", city: "Unknown" };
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
