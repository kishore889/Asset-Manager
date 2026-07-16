import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldAlert, Fingerprint } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('password');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [mfaCode, setMfaCode] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthenticating(true);
    
    // Simulate quantum connection flash before logging in
    setTimeout(() => {
      setStep('mfa');
      setIsAuthenticating(false);
    }, 1200);
  };

  const handleMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthenticating(true);
    await login({ username, password });
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-[#0a0e1a] bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#0f1629] via-[#0a0e1a] to-[#0a0e1a] scan-line relative overflow-hidden">
      
      {/* Decorative grid overlay */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHBhdGggZD0iTTAgMGg0MHY0MEgweiIgZmlsbD0ibm9uZSIvPjxwaXhlbCBmaWxsPSIjMGUxNjI2IiB4PSIwIiB5PSIwIiB3aWR0aD0iMSIgaGVpZ2h0PSIxIi8+PC9zdmc+')] opacity-10" />

      <Card className="w-full max-w-md border-[#1e2d4a] bg-[#0f1629]/90 backdrop-blur-md relative z-10 shadow-2xl shadow-primary/10">
        <CardHeader className="space-y-4 items-center text-center pt-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
            <ShieldAlert className="w-8 h-8 text-primary" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight text-[#e8edf5]">
              Aegis-Q
            </CardTitle>
            <CardDescription className="text-sm text-[#6b7fa3] font-mono">
              SOC Command Center • v4.2.0
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="pb-8">
          {step === 'credentials' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-mono text-[#6b7fa3] uppercase tracking-wider">Operator ID</label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-[#0a0e1a] border-[#1e2d4a] text-primary font-mono focus-visible:ring-primary"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-mono text-[#6b7fa3] uppercase tracking-wider">Passphrase</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-[#0a0e1a] border-[#1e2d4a] text-primary font-mono focus-visible:ring-primary"
                  required
                />
              </div>

              {isAuthenticating && (
                <div className="py-4 space-y-2">
                  <div className="flex justify-between text-xs font-mono text-primary">
                    <span>Establishing PQC Session...</span>
                    <span className="animate-pulse">Kyber KEM</span>
                  </div>
                  <div className="text-[10px] font-mono text-[#6b7fa3] opacity-50 break-all leading-tight">
                    4a8c9b3f 2d7e1a6c 5f0b8d4e 9a2c7f3b 1e6d4a8c 9b3f2d7e 1a6c5f0b 8d4e9a2c
                  </div>
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full font-mono font-bold tracking-widest bg-primary hover:bg-primary/80 text-[#0a0e1a]"
                disabled={isAuthenticating}
              >
                {isAuthenticating ? 'NEGOTIATING...' : 'AUTHENTICATE'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleMfa} className="space-y-4">
               <div className="space-y-4 text-center">
                 <Fingerprint className="w-12 h-12 text-primary mx-auto opacity-80" />
                 <p className="text-xs text-[#6b7fa3] font-mono">
                   Quantum-resistant session established. <br/>
                   Verify biometrics or hardware token.
                 </p>
               </div>
               <div className="space-y-2">
                <label className="text-xs font-mono text-[#6b7fa3] uppercase tracking-wider">MFA Code</label>
                <Input
                  type="text"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="bg-[#0a0e1a] border-[#1e2d4a] text-center tracking-[0.5em] text-primary font-mono text-xl h-12 focus-visible:ring-primary"
                  placeholder="000000"
                  maxLength={6}
                  required
                  autoFocus
                />
              </div>
              <Button 
                type="submit" 
                className="w-full font-mono font-bold tracking-widest bg-primary hover:bg-primary/80 text-[#0a0e1a]"
                disabled={isAuthenticating}
              >
                {isAuthenticating ? 'VERIFYING...' : 'CONFIRM IDENTITY'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
