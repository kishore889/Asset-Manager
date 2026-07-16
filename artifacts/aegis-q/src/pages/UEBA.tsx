import React, { useState } from 'react';
import { useListAnomalies, useListBehaviorEvents } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Activity, AlertTriangle, ShieldCheck, BrainCircuit } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export default function UEBA() {
  const { data: anomalies } = useListAnomalies();
  const { data: events } = useListBehaviorEvents();

  const mockAnomalies = [
    { id: 1, anomalyType: 'impossible_travel', severity: 'critical', description: 'Login from Tokyo 2hrs after login from NY', detectedAt: new Date().toISOString(), isolationScore: 98, isResolved: false, userId: 12 },
    { id: 2, anomalyType: 'mass_data_export', severity: 'high', description: 'Exported 2.4M rows from sensitive table', detectedAt: new Date(Date.now() - 3600000).toISOString(), isolationScore: 85, isResolved: false, userId: 45 },
    { id: 3, anomalyType: 'unusual_time', severity: 'medium', description: 'Access outside normal 9-5 hours (03:14 AM)', detectedAt: new Date(Date.now() - 7200000).toISOString(), isolationScore: 65, isResolved: true, userId: 12 },
    { id: 4, anomalyType: 'privilege_abuse', severity: 'high', description: 'Granted admin to unauthorized account', detectedAt: new Date(Date.now() - 86400000).toISOString(), isolationScore: 90, isResolved: false, userId: 8 },
  ];

  const mockEvents = [
    { id: 101, eventType: 'sql_query', detail: 'SELECT * FROM credit_cards', riskContribution: 45, timestamp: new Date().toISOString() },
    { id: 102, eventType: 'login', detail: 'Successful auth via MFA', riskContribution: 0, timestamp: new Date(Date.now() - 1000).toISOString() },
    { id: 103, eventType: 'data_transfer', detail: 'SCP to unknown external IP', riskContribution: 80, timestamp: new Date(Date.now() - 5000).toISOString() },
    { id: 104, eventType: 'command_exec', detail: 'rm -rf /var/logs', riskContribution: 95, timestamp: new Date(Date.now() - 10000).toISOString() },
  ];

  const displayAnomalies = anomalies || mockAnomalies;
  const displayEvents = events || mockEvents;

  const chartData = [
    { name: 'Mon', risk: 20 },
    { name: 'Tue', risk: 25 },
    { name: 'Wed', risk: 80 },
    { name: 'Thu', risk: 30 },
    { name: 'Fri', risk: 45 },
    { name: 'Sat', risk: 15 },
    { name: 'Sun', risk: 10 },
  ];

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
          <h1 className="text-2xl font-bold tracking-tight font-mono uppercase flex items-center gap-2">
            <BrainCircuit className="w-6 h-6 text-primary" />
            UEBA Engine
          </h1>
          <p className="text-muted-foreground font-mono text-sm">User & Entity Behavior Analytics powered by ML</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ML Insights */}
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Aggregated Risk Contributions</CardTitle>
          </CardHeader>
          <CardContent>
             <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }} />
                  <Bar dataKey="risk" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.risk > 70 ? 'hsl(var(--destructive))' : entry.risk > 40 ? 'hsl(var(--chart-1))' : 'hsl(var(--primary))'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* AI Explainer */}
        <Card className="bg-primary/5 border-primary/20 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 text-primary/10">
            <BrainCircuit className="w-48 h-48" />
          </div>
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-primary">AI Inference Engine</CardTitle>
          </CardHeader>
          <CardContent className="relative z-10 space-y-4">
             <div className="p-3 rounded bg-card/80 border text-sm font-mono backdrop-blur-sm">
               <div className="text-xs text-muted-foreground mb-1">Current Baseline Status</div>
               <div className="flex items-center justify-between">
                 <span className="text-[#00ff88]">Steady State</span>
                 <ShieldCheck className="w-4 h-4 text-[#00ff88]" />
               </div>
             </div>
             
             <div className="space-y-2 pt-2">
               <div className="text-xs font-mono text-muted-foreground uppercase">Top Predictive Features</div>
               
               <div className="space-y-3">
                 <div>
                   <div className="flex justify-between text-xs mb-1 font-mono"><span>Geolocation Variance</span> <span>78%</span></div>
                   <div className="h-1.5 w-full bg-muted overflow-hidden rounded-full"><div className="h-full bg-primary w-[78%]"></div></div>
                 </div>
                 <div>
                   <div className="flex justify-between text-xs mb-1 font-mono"><span>Time of Access</span> <span>64%</span></div>
                   <div className="h-1.5 w-full bg-muted overflow-hidden rounded-full"><div className="h-full bg-primary w-[64%]"></div></div>
                 </div>
                 <div>
                   <div className="flex justify-between text-xs mb-1 font-mono"><span>Command Rarity</span> <span>92%</span></div>
                   <div className="h-1.5 w-full bg-muted overflow-hidden rounded-full"><div className="h-full bg-destructive w-[92%] animate-pulse"></div></div>
                 </div>
               </div>
             </div>
          </CardContent>
        </Card>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Anomalies Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Detected Anomalies</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono">Severity</TableHead>
                  <TableHead className="font-mono">Type</TableHead>
                  <TableHead className="font-mono">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayAnomalies.map((anomaly) => (
                  <TableRow key={anomaly.id} className={cn(!anomaly.isResolved && anomaly.severity === 'critical' && "bg-destructive/5")}>
                    <TableCell>{getSeverityBadge(anomaly.severity)}</TableCell>
                    <TableCell>
                      <div className="font-mono text-sm">{anomaly.anomalyType}</div>
                      <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{anomaly.description}</div>
                    </TableCell>
                    <TableCell className="text-xs font-mono whitespace-nowrap">
                      {format(new Date(anomaly.detectedAt), 'HH:mm:ss')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Raw Event Stream */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Behavior Event Stream</span>
              <Activity className="w-4 h-4 text-primary" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono">Event</TableHead>
                  <TableHead className="font-mono">Details</TableHead>
                  <TableHead className="font-mono text-right">Risk Δ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayEvents.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell className="font-mono text-xs text-primary">{ev.eventType}</TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground max-w-[200px] truncate">
                      {ev.detail}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-mono font-bold px-2 py-0.5 rounded",
                        ev.riskContribution > 70 ? "bg-destructive/20 text-destructive" :
                        ev.riskContribution > 30 ? "bg-chart-1/20 text-chart-1" : "bg-muted text-muted-foreground"
                      )}>
                        +{ev.riskContribution}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
