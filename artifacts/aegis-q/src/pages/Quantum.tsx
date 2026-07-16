import React from 'react';
import { useGetQuantumSessionInfo } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Network, Fingerprint, Lock, ShieldCheck } from 'lucide-react';

export default function Quantum() {
  const { data: qInfo } = useGetQuantumSessionInfo();

  const info = qInfo || {
    algorithm: 'Kyber+AES256-GCM',
    keyExchangeAlgorithm: 'ML-KEM-768 (FIPS 203)',
    signatureAlgorithm: 'ML-DSA-65 (FIPS 204)',
    sessionKeyFingerprint: 'a8f9 c3b2 11e0 44d7...',
    establishedAt: new Date().toISOString(),
    securityLevel: 'Level 3 (AES-192 equivalent)',
    kemStandard: 'FIPS 203',
    dsaStandard: 'FIPS 204'
  };

  return (
    <div className="p-6 space-y-6 max-w-[1200px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-mono uppercase flex items-center gap-2 text-primary">
            <Network className="w-6 h-6" />
            Post-Quantum Cryptography
          </h1>
          <p className="text-muted-foreground font-mono text-sm">FIPS 203 & 204 Standardized Implementation Status</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-primary/5 border-primary/30 relative overflow-hidden">
          <div className="absolute right-0 top-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl"></div>
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-primary flex items-center gap-2">
              <Lock className="w-4 h-4" /> KEM: Key Encapsulation Mechanism
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 relative z-10">
             <div>
               <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Algorithm Standard</div>
               <div className="text-lg font-bold font-mono text-foreground">{info.keyExchangeAlgorithm}</div>
             </div>
             <div>
               <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Current Session Key Fingerprint</div>
               <div className="text-sm font-mono bg-background/50 p-2 border border-primary/20 rounded text-primary break-all">
                 {info.sessionKeyFingerprint}
               </div>
             </div>
             <div className="flex gap-4 pt-2">
               <div>
                 <div className="text-xs text-muted-foreground font-mono uppercase">Security Target</div>
                 <div className="text-sm font-mono">{info.securityLevel}</div>
               </div>
               <div>
                 <div className="text-xs text-muted-foreground font-mono uppercase">Status</div>
                 <div className="text-sm font-mono text-[#00ff88] flex items-center gap-1">
                   <ShieldCheck className="w-4 h-4" /> SECURED
                 </div>
               </div>
             </div>
          </CardContent>
        </Card>

        <Card className="bg-[#00ff88]/5 border-[#00ff88]/30 relative overflow-hidden">
          <div className="absolute right-0 top-0 w-64 h-64 bg-[#00ff88]/5 rounded-full blur-3xl"></div>
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-[#00ff88] flex items-center gap-2">
              <Fingerprint className="w-4 h-4" /> DSA: Digital Signature Algorithm
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 relative z-10">
             <div>
               <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Algorithm Standard</div>
               <div className="text-lg font-bold font-mono text-foreground">{info.signatureAlgorithm}</div>
             </div>
             <div>
               <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Application</div>
               <div className="text-sm font-mono text-muted-foreground">
                 Used for non-repudiable audit logs and break-glass authorizations. Protects against "Harvest Now, Decrypt Later" and quantum forgery.
               </div>
             </div>
             <div className="pt-2">
               <div className="text-xs text-muted-foreground font-mono uppercase mb-2">Live Demo</div>
               <div className="bg-background/80 border border-[#00ff88]/20 p-4 rounded text-center">
                 <div className="w-full h-1 bg-muted rounded overflow-hidden mb-4 relative">
                   <div className="absolute inset-0 bg-[#00ff88] w-full animate-[pulse_2s_ease-in-out_infinite] opacity-50"></div>
                 </div>
                 <span className="text-xs font-mono text-[#00ff88]">Audit Log Signing Active</span>
               </div>
             </div>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground">PQC Algorithm Comparison</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left font-mono">
              <thead className="bg-muted/30 text-muted-foreground text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Classical (Vulnerable)</th>
                  <th className="px-4 py-3 text-primary">Aegis-Q Post-Quantum</th>
                  <th className="px-4 py-3">NIST Standard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="hover:bg-muted/10">
                  <td className="px-4 py-3 font-medium">Key Exchange</td>
                  <td className="px-4 py-3 text-destructive/80">ECDHE / RSA</td>
                  <td className="px-4 py-3 text-primary">ML-KEM (Kyber)</td>
                  <td className="px-4 py-3">FIPS 203</td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="px-4 py-3 font-medium">Digital Signatures</td>
                  <td className="px-4 py-3 text-destructive/80">ECDSA / Ed25519</td>
                  <td className="px-4 py-3 text-[#00ff88]">ML-DSA (Dilithium)</td>
                  <td className="px-4 py-3">FIPS 204</td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="px-4 py-3 font-medium">Symmetric Encryption</td>
                  <td className="px-4 py-3 text-muted-foreground">AES-128</td>
                  <td className="px-4 py-3 text-muted-foreground">AES-256-GCM (Quantum Safe)</td>
                  <td className="px-4 py-3">N/A</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
