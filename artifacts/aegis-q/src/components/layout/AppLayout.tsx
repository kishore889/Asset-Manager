import React from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { 
  ShieldAlert, LayoutDashboard, Activity, UserCog, 
  Siren, ScrollText, KeyRound, TerminalSquare, 
  Users, Network, LogOut, ChevronLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = React.useState(false);

  const navItems = [
    { href: '/', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/sessions', label: 'Sessions', icon: Activity },
    { href: '/ueba', label: 'UEBA Analytics', icon: UserCog },
    { href: '/incidents', label: 'Incidents', icon: Siren },
    { href: '/breakglass', label: 'Break Glass', icon: KeyRound },
    { href: '/commands', label: 'Commands', icon: TerminalSquare },
    { href: '/users', label: 'Users', icon: Users },
    { href: '/audit', label: 'Audit Log', icon: ScrollText },
    { href: '/quantum', label: 'Quantum', icon: Network },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className={cn(
        "flex flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}>
        <div className="flex h-16 items-center px-4 border-b border-sidebar-border shrink-0">
          <ShieldAlert className="w-6 h-6 text-primary shrink-0" />
          {!collapsed && (
            <span className="ml-3 font-bold text-sidebar-foreground tracking-wider uppercase text-sm">Aegis-Q</span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          <nav className="space-y-1 px-2">
            {navItems.map((item) => {
              const active = location === item.href;
              return (
                <Link key={item.href} href={item.href} className="block">
                  <div className={cn(
                    "flex items-center px-2 py-2 text-sm font-medium rounded-md cursor-pointer transition-colors",
                    active 
                      ? "bg-primary/10 text-primary border border-primary/20" 
                      : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}>
                    <item.icon className={cn("w-5 h-5 shrink-0", collapsed ? "mx-auto" : "mr-3")} />
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Quantum Status & User Profile */}
        <div className="p-4 border-t border-sidebar-border space-y-4 shrink-0">
          {!collapsed ? (
            <div className="flex items-center gap-2 px-2 py-1 rounded bg-primary/5 border border-primary/20">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-mono text-primary">PQC ACTIVE</span>
            </div>
          ) : (
             <div className="flex justify-center">
               <div className="w-2 h-2 rounded-full bg-primary animate-pulse" title="PQC ACTIVE" />
             </div>
          )}

          <div className="flex items-center justify-between">
            {!collapsed && (
              <div className="flex flex-col truncate">
                <span className="text-sm font-medium text-sidebar-foreground truncate">{user?.username || 'admin'}</span>
                <span className="text-xs text-muted-foreground truncate uppercase font-mono">{user?.role || 'SOC_MANAGER'}</span>
              </div>
            )}
            <Button variant="ghost" size="icon" onClick={logout} className="text-muted-foreground hover:text-destructive shrink-0" title="Logout">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <Button 
          variant="ghost" 
          size="icon" 
          className="absolute bottom-16 -right-3 h-6 w-6 rounded-full border bg-background text-muted-foreground shadow-sm hover:text-foreground z-10"
          onClick={() => setCollapsed(!collapsed)}
        >
          <ChevronLeft className={cn("h-3 w-3 transition-transform", collapsed && "rotate-180")} />
        </Button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Subtle scan-line overlay */}
        <div className="absolute inset-0 pointer-events-none scan-line opacity-50 z-50 mix-blend-overlay" />
        
        <div className="flex-1 overflow-auto bg-background/50">
          {children}
        </div>
      </main>
    </div>
  );
}
