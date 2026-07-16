import React from 'react';
import { useListBreakGlassRequests, useApproveBreakGlass, useDenyBreakGlass } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { KeyRound, ShieldAlert, Clock, Check, X } from 'lucide-react';
import { format } from 'date-fns';

export default function BreakGlass() {
  const { data: requests } = useListBreakGlassRequests();
  const approveMutation = useApproveBreakGlass();
  const denyMutation = useDenyBreakGlass();

  const mockRequests = [
    { id: 501, requesterName: 'Sarah Connor', sessionId: 890, justification: 'Emergency DB patch required for P0 incident INC-1022. Standard access revoked.', status: 'pending', createdAt: new Date().toISOString() },
    { id: 500, requesterName: 'John Smith', sessionId: 885, justification: 'Routine maintenance window extension.', status: 'denied', approverName: 'Admin', createdAt: new Date(Date.now() - 86400000).toISOString() },
    { id: 499, requesterName: 'Jane Doe', sessionId: 880, justification: 'Cert rotation on root CA cluster.', status: 'approved', approverName: 'Admin', createdAt: new Date(Date.now() - 172800000).toISOString(), approvedAt: new Date(Date.now() - 172000000).toISOString() },
  ];

  const displayRequests = requests || mockRequests;
  const pendingRequests = displayRequests.filter((r: any) => r.status === 'pending');
  const historyRequests = displayRequests.filter((r: any) => r.status !== 'pending');

  const handleApprove = (id: number) => approveMutation.mutate({ id });
  const handleDeny = (id: number) => denyMutation.mutate({ id });

  return (
    <div className="p-6 space-y-6 max-w-[1200px] mx-auto h-full flex flex-col">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-mono uppercase flex items-center gap-2 text-[#ffcc00]">
            <KeyRound className="w-6 h-6" />
            Break Glass Console
          </h1>
          <p className="text-muted-foreground font-mono text-sm">Emergency override approvals and history</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Pending Requests */}
          <Card className="border-[#ffcc00]/50 bg-[#ffcc00]/5">
            <CardHeader className="border-b border-[#ffcc00]/20 pb-4">
              <CardTitle className="text-sm font-mono uppercase tracking-wider text-[#ffcc00] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" /> Action Required ({pendingRequests.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {pendingRequests.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground font-mono text-sm">
                  No pending break-glass requests.
                </div>
              ) : (
                <div className="divide-y divide-[#ffcc00]/20">
                  {pendingRequests.map((req: any) => (
                    <div key={req.id} className="p-6 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-mono text-sm text-muted-foreground mb-1">REQ-{req.id} • {format(new Date(req.createdAt), 'HH:mm:ss')}</div>
                          <div className="font-bold text-lg">{req.requesterName}</div>
                          <div className="text-xs font-mono text-primary mt-1">Session ID: {req.sessionId}</div>
                        </div>
                        <Badge variant="medium" className="animate-pulse">PENDING APPROVAL</Badge>
                      </div>
                      
                      <div className="bg-background/50 p-4 rounded border border-[#ffcc00]/20">
                        <div className="text-xs font-mono text-muted-foreground uppercase mb-2">Justification</div>
                        <p className="text-sm leading-relaxed text-foreground/90 font-mono">
                          "{req.justification}"
                        </p>
                      </div>

                      <div className="flex gap-4 pt-2">
                        <Button className="flex-1 bg-[#ffcc00] text-black hover:bg-[#ffcc00]/80 font-mono font-bold" onClick={() => handleApprove(req.id)}>
                          <Check className="w-4 h-4 mr-2" /> APPROVE OVERRIDE
                        </Button>
                        <Button variant="outline" className="flex-1 border-destructive text-destructive hover:bg-destructive/10 font-mono font-bold" onClick={() => handleDeny(req.id)}>
                          <X className="w-4 h-4 mr-2" /> DENY
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* History */}
          <Card className="flex-1 min-h-0 flex flex-col">
            <CardHeader className="pb-2 shrink-0">
              <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Clock className="w-4 h-4" /> Request History
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto space-y-4">
              {historyRequests.map((req: any) => (
                <div key={req.id} className="p-4 rounded-lg border bg-muted/10 flex justify-between items-center">
                  <div>
                    <div className="font-mono text-sm font-bold">{req.requesterName}</div>
                    <div className="text-xs text-muted-foreground font-mono mt-1 max-w-md truncate">{req.justification}</div>
                    <div className="text-[10px] text-muted-foreground mt-2">
                      {format(new Date(req.createdAt), 'MMM dd, yyyy HH:mm')}
                    </div>
                  </div>
                  <div className="text-right">
                    {req.status === 'approved' ? (
                       <Badge variant="outline" className="border-[#00ff88]/50 text-[#00ff88]">APPROVED</Badge>
                    ) : (
                       <Badge variant="outline" className="border-destructive/50 text-destructive">DENIED</Badge>
                    )}
                    <div className="text-[10px] font-mono text-muted-foreground mt-2">by {req.approverName}</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Workflow Diagram */}
        <div className="hidden lg:block">
          <Card className="h-full bg-sidebar">
            <CardHeader>
              <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Workflow Protocol</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center space-y-4 py-12">
               <div className="w-full max-w-[200px] p-3 border rounded text-center font-mono text-xs bg-muted/20">
                 Analyst Requests Access
               </div>
               <div className="h-8 w-px bg-border"></div>
               <div className="w-full max-w-[200px] p-3 border border-[#ffcc00]/50 rounded text-center font-mono text-xs bg-[#ffcc00]/10 text-[#ffcc00]">
                 SOC Manager Approval
               </div>
               <div className="flex w-full max-w-[200px] justify-between">
                 <div className="w-px h-8 bg-border ml-[20%]"></div>
                 <div className="w-px h-8 bg-border mr-[20%]"></div>
               </div>
               <div className="flex w-full max-w-[250px] justify-between gap-4">
                 <div className="flex-1 p-3 border border-[#00ff88]/50 rounded text-center font-mono text-[10px] bg-[#00ff88]/10 text-[#00ff88]">
                   Temporary Keys Issued (Max 1hr)
                 </div>
                 <div className="flex-1 p-3 border border-destructive/50 rounded text-center font-mono text-[10px] bg-destructive/10 text-destructive">
                   Request Logged & Discarded
                 </div>
               </div>
               <div className="h-8 w-px bg-border self-start ml-[calc(50%-55px)]"></div>
               <div className="w-full max-w-[200px] self-start ml-[calc(50%-100px)] p-3 border rounded text-center font-mono text-xs bg-muted/20 flex items-center justify-center gap-2">
                 <ShieldAlert className="w-3 h-3 text-destructive" /> Mandatory Audit
               </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
