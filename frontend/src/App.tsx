import { useAuth } from './context/AuthProvider';
import { LoginPage } from './components/LoginPage';
import { AppShell } from './components/AppShell';

export function App() {
  const { session, loading } = useAuth();

  // Brief blank frame while the initial Supabase session check resolves —
  // avoids a flash of the login page for users who are already signed in.
  if (loading) return null;

  return session ? <AppShell /> : <LoginPage />;
}
