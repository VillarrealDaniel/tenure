import type { DeepDiveRow } from '../types/domain';

interface DeepDivePanelProps {
  topic: string;
  // null while the backend call is in flight — the panel shows its own
  // loading state so the user keeps the topic title in view while waiting.
  deepDive: DeepDiveRow | null;
  error: string | null;
  onRetry: () => void;
  onBack: () => void;
}

// The four-card topic expansion. Cards use the same fadeUp/stagger CSS
// pattern as the main response blocks — reveal order is Tenure's Take,
// what to do, try this, then the reflection question.
export function DeepDivePanel({ topic, deepDive, error, onRetry, onBack }: DeepDivePanelProps) {
  return (
    <div className="deep-dive-panel">
      <div className="deep-dive-hero">
        <span className="deep-dive-eyebrow">Going deeper</span>
        <h2 className="deep-dive-title">{topic}</h2>
      </div>

      {!deepDive && !error && (
        <div className="thinking-panel">
          <div className="thinking-dots" aria-label="Tenure is thinking">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <p className="thinking-label">Pulling this thread…</p>
        </div>
      )}

      {error && (
        <div className="deep-dive-error">
          <div className="coach-error">{error}</div>
          <button className="restart-btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}

      {deepDive && (
        <div className="response-blocks">
          <div className="response-block">
            <div className="block-label">
              <span className="block-icon">◈</span> Tenure's Take
            </div>
            <p className="block-text">{deepDive.tenures_take}</p>
          </div>

          <div className="response-block">
            <div className="block-label">
              <span className="block-icon">◎</span> What to do
            </div>
            <p className="block-text">{deepDive.what_to_do}</p>
          </div>

          <div className="response-block">
            <div className="block-label">
              <span className="block-icon">▷</span> Try this
            </div>
            <p className="block-text">{deepDive.try_this}</p>
          </div>

          <div className="response-block response-block--reflect">
            <div className="block-label">
              <span className="block-icon">○</span> Reflect
            </div>
            <blockquote className="block-quote">{deepDive.reflection}</blockquote>
          </div>
        </div>
      )}

      <div className="response-footer">
        <button className="restart-btn" onClick={onBack}>
          ← Back to coaching
        </button>
      </div>
    </div>
  );
}
