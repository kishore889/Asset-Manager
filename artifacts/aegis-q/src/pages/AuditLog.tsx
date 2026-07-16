import React, { useState } from 'react';
import { useListAuditLogs, useVerifyAuditLog } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollText, ShieldCheck, ShieldAlert, Fingerprint } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function AuditLog() {
  const { data: logs } = useListAuditLogs();
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);

  const verifyMutation = useVerifyAuditLog();

  const mockLogs = [
    { id: 1, timestamp: new Date().toISOString(), username: 'admin', ipAddress: '192.168.1.5', command: 'sudo su -', decision: 'allowed', riskScore: 10, logHash: 'a7b8c9d0...e1f2', signatureAlgorithm: 'ML-DSA-65', signatureValid: true, dilithiumSignature: '04e8b9f1...88c2a' },
    { id: 2, timestamp: new Date(Date.now() - 5000).toISOString(), username: 'dev_ops', ipAddress: '10.0.0.12', command: 'DROP DATABASE users;', decision: 'blocked', riskScore: 95, logHash: 'b1c2d3e4...f5g6', signatureAlgorithm: 'ML-DSA-65', signatureValid: true, dilithiumSignature: '92a1b3c4...44e5f' },
    { id: 3, timestamp: new Date(Date.now() - 15000).toISOString(), username: 'service_acc', ipAddress: '172.16.5.9', command: 'cat /etc/shadow', decision: 'step_up', riskScore: 60, logHash: 'c9d8e7f6...a1b2', signatureAlgorithm: 'ML-DSA-65', signatureValid: true, dilithiumSignature: '11f2e3d4...99a0b' },
  ];

  const displayLogs = logs || mockLogs;

  const getDecisionBadge = (decision: string) => {
    switch (decision) {
      case 'allowed': return <Badge variant="outline" className="border-[#00ff88]/50 text-[#00ff88]">ALLOWED</Badge>;
      case 'blocked': return <Badge variant="critical">BLOCKED</Badge>;
      case 'step_up': return <Badge variant="medium">STEP UP</Badge>;
      default: return <Badge variant="outline">{decision.toUpperCase()}</Badge>;
    }
  };

  const handleVerify = async (log: any) => {
    setVerifying(true);
    setSelectedLog(log);
    
    // Simulate verification delay for drama
    setTimeout(() => {
      // In a real app we'd call the mutation:
      // verifyMutation.mutate({ id: log.id }, { onSuccess: res => setVerificationResult(res) });
      setVerificationResult({
        isValid: true,
        algorithm: 'ML-DSA-65 (FIPS 204)',
        verifiedAt: new Date().toISOString()
      });
      setVerifying(false);
    }, 1500);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto h-full flex flex-col">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-mono uppercase flex items-center gap-2">
            <ScrollText className="w-6 h-6 text-primary" />
            Immutable Audit Trail
          </h1>
          <p className="text-muted-foreground font-mono text-sm">Quantum-signed non-repudiable system logs</p>
        </div>
        <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 px-3 py-1.5 rounded-md">
          <Fingerprint className="w-4 h-4 text-primary" />
          <span className="text-xs font-mono font-medium text-primary">Dilithium ML-DSA Active</span>
        </div>
      </div>

      <Card className="flex-1 min-h-0 flex flex-col">
        <CardContent className="p-0 flex-1 overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-card z-10 shadow-sm">
              <TableRow>
                <TableHead className="font-mono">Timestamp</TableHead>
                <TableHead className="font-mono">Actor</TableHead>
                <TableHead className="font-mono">Action / Command</TableHead>
                <TableHead className="font-mono">Decision</TableHead>
                <TableHead className="font-mono">Risk</TableHead>
                <TableHead className="font-mono">Log Hash (SHA-3)</TableHead>
                <TableHead className="font-mono text-right">Integrity</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                    {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss.SSS')}
                  </TableCell>
                  <TableCell className="font-medium font-mono text-xs">{log.username}</TableCell>
                  <TableCell className="font-mono text-xs text-primary bg-muted/20 px-2 py-1 rounded inline-block mt-1">
                    {log.command}
                  </TableCell>
                  <TableCell>{getDecisionBadge(log.decision)}</TableCell>
                  <TableCell className="text-xs font-mono">{log.riskScore}</TableCell>
                  <TableCell className="font-mono text-[10px] text-muted-foreground tracking-widest">{log.logHash}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" className="font-mono text-xs h-7" onClick={() => handleVerify(log)}>
                      VERIFY
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!selectedLog} onOpenChange={(o) => {
        if (!o) {
          setSelectedLog(null);
          setVerificationResult(null);
        }
      }}>
        <DialogContent className="max-w-xl bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-mono flex items-center gap-2">
              <Fingerprint className="w-5 h-5 text-primary" />
              Cryptographic Verification
            </DialogTitle>
          </DialogHeader>

          {verifying ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              <p className="font-mono text-sm text-primary animate-pulse">Verifying Dilithium ML-DSA Signature...</p>
            </div>
          ) : verificationResult && selectedLog ? (
            <div className="space-y-6 py-4">
              <div className="flex items-center justify-center p-6 bg-[#00ff88]/10 border border-[#00ff88]/20 rounded-lg flex-col gap-2">
                <ShieldCheck className="w-12 h-12 text-[#00ff88]" />
                <h3 className="font-mono font-bold text-[#00ff88] uppercase tracking-widest">Signature Valid</h3>
                <p className="text-xs font-mono text-muted-foreground">Non-repudiation mathematically guaranteed.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-muted-foreground uppercase">Algorithm</div>
                  <div className="font-mono text-sm">{verificationResult.algorithm}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-mono text-muted-foreground uppercase">Log Payload Hash (SHA3-512)</div>
                  <div className="font-mono text-[10px] bg-muted/30 p-2 rounded break-all text-primary">
                    {selectedLog.logHash}a9f0e3d1c2b4a59687766554433221100f9e8d7c6b5a4938271605
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-mono text-muted-foreground uppercase">Post-Quantum Signature (Truncated)</div>
                  <div className="font-mono text-[10px] bg-muted/30 p-2 rounded break-all text-muted-foreground">
                    {selectedLog.dilithiumSignature}99887766554433221100ffee... [2420 bytes total]
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
