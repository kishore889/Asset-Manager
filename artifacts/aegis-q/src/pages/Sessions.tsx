import React, { useState } from 'react';
import { useListSessions, useTerminateSession } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Gauge } from '@/components/ui/gauge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Search, ShieldAlert, MonitorPlay, PowerOff, Info } from 'lucide-react';
import { format } from 'date-fns';

export default function Sessions() {
  const { data: sessions, isLoading } = useListSessions();
  const terminateSession = useTerminateSession();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSession, setSelectedSession] = useState<any>(null);

  // Mock sessions if api is not connected
  const mockSessions = [
    { id: 101, username: 'admin', targetSystem: 'prod-db-cluster', status: 'active', riskScore: 25, ipAddress: '192.168.1.45', isRecording: true, startedAt: new Date().toISOString() },
    { id: 102, username: 'jdoe_adm', targetSystem: 'k8s-control-plane', status: 'active', riskScore: 88, ipAddress: '10.0.0.12', isRecording: true, startedAt: new Date(Date.now() - 3600000).toISOString() },
    { id: 103, username: 'service_acc', targetSystem: 'jenkins-ci', status: 'terminated', riskScore: 12, ipAddress: '172.16.0.5', isRecording: false, startedAt: new Date(Date.now() - 7200000).toISOString() },
    { id: 104, username: 'bwayne_db', targetSystem: 'financial-ledger', status: 'blocked', riskScore: 95, ipAddress: '203.0.113.44', isRecording: false, startedAt: new Date(Date.now() - 86400000).toISOString() },
    { id: 105, username: 'emergency_sys', targetSystem: 'root-ca-server', status: 'break_glass', riskScore: 60, ipAddress: '192.168.100.2', isRecording: true, startedAt: new Date(Date.now() - 1800000).toISOString() },
  ];

  const displaySessions = (sessions || mockSessions).filter(s => 
    s.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.targetSystem.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.ipAddress.includes(searchTerm)
  );

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'active': return <Badge variant="outline" className="border-[#00ff88]/50 text-[#00ff88] bg-[#00ff88]/10">ACTIVE</Badge>;
      case 'terminated': return <Badge variant="outline" className="text-muted-foreground">TERMINATED</Badge>;
      case 'blocked': return <Badge variant="critical">BLOCKED</Badge>;
      case 'break_glass': return <Badge variant="high">BREAK GLASS</Badge>;
      case 'step_up': return <Badge variant="medium">STEP UP</Badge>;
      default: return <Badge variant="outline">{status.toUpperCase()}</Badge>;
    }
  };

  const getRiskColor = (score: number) => {
    if (score >= 90) return 'text-destructive';
    if (score >= 70) return 'text-chart-1';
    if (score >= 30) return 'text-chart-2';
    return 'text-chart-3';
  };

  const handleTerminate = (id: number) => {
    terminateSession.mutate({ id });
    setSelectedSession(null);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto h-full flex flex-col">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-mono uppercase">Privileged Sessions</h1>
          <p className="text-muted-foreground font-mono text-sm">Monitor and control active zero-trust access</p>
        </div>
        <div className="w-72 relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search sessions..." 
            className="pl-8 font-mono"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <Card className="flex-1 min-h-0 flex flex-col">
        <CardContent className="p-0 flex-1 overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-card z-10 shadow-sm">
              <TableRow>
                <TableHead className="font-mono">User</TableHead>
                <TableHead className="font-mono">Target System</TableHead>
                <TableHead className="font-mono">IP Address</TableHead>
                <TableHead className="font-mono">Started</TableHead>
                <TableHead className="font-mono">Status</TableHead>
                <TableHead className="font-mono text-center">Risk</TableHead>
                <TableHead className="font-mono text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displaySessions.map((session) => (
                <TableRow key={session.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelectedSession(session)}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {session.username}
                      {session.isRecording && <MonitorPlay className="w-3 h-3 text-destructive animate-pulse" title="Session Recorded" />}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{session.targetSystem}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{session.ipAddress}</TableCell>
                  <TableCell className="text-xs">{format(new Date(session.startedAt), 'MMM dd, HH:mm:ss')}</TableCell>
                  <TableCell>{getStatusBadge(session.status)}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center">
                      <Gauge value={session.riskScore} size={40} strokeWidth={4} colorClass={getRiskColor(session.riskScore)} />
                    </div>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setSelectedSession(session); }}>
                      <Info className="w-4 h-4 text-muted-foreground" />
                    </Button>
                    {session.status === 'active' && (
                      <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/20 hover:text-destructive" onClick={(e) => { e.stopPropagation(); handleTerminate(session.id); }}>
                        <PowerOff className="w-4 h-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {displaySessions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground font-mono">
                    No sessions found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Session Detail Dialog */}
      <Dialog open={!!selectedSession} onOpenChange={(o) => !o && setSelectedSession(null)}>
        <DialogContent className="max-w-3xl bg-card border-border">
          {selectedSession && (
            <>
              <DialogHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <DialogTitle className="text-xl font-mono flex items-center gap-2">
                      Session: {selectedSession.id}
                      {selectedSession.isRecording && <span className="flex items-center gap-1 text-xs text-destructive bg-destructive/10 px-2 py-1 rounded"><span className="w-2 h-2 rounded-full bg-destructive animate-pulse" /> REC</span>}
                    </DialogTitle>
                    <DialogDescription className="font-mono mt-1 text-primary">
                      {selectedSession.username} @ {selectedSession.targetSystem}
                    </DialogDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-mono text-muted-foreground mb-1">Current Risk Score</div>
                    <div className={cn("text-3xl font-bold font-mono", getRiskColor(selectedSession.riskScore))}>{selectedSession.riskScore}</div>
                  </div>
                </div>
              </DialogHeader>

              <div className="grid grid-cols-2 gap-4 py-4">
                <div className="space-y-4">
                  <div>
                    <div className="text-xs text-muted-foreground font-mono uppercase">Network</div>
                    <div className="font-mono text-sm">{selectedSession.ipAddress}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground font-mono uppercase">Duration</div>
                    <div className="font-mono text-sm">
                      {format(new Date(selectedSession.startedAt), 'HH:mm:ss')} - {selectedSession.endedAt ? format(new Date(selectedSession.endedAt), 'HH:mm:ss') : 'Active'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground font-mono uppercase">Status</div>
                    <div className="mt-1">{getStatusBadge(selectedSession.status)}</div>
                  </div>
                </div>

                <div className="bg-muted/20 border rounded-md p-4">
                  <div className="text-xs text-muted-foreground font-mono uppercase mb-2 flex items-center gap-2">
                    <ShieldAlert className="w-3 h-3" /> Risk Factors
                  </div>
                  {selectedSession.riskScore > 50 ? (
                    <ul className="space-y-2">
                      <li className="text-xs flex justify-between"><span className="text-chart-1">Unusual Time of Access</span> <span className="font-mono">+25</span></li>
                      <li className="text-xs flex justify-between"><span className="text-chart-2">New IP Address</span> <span className="font-mono">+15</span></li>
                      <li className="text-xs flex justify-between"><span className="text-destructive">High Privilege Target</span> <span className="font-mono">+30</span></li>
                    </ul>
                  ) : (
                    <div className="text-xs text-[#00ff88] font-mono">Behavior within normal baseline parameters.</div>
                  )}
                </div>
              </div>

              {selectedSession.status === 'active' && (
                <DialogFooter>
                  <Button variant="destructive" className="font-mono font-bold w-full" onClick={() => handleTerminate(selectedSession.id)}>
                    TERMINATE SESSION IMMEDIATELY
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Ensure cn is available here too if needed, or import from utils
import { cn } from '@/lib/utils';
