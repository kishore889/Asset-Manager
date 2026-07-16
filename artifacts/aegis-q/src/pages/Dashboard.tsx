import React, { useEffect, useState } from 'react';
import { 
  useGetDashboardSummary, 
  useGetThreatFeed,
  useGetTopRiskUsers,
  useGetRiskTrend
} from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Gauge } from '@/components/ui/gauge';
import { AlertCircle, ShieldAlert, Activity, Users } from 'lucide-react';
import { AreaChart, Area, XChart, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { useQueryClient } from '@tanstack/react-query';
import { getGetThreatFeedQueryKey } from '@workspace/api-client-react';

function StatCard({ title, value, icon: Icon, description, critical = false }: any) {
  return (
    <Card className={cn(critical ? "border-destructive/50 bg-destructive/10" : "bg-card")}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground uppercase font-mono">
          {title}
        </CardTitle>
        <Icon className={cn("h-4 w-4", critical ? "text-destructive" : "text-muted-foreground")} />
      </CardHeader>
      <CardContent>
        <div className={cn("text-2xl font-bold font-mono", critical ? "text-destructive" : "text-foreground")}>{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// Simple fallback data if API is not fully implemented
const mockTrendData = Array.from({ length: 24 }).map((_, i) => ({
  timestamp: new Date(Date.now() - (23 - i) * 3600000).toISOString(),
  averageRisk: Math.floor(Math.random() * 40) + 20,
  incidentCount: Math.floor(Math.random() * 5),
  sessionCount: Math.floor(Math.random() * 100) + 50,
}));

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: summary } = useGetDashboardSummary();
  const { data: threatFeed } = useGetThreatFeed();
  const { data: topUsers } = useGetTopRiskUsers();
  const { data: riskTrend } = useGetRiskTrend();

  // Auto-refresh threat feed
  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getGetThreatFeedQueryKey() });
    }, 10000);
    return () => clearInterval(interval);
  }, [queryClient]);

  const trendData = riskTrend || mockTrendData;

  const getSeverityBadge = (sev: string) => {
    switch (sev.toLowerCase()) {
      case 'critical': return <Badge variant="critical">CRITICAL</Badge>;
      case 'high': return <Badge variant="high">HIGH</Badge>;
      case 'medium': return <Badge variant="medium">MEDIUM</Badge>;
      default: return <Badge variant="low">LOW</Badge>;
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground font-mono uppercase">SOC Command Center</h1>
          <p className="text-muted-foreground font-mono text-sm">Real-time threat monitoring and incident response</p>
        </div>
        <div className="flex items-center gap-2 bg-card border px-4 py-2 rounded-md">
          <div className="w-2 h-2 rounded-full bg-[#00ff88] animate-pulse" />
          <span className="text-xs font-mono font-medium text-[#00ff88]">SYSTEM OPERATIONAL</span>
        </div>
      </div>

      {/* Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Active Sessions" 
          value={summary?.activeSessions ?? 142} 
          icon={Activity} 
          description={`${summary?.highRiskSessions ?? 12} high risk`}
        />
        <StatCard 
          title="Open Incidents" 
          value={summary?.openIncidents ?? 24} 
          icon={AlertCircle} 
          description={`${summary?.criticalIncidents ?? 3} require immediate action`}
          critical={(summary?.criticalIncidents ?? 3) > 0}
        />
        <StatCard 
          title="Threats Today" 
          value={summary?.threatsToday ?? 89} 
          icon={ShieldAlert} 
          description={`${summary?.anomaliesDetected ?? 45} anomalies`}
        />
        <StatCard 
          title="Monitored Users" 
          value={summary?.totalUsersMonitored ?? 1250} 
          icon={Users} 
          description="Across 12 departments"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Chart Area */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Risk Trend (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis 
                    dataKey="timestamp" 
                    tickFormatter={(val) => new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickMargin={10}
                  />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                    labelFormatter={(label) => new Date(label).toLocaleString()}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="averageRisk" 
                    stroke="hsl(var(--primary))" 
                    fillOpacity={1} 
                    fill="url(#colorRisk)" 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="incidentCount" 
                    stroke="hsl(var(--chart-1))" 
                    strokeWidth={2}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Live Threat Feed */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-mono uppercase tracking-wider flex items-center justify-between">
              <span>Live Threat Feed</span>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"></span>
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto max-h-[300px] pr-2 space-y-4">
            {(threatFeed || Array.from({length: 5})).map((entry: any, i) => (
              <div key={entry?.id || i} className="flex gap-3 items-start border-b border-border pb-3 last:border-0">
                <div className="mt-1">
                  {getSeverityBadge(entry?.severity || (i === 0 ? 'critical' : i === 1 ? 'high' : 'medium'))}
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-foreground leading-tight">
                    {entry?.description || (i === 0 ? "Impossible travel detected for user admin" : "Multiple failed auth attempts")}
                  </p>
                  <div className="flex gap-2 text-xs font-mono text-muted-foreground">
                    <span>{new Date(entry?.timestamp || Date.now() - i*60000).toLocaleTimeString()}</span>
                    <span>•</span>
                    <span className="text-primary truncate max-w-[120px]">{entry?.username || 'system'}</span>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Top Risk Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(topUsers || Array.from({length: 4})).map((user: any, i) => (
                <div key={user?.userId || i} className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-transparent hover:border-border transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary font-bold font-mono">
                      {(user?.username || `usr${i}`).substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{user?.username || `service_account_${i}`}</p>
                      <p className="text-xs text-muted-foreground">{user?.department || 'IT Ops'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Risk Score</p>
                      <p className={cn(
                        "font-mono font-bold text-sm",
                        (user?.riskScore || 85-i*10) >= 80 ? "text-destructive" :
                        (user?.riskScore || 85-i*10) >= 60 ? "text-chart-1" : "text-primary"
                      )}>
                        {user?.riskScore || 85-i*10}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Integration Status placeholders */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground">SIEM & Tools Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {['Splunk', 'CrowdStrike', 'ServiceNow', 'Active Directory'].map((tool, i) => (
                <div key={tool} className="flex items-center justify-between p-3 border rounded-lg bg-card">
                  <span className="font-medium text-sm">{tool}</span>
                  <Badge variant={i === 1 ? "medium" : "outline"} className={i !== 1 ? "border-[#00ff88]/50 text-[#00ff88]" : ""}>
                    {i === 1 ? "SYNC DELAYED" : "CONNECTED"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}

// Utility to ensure `cn` is available
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
