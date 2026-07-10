interface SituationInputProps {
  prompt: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

const MAX_LENGTH = 600;
const MIN_LENGTH_TO_ENABLE = 20;

// Controlled textarea + char count + submit button. Mirrors the prototype's
// script.js input handler: the button only enables once there's enough
// content to be worth sending to the coaching model.
export function SituationInput({ prompt, value, onChange, onSubmit }: SituationInputProps) {
  const canSubmit = value.trim().length >= MIN_LENGTH_TO_ENABLE;

  return (
    <div className="situation-block">
      <label className="situation-label" htmlFor="situationInput">
        {prompt}
      </label>
      <textarea
        id="situationInput"
        className="situation-input"
        placeholder="Describe what you're facing. The more specific you are, the more useful this will be."
        rows={5}
        maxLength={MAX_LENGTH}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="input-footer">
        <span className="char-count">
          {value.length} / {MAX_LENGTH}
        </span>
        <button className="coach-btn" disabled={!canSubmit} onClick={onSubmit}>
          Ask Tenure <span className="btn-arrow">→</span>
        </button>
      </div>
    </div>
  );
}
