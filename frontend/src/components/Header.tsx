import { useAuth } from '../context/AuthProvider';

export function Header() {
  const { signOut } = useAuth();

  return (
    <header className="app-header">
      <div>
        <div className="wordmark">
          <span className="wordmark-t">T</span>enure
        </div>
        <p className="tagline">Your coach for the moments when you don't know who to ask.</p>
      </div>
      <button className="header-signout" onClick={() => signOut()}>
        Sign out
      </button>
    </header>
  );
}
