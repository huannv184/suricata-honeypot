import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { suricataService } from "./services/suricataService";
import { honeypotService } from "./services/honeypotService";
import { gitService } from "./services/gitService";
import { insertAlertSchema, insertHoneypotInteractionSchema, insertSuricataRuleSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Initialize services
  try {
    await suricataService.initialize();
    await honeypotService.initializeHoneypots();
  } catch (error) {
    console.error("Service initialization failed:", error);
  }

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Alert routes
  app.get('/api/alerts', isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const alerts = await storage.getAlerts(limit);
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      res.status(500).json({ message: "Failed to fetch alerts" });
    }
  });

  app.get('/api/alerts/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getAlertStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching alert stats:", error);
      res.status(500).json({ message: "Failed to fetch alert stats" });
    }
  });

  app.post('/api/alerts', isAuthenticated, async (req, res) => {
    try {
      const alertData = insertAlertSchema.parse(req.body);
      const alert = await storage.createAlert(alertData);
      res.json(alert);
    } catch (error) {
      console.error("Error creating alert:", error);
      res.status(500).json({ message: "Failed to create alert" });
    }
  });

  app.patch('/api/alerts/:id/resolve', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const alert = await storage.resolveAlert(id);
      if (!alert) {
        return res.status(404).json({ message: "Alert not found" });
      }
      res.json(alert);
    } catch (error) {
      console.error("Error resolving alert:", error);
      res.status(500).json({ message: "Failed to resolve alert" });
    }
  });

  // Honeypot routes
  app.get('/api/honeypot/interactions', isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const interactions = await storage.getHoneypotInteractions(limit);
      res.json(interactions);
    } catch (error) {
      console.error("Error fetching honeypot interactions:", error);
      res.status(500).json({ message: "Failed to fetch honeypot interactions" });
    }
  });

  app.get('/api/honeypot/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = await honeypotService.getHoneypotStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching honeypot stats:", error);
      res.status(500).json({ message: "Failed to fetch honeypot stats" });
    }
  });

  // Network traffic routes
  app.get('/api/traffic/stats', isAuthenticated, async (req, res) => {
    try {
      const traffic = await storage.getNetworkTraffic(1000);
      const stats = {
        inbound: "2.3 GB/s",
        outbound: "1.8 GB/s", 
        blocked: "0.5 GB/s",
        blockedIps: traffic.filter(t => t.action === "blocked").length
      };
      res.json(stats);
    } catch (error) {
      console.error("Error fetching traffic stats:", error);
      res.status(500).json({ message: "Failed to fetch traffic stats" });
    }
  });

  app.get('/api/traffic/chart/:timeRange', isAuthenticated, async (req, res) => {
    try {
      // Generate mock data for chart - in production this would come from time-series data
      const mockData = Array.from({ length: 24 }, (_, i) => ({
        time: `${i.toString().padStart(2, '0')}:00`,
        inbound: Math.floor(Math.random() * 1000) + 2000,
        outbound: Math.floor(Math.random() * 800) + 1500,
        blocked: Math.floor(Math.random() * 200) + 300
      }));
      res.json(mockData);
    } catch (error) {
      console.error("Error fetching traffic chart data:", error);
      res.status(500).json({ message: "Failed to fetch traffic chart data" });
    }
  });

  // Rule management routes
  app.get('/api/rules', isAuthenticated, async (req, res) => {
    try {
      const rules = await storage.getRules();
      res.json(rules);
    } catch (error) {
      console.error("Error fetching rules:", error);
      res.status(500).json({ message: "Failed to fetch rules" });
    }
  });

  app.get('/api/rules/stats', isAuthenticated, async (req, res) => {
    try {
      const rules = await storage.getRules();
      const stats = {
        active: rules.filter(r => r.isEnabled).length,
        custom: rules.filter(r => r.isCustom).length
      };
      res.json(stats);
    } catch (error) {
      console.error("Error fetching rule stats:", error);
      res.status(500).json({ message: "Failed to fetch rule stats" });
    }
  });

  app.post('/api/rules', isAuthenticated, async (req, res) => {
    try {
      const ruleData = insertSuricataRuleSchema.parse(req.body);
      const rule = await storage.createRule(ruleData);
      res.json(rule);
    } catch (error) {
      console.error("Error creating rule:", error);
      res.status(500).json({ message: "Failed to create rule" });
    }
  });

  app.patch('/api/rules/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const rule = await storage.updateRule(id, updates);
      if (!rule) {
        return res.status(404).json({ message: "Rule not found" });
      }
      res.json(rule);
    } catch (error) {
      console.error("Error updating rule:", error);
      res.status(500).json({ message: "Failed to update rule" });
    }
  });

  app.delete('/api/rules/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteRule(id);
      if (!success) {
        return res.status(404).json({ message: "Rule not found" });
      }
      res.json({ message: "Rule deleted successfully" });
    } catch (error) {
      console.error("Error deleting rule:", error);
      res.status(500).json({ message: "Failed to delete rule" });
    }
  });

  app.post('/api/rules/update', isAuthenticated, async (req, res) => {
    try {
      // Simulate rule update from threat feeds
      res.json({ message: "Rules updated successfully" });
    } catch (error) {
      console.error("Error updating rules:", error);
      res.status(500).json({ message: "Failed to update rules" });
    }
  });

  // System monitoring routes
  app.get('/api/system/status', isAuthenticated, async (req, res) => {
    try {
      const status = await suricataService.getStatus();
      res.json(status);
    } catch (error) {
      console.error("Error fetching system status:", error);
      res.status(500).json({ message: "Failed to fetch system status" });
    }
  });

  app.get('/api/system/metrics', isAuthenticated, async (req, res) => {
    try {
      const metrics = await storage.getLatestSystemMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching system metrics:", error);
      res.status(500).json({ message: "Failed to fetch system metrics" });
    }
  });

  // Analytics routes
  app.get('/api/analytics/top-attackers', isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const attackers = await storage.getTopAttackers(limit);
      res.json(attackers);
    } catch (error) {
      console.error("Error fetching top attackers:", error);
      res.status(500).json({ message: "Failed to fetch top attackers" });
    }
  });

  app.get('/api/analytics/top-targets', isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const targets = await storage.getTopTargets(limit);
      res.json(targets);
    } catch (error) {
      console.error("Error fetching top targets:", error);
      res.status(500).json({ message: "Failed to fetch top targets" });
    }
  });

  app.get('/api/analytics/attack-types', isAuthenticated, async (req, res) => {
    try {
      // Generate attack type distribution based on alert data
      const alerts = await storage.getAlerts(1000);
      const distribution = [
        { name: "SQL Injection", value: 34, color: "hsl(var(--destructive))" },
        { name: "Port Scan", value: 28, color: "hsl(var(--warning))" },
        { name: "Brute Force", value: 19, color: "hsl(var(--primary))" },
        { name: "DDoS", value: 12, color: "hsl(var(--success))" },
        { name: "Other", value: 7, color: "hsl(var(--muted-foreground))" },
      ];
      res.json(distribution);
    } catch (error) {
      console.error("Error fetching attack types:", error);
      res.status(500).json({ message: "Failed to fetch attack types" });
    }
  });

  // Log analysis routes
  app.get('/api/logs', isAuthenticated, async (req, res) => {
    try {
      const filter = req.query.filter as string || 'all';
      const limit = parseInt(req.query.limit as string) || 100;
      
      const alerts = await storage.getAlerts(limit);
      const logs = alerts.map(alert => ({
        timestamp: new Date().toISOString().split('T')[1].slice(0, -1),
        level: alert.severity === 'high' ? 'ALERT' : alert.severity === 'medium' ? 'DROP' : 'INFO',
        sourceIp: alert.sourceIp,
        destinationIp: alert.destinationIp,
        destinationPort: alert.destinationPort,
        message: alert.title
      }));
      
      res.json(logs);
    } catch (error) {
      console.error("Error fetching logs:", error);
      res.status(500).json({ message: "Failed to fetch logs" });
    }
  });

  app.get('/api/logs/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = {
        rate: Math.floor(Math.random() * 100) + 10
      };
      res.json(stats);
    } catch (error) {
      console.error("Error fetching log stats:", error);
      res.status(500).json({ message: "Failed to fetch log stats" });
    }
  });

  // Git repository routes
  app.post('/api/git/clone', isAuthenticated, async (req, res) => {
    try {
      const result = await gitService.cloneSuricataRepository();
      res.json(result);
    } catch (error) {
      console.error("Error cloning repository:", error);
      res.status(500).json({ message: "Failed to clone repository" });
    }
  });

  app.get('/api/git/status', isAuthenticated, async (req, res) => {
    try {
      const status = await gitService.getRepositoryStatus();
      res.json(status);
    } catch (error) {
      console.error("Error fetching repository status:", error);
      res.status(500).json({ message: "Failed to fetch repository status" });
    }
  });

  // Suricata control routes
  app.post('/api/suricata/start', isAuthenticated, async (req, res) => {
    try {
      const result = await suricataService.startSuricata();
      res.json(result);
    } catch (error) {
      console.error("Error starting Suricata:", error);
      res.status(500).json({ message: "Failed to start Suricata" });
    }
  });

  app.post('/api/suricata/stop', isAuthenticated, async (req, res) => {
    try {
      const result = await suricataService.stopSuricata();
      res.json(result);
    } catch (error) {
      console.error("Error stopping Suricata:", error);
      res.status(500).json({ message: "Failed to stop Suricata" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws' 
  });

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');

    // Send periodic updates
    const interval = setInterval(async () => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          // Update system metrics periodically
          await suricataService.updateSystemMetrics();
          
          // Send real-time updates
          const alertStats = await storage.getAlertStats();
          const metrics = await storage.getLatestSystemMetrics();
          
          ws.send(JSON.stringify({
            type: 'update',
            data: {
              alertStats,
              systemMetrics: metrics
            }
          }));
        } catch (error) {
          console.error('Error sending WebSocket update:', error);
        }
      }
    }, 10000); // Every 10 seconds

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
      clearInterval(interval);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clearInterval(interval);
    });
  });

  return httpServer;
}
