import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { AuthProvider, useAuth } from '@/hooks/use-auth';
import { AppLayout } from '@/components/layout/AppLayout';

import Dashboard from '@/pages/Dashboard';
import Sessions from '@/pages/Sessions';
import UEBA from '@/pages/UEBA';
import Incidents from '@/pages/Incidents';
import AuditLog from '@/pages/AuditLog';
import BreakGlass from '@/pages/BreakGlass';
import Commands from '@/pages/Commands';
import Users from '@/pages/Users';
import Quantum from '@/pages/Quantum';
import Login from '@/pages/Login';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

// A wrapper to protect routes
function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user } = useAuth();
  
  if (!user) {
    // If not logged in, render null while Wouter or the AuthProvider redirects, 
    // but actually our AuthProvider doesn't auto-redirect on mount if no token, 
    // so let's use a redirect component.
    return <Redirect to="/login" />;
  }

  return (
    <AppLayout>
      <Component {...rest} />
    </AppLayout>
  );
}

// Simple redirect component
import { useLocation } from 'wouter';
function Redirect({ to }: { to: string }) {
  const [, setLocation] = useLocation();
  React.useEffect(() => {
    setLocation(to);
  }, [to, setLocation]);
  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      {/* Protected Routes */}
      <Route path="/" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/sessions" component={() => <ProtectedRoute component={Sessions} />} />
      <Route path="/ueba" component={() => <ProtectedRoute component={UEBA} />} />
      <Route path="/incidents" component={() => <ProtectedRoute component={Incidents} />} />
      <Route path="/audit" component={() => <ProtectedRoute component={AuditLog} />} />
      <Route path="/breakglass" component={() => <ProtectedRoute component={BreakGlass} />} />
      <Route path="/commands" component={() => <ProtectedRoute component={Commands} />} />
      <Route path="/users" component={() => <ProtectedRoute component={Users} />} />
      <Route path="/quantum" component={() => <ProtectedRoute component={Quantum} />} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <AuthProvider>
          <Router />
        </AuthProvider>
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
