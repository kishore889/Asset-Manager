import React, { useState } from 'react';
import { useListUsers, useLockUser } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Users as UsersIcon, Shield, Search, Lock, Unlock, UserPlus } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function Users() {
  const { data: users } = useListUsers();
  const lockMutation = useLockUser();
  const [searchTerm, setSearchTerm] = useState('');

  const mockUsers = [
    { id: 1, username: 'admin', email: 'admin@aegis-q.local', role: 'soc_manager', department: 'Security', isLocked: false, riskScore: 5, mfaEnabled: true, lastLoginAt: new Date().toISOString() },
    { id: 2, username: 'db_admin', email: 'db@aegis-q.local', role: 'privileged_user', department: 'Database Ops', isLocked: false, riskScore: 45, mfaEnabled: true, lastLoginAt: new Date(Date.now() - 86400000).toISOString() },
    { id: 3, username: 'contractor_1', email: 'ext@vendor.com', role: 'privileged_user', department: 'External', isLocked: true, riskScore: 92, mfaEnabled: false, lastLoginAt: new Date(Date.now() - 7*86400000).toISOString() },
    { id: 4, username: 'auditor_pwc', email: 'audit@pwc.com', role: 'auditor', department: 'Compliance', isLocked: false, riskScore: 0, mfaEnabled: true, lastLoginAt: new Date(Date.now() - 2*86400000).toISOString() },
  ];

  const displayUsers = (users || mockUsers).filter((u: any) => 
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'soc_manager': return <Badge className="bg-primary/20 text-primary hover:bg-primary/30 border-none">SOC MGR</Badge>;
      case 'admin': return <Badge className="bg-destructive/20 text-destructive hover:bg-destructive/30 border-none">SYS ADMIN</Badge>;
      case 'auditor': return <Badge variant="outline" className="text-[#00ff88] border-[#00ff88]/50">AUDITOR</Badge>;
      default: return <Badge variant="secondary" className="font-mono text-[10px]">PRIVILEGED</Badge>;
    }
  };

  const handleLockToggle = (id: number, isLocked: boolean) => {
    // Ideally we'd have unlock too, but using lock for now as a toggle abstraction
    lockMutation.mutate({ id });
  };

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto h-full flex flex-col">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-mono uppercase flex items-center gap-2">
            <UsersIcon className="w-6 h-6 text-primary" />
            Identity & Access
          </h1>
          <p className="text-muted-foreground font-mono text-sm">Manage privileged identities and RBAC</p>
        </div>
        <div className="flex gap-4">
          <div className="w-64 relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search identities..." 
              className="pl-8 font-mono"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <Button className="font-mono bg-primary text-black hover:bg-primary/80">
            <UserPlus className="w-4 h-4 mr-2" /> PROVISION
          </Button>
        </div>
      </div>

      <Card className="flex-1 min-h-0 flex flex-col">
        <CardContent className="p-0 flex-1 overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-card z-10">
              <TableRow>
                <TableHead className="font-mono">Identity</TableHead>
                <TableHead className="font-mono">Role/Dept</TableHead>
                <TableHead className="font-mono text-center">MFA</TableHead>
                <TableHead className="font-mono text-center">Risk</TableHead>
                <TableHead className="font-mono">Last Auth</TableHead>
                <TableHead className="font-mono text-right">Access State</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayUsers.map((user: any) => (
                <TableRow key={user.id} className={user.isLocked ? "opacity-50 bg-muted/10" : ""}>
                  <TableCell>
                    <div className="font-bold">{user.username}</div>
                    <div className="text-xs text-muted-foreground font-mono">{user.email}</div>
                  </TableCell>
                  <TableCell>
                    <div className="mb-1">{getRoleBadge(user.role)}</div>
                    <div className="text-xs text-muted-foreground font-mono">{user.department}</div>
                  </TableCell>
                  <TableCell className="text-center">
                    {user.mfaEnabled ? (
                      <Shield className="w-4 h-4 text-[#00ff88] mx-auto" />
                    ) : (
                      <Shield className="w-4 h-4 text-destructive mx-auto opacity-50" />
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <span className={cn(
                      "font-mono font-bold text-sm",
                      user.riskScore >= 80 ? "text-destructive" :
                      user.riskScore >= 40 ? "text-chart-1" : "text-primary"
                    )}>
                      {user.riskScore}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {user.lastLoginAt ? format(new Date(user.lastLoginAt), 'MMM dd, HH:mm') : 'Never'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant={user.isLocked ? "outline" : "ghost"} 
                      size="sm"
                      className={user.isLocked ? "text-muted-foreground" : "text-destructive hover:bg-destructive/10 hover:text-destructive"}
                      onClick={() => handleLockToggle(user.id, user.isLocked)}
                    >
                      {user.isLocked ? (
                        <><Unlock className="w-3 h-3 mr-2" /> UNLOCK</>
                      ) : (
                        <><Lock className="w-3 h-3 mr-2" /> REVOKE</>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
