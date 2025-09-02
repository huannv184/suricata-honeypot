import {
  users,
  alerts,
  honeypotInteractions,
  networkTraffic,
  suricataRules,
  systemMetrics,
  type User,
  type UpsertUser,
  type Alert,
  type InsertAlert,
  type HoneypotInteraction,
  type InsertHoneypotInteraction,
  type NetworkTraffic,
  type InsertNetworkTraffic,
  type SuricataRule,
  type InsertSuricataRule,
  type SystemMetrics,
  type InsertSystemMetrics,
} from "@shared/schema";
import { randomUUID } from "crypto";

// Helper function to convert undefined to null for database compatibility
function normalizeNullable<T extends Record<string, any>>(obj: T): T {
  const normalized = { ...obj };
  for (const key in normalized) {
    if (normalized[key] === undefined) {
      normalized[key] = null as any;
    }
  }
  return normalized;
}

// Interface for storage operations
export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Alert operations
  getAlerts(limit?: number): Promise<Alert[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  updateAlert(id: string, updates: Partial<InsertAlert>): Promise<Alert | undefined>;
  resolveAlert(id: string): Promise<Alert | undefined>;
  
  // Honeypot operations
  getHoneypotInteractions(limit?: number): Promise<HoneypotInteraction[]>;
  createHoneypotInteraction(interaction: InsertHoneypotInteraction): Promise<HoneypotInteraction>;
  
  // Network traffic operations
  getNetworkTraffic(limit?: number): Promise<NetworkTraffic[]>;
  createNetworkTraffic(traffic: InsertNetworkTraffic): Promise<NetworkTraffic>;
  
  // Rule operations
  getRules(): Promise<SuricataRule[]>;
  createRule(rule: InsertSuricataRule): Promise<SuricataRule>;
  updateRule(id: string, updates: Partial<InsertSuricataRule>): Promise<SuricataRule | undefined>;
  deleteRule(id: string): Promise<boolean>;
  
  // System metrics operations
  getLatestSystemMetrics(): Promise<SystemMetrics | undefined>;
  createSystemMetrics(metrics: InsertSystemMetrics): Promise<SystemMetrics>;
  
  // Statistics operations
  getAlertStats(): Promise<{ high: number; medium: number; low: number; info: number }>;
  getTopAttackers(limit?: number): Promise<Array<{ ip: string; attacks: number }>>;
  getTopTargets(limit?: number): Promise<Array<{ ip: string; attacks: number }>>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private alerts: Map<string, Alert> = new Map();
  private honeypotInteractions: Map<string, HoneypotInteraction> = new Map();
  private networkTraffic: Map<string, NetworkTraffic> = new Map();
  private suricataRules: Map<string, SuricataRule> = new Map();
  private systemMetrics: Map<string, SystemMetrics> = new Map();

  constructor() {
    // Initialize with some default rules and mock data
    this.initializeDefaultRules();
    this.initializeMockData();
  }

  private initializeDefaultRules() {
    const defaultRules: InsertSuricataRule[] = [
      {
        sid: 2012345,
        name: "ET TROJAN Suspicious Outbound Connection",
        signature: 'alert tcp $HOME_NET any -> $EXTERNAL_NET any (msg:"ET TROJAN Suspicious Outbound Connection"; sid:2012345;)',
        category: "trojan",
        isEnabled: true,
        isCustom: false,
        matches: 12,
      },
      {
        sid: 9000001,
        name: "CUSTOM Honeypot SSH Alert",
        signature: 'alert tcp any any -> $HONEYPOT_NET 22 (msg:"Honeypot SSH access"; sid:9000001;)',
        category: "honeypot",
        isEnabled: true,
        isCustom: true,
        matches: 89,
      },
      {
        sid: 2001219,
        name: "ET SCAN Nmap OS Detection",
        signature: 'alert tcp any any -> $HOME_NET any (msg:"ET SCAN Nmap OS Detection"; sid:2001219;)',
        category: "scan",
        isEnabled: false,
        isCustom: false,
        matches: 0,
      },
    ];

    defaultRules.forEach(rule => {
      const id = randomUUID();
      const fullRule: SuricataRule = normalizeNullable({
        ...rule,
        id,
        lastModified: new Date(),
        createdAt: new Date(),
      });
      this.suricataRules.set(id, fullRule);
    });
  }

  private initializeMockData() {
    // Create sample alerts
    const sampleAlerts: InsertAlert[] = [
      {
        severity: "high",
        title: "Suspicious SSH Connection Attempt",
        description: "Multiple failed SSH login attempts from IP 192.168.1.100",
        sourceIp: "192.168.1.100",
        destinationIp: "10.0.0.1",
        destinationPort: 22,
        rule: "ET TROJAN SSH Brute Force",
        ruleId: "2012345",
        isResolved: false
      },
      {
        severity: "medium", 
        title: "Port Scan Detected",
        description: "Nmap scan detected from external IP",
        sourceIp: "45.32.123.45",
        destinationIp: "10.0.0.5",
        destinationPort: null,
        rule: "ET SCAN Nmap OS Detection",
        ruleId: "2001219",
        isResolved: false
      },
      {
        severity: "low",
        title: "Honeypot HTTP Access",
        description: "Suspicious HTTP request to honeypot service",
        sourceIp: "172.16.0.50",
        destinationIp: "10.0.0.10",
        destinationPort: 80,
        rule: "CUSTOM Honeypot HTTP Alert",
        ruleId: "9000002",
        isResolved: true
      }
    ];

    sampleAlerts.forEach(alert => this.createAlert(alert));

    // Create sample honeypot interactions
    const sampleInteractions: InsertHoneypotInteraction[] = [
      {
        service: "ssh",
        sourceIp: "45.76.123.98",
        sourcePort: 54321,
        destinationPort: 22,
        protocol: "tcp",
        details: "Login attempt: admin/password123",
        geoLocation: { country: "Unknown", city: "Unknown" }
      },
      {
        service: "http",
        sourceIp: "192.168.1.200", 
        sourcePort: 47832,
        destinationPort: 80,
        protocol: "tcp",
        details: "GET /admin.php HTTP/1.1",
        geoLocation: { country: "US", city: "New York" }
      },
      {
        service: "ftp",
        sourceIp: "203.0.113.45",
        sourcePort: 38291,
        destinationPort: 21,
        protocol: "tcp", 
        details: "Anonymous FTP connection attempt",
        geoLocation: { country: "CN", city: "Beijing" }
      }
    ];

    sampleInteractions.forEach(interaction => this.createHoneypotInteraction(interaction));

    // Create sample network traffic
    const sampleTraffic: InsertNetworkTraffic[] = [
      {
        sourceIp: "10.0.0.15",
        destinationIp: "8.8.8.8",
        sourcePort: 49152,
        destinationPort: 53,
        protocol: "udp",
        bytes: 128,
        packets: 2,
        action: "allowed"
      },
      {
        sourceIp: "192.168.1.100",
        destinationIp: "10.0.0.1",
        sourcePort: 54321,
        destinationPort: 22,
        protocol: "tcp",
        bytes: 2048,
        packets: 15,
        action: "blocked"
      }
    ];

    sampleTraffic.forEach(traffic => this.createNetworkTraffic(traffic));

    // Create sample system metrics
    const sampleMetrics: InsertSystemMetrics = {
      cpuUsage: 45,
      memoryUsage: 67,
      networkIo: 1024,
      packetProcessingRate: 15000,
      ruleProcessingLoad: 23,
      detectionAccuracy: 95
    };

    this.createSystemMetrics(sampleMetrics);
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existingUser = Array.from(this.users.values()).find(u => u.id === userData.id);
    
    if (existingUser) {
      const updatedUser: User = {
        ...existingUser,
        ...userData,
        updatedAt: new Date(),
      };
      this.users.set(existingUser.id, updatedUser);
      return updatedUser;
    } else {
      const newUser: User = normalizeNullable({
        ...userData,
        id: userData.id || randomUUID(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      this.users.set(newUser.id, newUser);
      return newUser;
    }
  }

  // Alert operations
  async getAlerts(limit = 100): Promise<Alert[]> {
    return Array.from(this.alerts.values())
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
      .slice(0, limit);
  }

  async createAlert(alert: InsertAlert): Promise<Alert> {
    const id = randomUUID();
    const newAlert: Alert = normalizeNullable({
      ...alert,
      id,
      createdAt: new Date(),
    });
    this.alerts.set(id, newAlert);
    return newAlert;
  }

  async updateAlert(id: string, updates: Partial<InsertAlert>): Promise<Alert | undefined> {
    const alert = this.alerts.get(id);
    if (!alert) return undefined;
    
    const updatedAlert: Alert = { ...alert, ...updates };
    this.alerts.set(id, updatedAlert);
    return updatedAlert;
  }

  async resolveAlert(id: string): Promise<Alert | undefined> {
    return this.updateAlert(id, { isResolved: true });
  }

  // Honeypot operations
  async getHoneypotInteractions(limit = 100): Promise<HoneypotInteraction[]> {
    return Array.from(this.honeypotInteractions.values())
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
      .slice(0, limit);
  }

  async createHoneypotInteraction(interaction: InsertHoneypotInteraction): Promise<HoneypotInteraction> {
    const id = randomUUID();
    const newInteraction: HoneypotInteraction = normalizeNullable({
      ...interaction,
      id,
      createdAt: new Date(),
    });
    this.honeypotInteractions.set(id, newInteraction);
    return newInteraction;
  }

  // Network traffic operations
  async getNetworkTraffic(limit = 100): Promise<NetworkTraffic[]> {
    return Array.from(this.networkTraffic.values())
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
      .slice(0, limit);
  }

  async createNetworkTraffic(traffic: InsertNetworkTraffic): Promise<NetworkTraffic> {
    const id = randomUUID();
    const newTraffic: NetworkTraffic = normalizeNullable({
      ...traffic,
      id,
      createdAt: new Date(),
    });
    this.networkTraffic.set(id, newTraffic);
    return newTraffic;
  }

  // Rule operations
  async getRules(): Promise<SuricataRule[]> {
    return Array.from(this.suricataRules.values())
      .sort((a, b) => new Date(b.lastModified!).getTime() - new Date(a.lastModified!).getTime());
  }

  async createRule(rule: InsertSuricataRule): Promise<SuricataRule> {
    const id = randomUUID();
    const newRule: SuricataRule = normalizeNullable({
      ...rule,
      id,
      lastModified: new Date(),
      createdAt: new Date(),
    });
    this.suricataRules.set(id, newRule);
    return newRule;
  }

  async updateRule(id: string, updates: Partial<InsertSuricataRule>): Promise<SuricataRule | undefined> {
    const rule = this.suricataRules.get(id);
    if (!rule) return undefined;
    
    const updatedRule: SuricataRule = {
      ...rule,
      ...updates,
      lastModified: new Date(),
    };
    this.suricataRules.set(id, updatedRule);
    return updatedRule;
  }

  async deleteRule(id: string): Promise<boolean> {
    return this.suricataRules.delete(id);
  }

  // System metrics operations
  async getLatestSystemMetrics(): Promise<SystemMetrics | undefined> {
    const metrics = Array.from(this.systemMetrics.values());
    if (metrics.length === 0) return undefined;
    
    return metrics.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())[0];
  }

  async createSystemMetrics(metrics: InsertSystemMetrics): Promise<SystemMetrics> {
    const id = randomUUID();
    const newMetrics: SystemMetrics = normalizeNullable({
      ...metrics,
      id,
      createdAt: new Date(),
    });
    this.systemMetrics.set(id, newMetrics);
    return newMetrics;
  }

  // Statistics operations
  async getAlertStats(): Promise<{ high: number; medium: number; low: number; info: number }> {
    const alerts = Array.from(this.alerts.values());
    const stats = { high: 0, medium: 0, low: 0, info: 0 };
    
    alerts.forEach(alert => {
      if (!alert.isResolved) {
        stats[alert.severity as keyof typeof stats]++;
      }
    });
    
    return stats;
  }

  async getTopAttackers(limit = 10): Promise<Array<{ ip: string; attacks: number }>> {
    const attackCounts = new Map<string, number>();
    
    Array.from(this.alerts.values()).forEach(alert => {
      if (alert.sourceIp) {
        attackCounts.set(alert.sourceIp, (attackCounts.get(alert.sourceIp) || 0) + 1);
      }
    });
    
    return Array.from(attackCounts.entries())
      .map(([ip, attacks]) => ({ ip, attacks }))
      .sort((a, b) => b.attacks - a.attacks)
      .slice(0, limit);
  }

  async getTopTargets(limit = 10): Promise<Array<{ ip: string; attacks: number }>> {
    const targetCounts = new Map<string, number>();
    
    Array.from(this.alerts.values()).forEach(alert => {
      if (alert.destinationIp) {
        targetCounts.set(alert.destinationIp, (targetCounts.get(alert.destinationIp) || 0) + 1);
      }
    });
    
    return Array.from(targetCounts.entries())
      .map(([ip, attacks]) => ({ ip, attacks }))
      .sort((a, b) => b.attacks - a.attacks)
      .slice(0, limit);
  }
}

export const storage = new MemStorage();
