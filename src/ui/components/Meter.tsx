interface MeterProps {
  label: string;
  value: number;
  max: number;
  tone: 'hp' | 'energy' | 'rage';
  text?: string;
}

export function Meter({ label, value, max, tone, text }: MeterProps) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const low = tone === 'hp' && ratio <= 0.3;
  return (
    <div className={`meter tone-${tone} ${low ? 'is-low' : ''}`}>
      <span className="meter-label">{label}</span>
      <span className="meter-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
        <span className="meter-fill" style={{ width: `${ratio * 100}%` }} />
      </span>
      <span className="meter-text">{text ?? `${value}/${max}`}</span>
    </div>
  );
}
