import { CATEGORY_META, type SessionRow } from '../types/domain';

interface SessionsSidebarProps {
  sessions: SessionRow[];
  loading: boolean;
  onSelectSession: (session: SessionRow) => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function SessionsSidebar({ sessions, loading, onSelectSession }: SessionsSidebarProps) {
  return (
    <aside className="sessions-panel">
      <h2 className="sessions-title">Recent sessions</h2>
      <div className="sessions-list">
        {loading && <p className="sessions-loading">Loading…</p>}
        {!loading && sessions.length === 0 && (
          <p className="sessions-empty">Your past sessions will show up here.</p>
        )}
        {sessions.map((session) => {
          const meta = CATEGORY_META[session.category];
          return (
            <div
              key={session.id}
              className="session-card"
              role="button"
              tabIndex={0}
              aria-label={`Session from ${formatDate(session.created_at)}: ${meta.label}`}
              onClick={() => onSelectSession(session)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectSession(session);
              }}
            >
              <div className="session-meta">
                <span className="session-category">{meta.label}</span>
                <span className="session-date">{formatDate(session.created_at)}</span>
              </div>
              <p className="session-excerpt">{session.situation}</p>
              <p className="session-action">→ {session.next_action}</p>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
