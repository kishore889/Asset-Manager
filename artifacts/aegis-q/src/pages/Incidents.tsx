import React, { useState } from 'react';
import { useListIncidents, useUpdateIncident, useCreateIncident } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Search, Siren, FileText, CheckCircle2, ChevronRight, Share2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function Incidents() {
  const { data: incidents, isLoading } = useListIncidents();
  const updateIncident = useUpdateIncident();
  const [selectedIncident, setSelectedIncident] = useState<any>(null);

  const mockIncidents = [
    { id: 1001, title: 'Lateral Movement Attempt', severity: 'critical', status: 'open', username: 'db_admin', riskScore: 98, createdAt: new Date().toISOString(), syncedToSiem: true },
    { id: 1002, title: 'Mass Data Exfiltration', severity: 'high', status: 'investigating', username: 'dev_user', riskScore: 85, createdAt: new Date(Date.now() - 3600000).toISOString(), syncedToSiem: true },
    { id: 1003, title: 'Suspicious Command Execution', severity: 'medium', status: 'open', username: 'service_acc', riskScore: 65, createdAt: new Date(Date.now() - 7200000).toISOString(), syncedToSiem: false },
    { id: 1004, title: 'Impossible Travel', severity: 'low', status: 'resolved', username: 'marketing_mgr', riskScore: 35, createdAt: new Date(Date.now() - 86400000).toISOString(), syncedToSiem: true },
  ];

  const displayIncidents = incidents || mockIncidents;

  const getSeverityBadge = (sev: string) => {
    switch (sev.toLowerCase()) {
      case 'critical': return <Badge variant="critical">CRITICAL</Badge>;
      case 'high': return <Badge variant="high">HIGH</Badge>;
      case 'medium': return <Badge variant="medium">MEDIUM</Badge>;
      default: return <Badge variant="low">LOW</Badge>;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'text-destructive';
      case 'investigating': return 'text-chart-2';
      case 'resolved': return 'text-[#00ff88]';
      default: return 'text-muted-foreground';
    }
  };

  const handleResolve = (id: number) => {
    updateIncident.mutate({ id, data: { status: 'resolved' } });
    setSelectedIncident(null);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto h-full flex flex-col">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-mono uppercase flex items-center gap-2">
            <Siren className="w-6 h-6 text-destructive" />
            Incident Queue
          </h1>
          <p className="text-muted-foreground font-mono text-sm">Triage and respond to high-risk events</p>
        </div>
        <div className="flex gap-4">
          <div className="w-64 relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search ticket ID or title..." className="pl-8 font-mono" />
          </div>
          <Button variant="outline" className="font-mono">
            <FileText className="w-4 h-4 mr-2" /> Export Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
        <Card className="lg:col-span-3 flex flex-col min-h-0">
          <CardContent className="p-0 flex-1 overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-card z-10">
                <TableRow>
                  <TableHead className="font-mono w-[100px]">ID</TableHead>
                  <TableHead className="font-mono">Severity</TableHead>
                  <TableHead className="font-mono">Title</TableHead>
                  <TableHead className="font-mono">Target / User</TableHead>
                  <TableHead className="font-mono">Status</TableHead>
                  <TableHead className="font-mono">Created</TableHead>
                  <TableHead className="font-mono text-right">SIEM</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayIncidents.map((incident) => (
                  <TableRow 
                    key={incident.id} 
                    className="cursor-pointer hover:bg-muted/30"
                    onClick={() => setSelectedIncident(incident)}
                  >
                    <TableCell className="font-mono text-xs text-muted-foreground">INC-{incident.id}</TableCell>
                    <TableCell>{getSeverityBadge(incident.severity)}</TableCell>
                    <TableCell className="font-medium">{incident.title}</TableCell>
                    <TableCell className="font-mono text-xs">{incident.username}</TableCell>
                    <TableCell>
                      <span className={cn("text-xs font-mono uppercase tracking-wider font-bold", getStatusColor(incident.status))}>
                        {incident.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {format(new Date(incident.createdAt), 'MMM dd, HH:mm')}
                    </TableCell>
                    <TableCell className="text-right">
                      {incident.syncedToSiem ? (
                        <CheckCircle2 className="w-4 h-4 text-[#00ff88] inline-block" />
                      ) : (
                        <div className="w-2 h-2 rounded-full bg-muted-foreground inline-block" />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Side Panel for Detail */}
        <Card className="flex flex-col bg-muted/10 border-sidebar-border">
          {selectedIncident ? (
            <>
              <CardHeader className="border-b bg-card">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono text-muted-foreground">INC-{selectedIncident.id}</span>
                  {getSeverityBadge(selectedIncident.severity)}
                </div>
                <CardTitle className="text-lg leading-tight">{selectedIncident.title}</CardTitle>
                <div className="text-sm font-mono text-primary mt-2">Target: {selectedIncident.username}</div>
              </CardHeader>
              <CardContent className="p-4 flex-1 overflow-auto space-y-6">
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-card border rounded">
                    <div className="text-xs text-muted-foreground font-mono mb-1">Status</div>
                    <div className={cn("font-mono font-bold uppercase", getStatusColor(selectedIncident.status))}>{selectedIncident.status}</div>
                  </div>
                  <div className="p-3 bg-card border rounded">
                    <div className="text-xs text-muted-foreground font-mono mb-1">Risk Score</div>
                    <div className={cn("font-mono font-bold text-xl", selectedIncident.riskScore > 80 ? "text-destructive" : "text-chart-1")}>{selectedIncident.riskScore}</div>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-mono uppercase text-muted-foreground mb-2">Analysis Summary</h4>
                  <p className="text-sm leading-relaxed text-foreground/80">
                    Behavior analytics engine detected anomalous activity sequences matching MITRE ATT&CK patterns for lateral movement. The actor utilized compromised credentials to pivot across non-standard subnets.
                  </p>
                </div>

                <div>
                  <h4 className="text-sm font-mono uppercase text-muted-foreground mb-2 flex justify-between items-center">
                    <span>SIEM Sync</span>
                    {selectedIncident.syncedToSiem ? <Badge variant="outline" className="border-[#00ff88]/50 text-[#00ff88]">SYNCED</Badge> : <Badge variant="outline">PENDING</Badge>}
                  </h4>
                  {selectedIncident.syncedToSiem && (
                    <div className="text-xs font-mono p-2 bg-card border rounded text-muted-foreground">
                      Splunk Event ID: <span className="text-foreground">SPLK-99281-A</span><br/>
                      ServiceNow Ticket: <span className="text-foreground">INC0991823</span>
                    </div>
                  )}
                </div>

                <div className="space-y-3 pt-4 border-t">
                  {selectedIncident.status !== 'resolved' && (
                    <>
                      <Button className="w-full bg-[#00ff88] text-black hover:bg-[#00ff88]/80 font-mono font-bold" onClick={() => handleResolve(selectedIncident.id)}>
                        MARK RESOLVED
                      </Button>
                      <Button variant="outline" className="w-full font-mono border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive">
                        ESCALATE TO TIER 2
                      </Button>
                      <Button variant="ghost" className="w-full font-mono">
                        <Share2 className="w-4 h-4 mr-2" /> Share Intel
                      </Button>
                    </>
                  )}
                </div>

              </CardContent>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-6 text-center space-y-4">
              <Siren className="w-12 h-12 opacity-20" />
              <p className="font-mono text-sm">Select an incident from the queue to view details, analysis, and response actions.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
