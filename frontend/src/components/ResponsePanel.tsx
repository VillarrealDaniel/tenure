import { CATEGORY_META, type SessionRow } from '../types/domain';

interface ResponsePanelProps {
  session: SessionRow;
  onAskSomethingElse: () => void;
  onSelectTopic: (topic: string) => void;
}

export function ResponsePanel({ session, onAskSomethingElse, onSelectTopic }: ResponsePanelProps) {
  const meta = CATEGORY_META[session.category];

  return (
    <div className="response-panel">
      {/* The person's original entry, kept deliberately quiet — context for
          the coaching below, not a competing block of content. */}
      <div className="situation-recap">
        <p className="situation-recap-label">What you described</p>
        <p className="situation-recap-text">{session.situation}</p>
      </div>

      <div className="response-header">
        <span className="response-category">{meta.label}</span>
        <p className="response-opener">{session.opener}</p>
      </div>

      <div className="response-blocks">
        <div className="response-block">
          <div className="block-label">
            <span className="block-icon">◈</span> How to think about this
          </div>
          <p className="block-text">{session.framing}</p>
        </div>

        <div className="response-block">
          <div className="block-label">
            <span className="block-icon">◎</span> Your next action
          </div>
          <p className="block-text">{session.next_action}</p>
        </div>

        <div className="response-block">
          <div className="block-label">
            <span className="block-icon">◇</span> One question to ask your manager
          </div>
          <blockquote className="block-quote">"{session.manager_question}"</blockquote>
        </div>
      </div>

      {/* Related topics — plain titles only. Whether a topic came from the
          user's own history or Tenure's general expertise is deliberately
          invisible here; that distinction lives in the prompt, not the UI. */}
      {(session.related_topics ?? []).length > 0 && (
        <div className="related-topics">
          <p className="related-topics-label">Go deeper</p>
          {session.related_topics.map((topic) => (
            <button key={topic} className="related-topic" onClick={() => onSelectTopic(topic)}>
              <span className="related-topic-dot" aria-hidden="true"></span>
              {topic}
            </button>
          ))}
        </div>
      )}

      <div className="response-footer">
        <button className="restart-btn" onClick={onAskSomethingElse}>
          ← Ask something else
        </button>
      </div>
    </div>
  );
}
