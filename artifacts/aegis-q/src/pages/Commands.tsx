import React, { useState } from 'react';
import { useListCommands, useApproveCommand } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { TerminalSquare, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function Commands() {
  const { data: commands } = useListCommands();
  const approveMutation = useApproveCommand();
  const [filter, setFilter] = useState<'all' | 'requires_approval'>('requires_approval');

  const mockCommands = [
    { id: 1, username: 'db_admin', command: 'DROP TABLE users CASCADE', commandType: 'sql', riskScore: 99, decision: 'requires_approval', blockReason: 'Destructive SQL operation on core table', timestamp: new Date().toISOString() },
    { id: 2, username: 'sys_eng', command: 'rm -rf /var/log/audit', commandType: 'shell', riskScore: 100, decision: 'blocked', blockReason: 'Tampering with audit logs', timestamp: new Date(Date.now() - 3600000).toISOString() },
    { id: 3, username: 'dev_user', command: 'SELECT * FROM credentials', commandType: 'sql', riskScore: 85, decision: 'blocked', blockReason: 'Unauthorized access to credentials', timestamp: new Date(Date.now() - 7200000).toISOString() },
    { id: 4, username: 'db_admin', command: 'TRUNCATE TABLE session_history', commandType: 'sql', riskScore: 75, decision: 'requires_approval', blockReason: 'Mass deletion pattern', timestamp: new Date(Date.now() - 86400000).toISOString() },
  ];

  const displayCommands = commands || mockCommands;
  const filteredCommands = displayCommands.filter((c: any) => filter === 'all' || c.decision === filter);

  const getDecisionBadge = (decision: string) => {
    switch (decision) {
      case 'requires_approval': return <Badge variant="medium" className="animate-pulse">NEEDS APPROVAL</Badge>;
      case 'blocked': return <Badge variant="critical">BLOCKED</Badge>;
      case 'allowed': return <Badge variant="outline" className="text-[#00ff88] border-[#00ff88]/50">ALLOWED</Badge>;
      case 'approved': return <Badge variant="outline" className="text-primary border-primary/50">APPROVED OVERRIDE</Badge>;
      default: return <Badge variant="outline">{decision}</Badge>;
    }
  };

  const handleApprove = (id: number) => {
    approveMutation.mutate({ id });
  };

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto h-full flex flex-col">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-mono uppercase flex items-center gap-2">
            <TerminalSquare className="w-6 h-6 text-primary" />
            Command Interceptor
          </h1>
          <p className="text-muted-foreground font-mono text-sm">Deep Packet Inspection for Privileged Commands</p>
        </div>
        <div className="flex bg-muted/50 p-1 rounded-md border">
          <button 
            className={cn("px-4 py-1.5 text-xs font-mono rounded", filter === 'requires_approval' ? "bg-card shadow text-foreground" : "text-muted-foreground")}
            onClick={() => setFilter('requires_approval')}
          >
            PENDING APPROVAL
          </button>
          <button 
            className={cn("px-4 py-1.5 text-xs font-mono rounded", filter === 'all' ? "bg-card shadow text-foreground" : "text-muted-foreground")}
            onClick={() => setFilter('all')}
          >
            ALL INTERCEPTIONS
          </button>
        </div>
      </div>

      <Card className="flex-1 min-h-0 flex flex-col border-destructive/20 shadow-[0_0_30px_rgba(255,45,85,0.05)]">
        <CardContent className="p-0 flex-1 overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-card z-10">
              <TableRow>
                <TableHead className="font-mono">Time</TableHead>
                <TableHead className="font-mono">User</TableHead>
                <TableHead className="font-mono">Type</TableHead>
                <TableHead className="font-mono w-1/3">Command Payload</TableHead>
                <TableHead className="font-mono">Risk/Reason</TableHead>
                <TableHead className="font-mono">Status</TableHead>
                <TableHead className="font-mono text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCommands.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground font-mono">
                    No intercepted commands matching filter.
                  </TableCell>
                </TableRow>
              ) : (
                filteredCommands.map((cmd: any) => (
                  <TableRow key={cmd.id} className={cn(cmd.decision === 'requires_approval' && "bg-chart-2/5")}>
                    <TableCell className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                      {format(new Date(cmd.timestamp), 'HH:mm:ss')}
                    </TableCell>
                    <TableCell className="font-medium text-xs font-mono">{cmd.username}</TableCell>
                    <TableCell className="text-xs font-mono uppercase text-muted-foreground">{cmd.commandType}</TableCell>
                    <TableCell>
                      <code className="px-2 py-1 bg-background border rounded text-destructive text-xs break-all shadow-inner">
                        {cmd.command}
                      </code>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className={cn("font-bold font-mono text-sm", cmd.riskScore >= 90 ? "text-destructive" : "text-chart-1")}>{cmd.riskScore}</span>
                        <span className="text-[10px] text-muted-foreground max-w-[150px] truncate" title={cmd.blockReason}>{cmd.blockReason}</span>
                      </div>
                    </TableCell>
                    <TableCell>{getDecisionBadge(cmd.decision)}</TableCell>
                    <TableCell className="text-right">
                      {cmd.decision === 'requires_approval' && (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" className="h-7 text-[#00ff88] border-[#00ff88]/50 hover:bg-[#00ff88]/10" onClick={() => handleApprove(cmd.id)}>
                            <CheckCircle className="w-3 h-3 mr-1" /> ALLOW
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
