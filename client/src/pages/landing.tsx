import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Eye, Activity, Network } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-secondary/10"></div>
        <div className="relative max-w-7xl mx-auto px-6 py-24">
          <div className="text-center">
            <div className="flex justify-center mb-8">
              <div className="w-20 h-20 bg-primary rounded-2xl flex items-center justify-center">
                <Shield className="w-10 h-10 text-primary-foreground" />
              </div>
            </div>
            <h1 className="text-5xl font-bold text-foreground mb-6">
              Suricata Security Hub
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
              Advanced network security monitoring platform with integrated Suricata IDS and honeypot capabilities 
              for comprehensive real-time threat detection and analysis.
            </p>
            <Button 
              size="lg" 
              className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-4 text-lg"
              onClick={() => window.location.href = "/api/login"}
              data-testid="button-login"
            >
              Access Security Dashboard
            </Button>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-6 py-24">
        <h2 className="text-3xl font-bold text-center text-foreground mb-16">
          Comprehensive Security Monitoring
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <Card className="border-border bg-card">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Eye className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-foreground">Real-time Monitoring</CardTitle>
              <CardDescription className="text-muted-foreground">
                Continuous network surveillance with instant alert notifications and real-time data visualization.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center mb-4">
                <Activity className="w-6 h-6 text-warning" />
              </div>
              <CardTitle className="text-foreground">Honeypot Integration</CardTitle>
              <CardDescription className="text-muted-foreground">
                Advanced honeypot systems to detect and analyze attacker behavior and techniques.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center mb-4">
                <Network className="w-6 h-6 text-success" />
              </div>
              <CardTitle className="text-foreground">Traffic Analysis</CardTitle>
              <CardDescription className="text-muted-foreground">
                Deep packet inspection and network flow analysis with intelligent threat classification.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-destructive" />
              </div>
              <CardTitle className="text-foreground">Threat Detection</CardTitle>
              <CardDescription className="text-muted-foreground">
                Advanced pattern matching and signature-based detection using Suricata IDS engine.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <div className="w-12 h-12 bg-accent/50 rounded-lg flex items-center justify-center mb-4">
                <Activity className="w-6 h-6 text-accent-foreground" />
              </div>
              <CardTitle className="text-foreground">Rule Management</CardTitle>
              <CardDescription className="text-muted-foreground">
                Dynamic rule creation, modification, and deployment with automatic updates from threat feeds.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Network className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-foreground">Incident Response</CardTitle>
              <CardDescription className="text-muted-foreground">
                Automated response capabilities with detailed forensics and comprehensive reporting tools.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    </div>
  );
}
