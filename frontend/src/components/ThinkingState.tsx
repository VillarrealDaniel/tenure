// Presentational only. Unlike the prototype (which faked a 1.8s delay), this
// shows for however long the real POST /api/coach call actually takes.
export function ThinkingState() {
  return (
    <div className="thinking-panel">
      <div className="thinking-dots" aria-label="Tenure is thinking">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <p className="thinking-label">Reading the situation…</p>
    </div>
  );
}
