import AnimatedNumber from "./AnimatedNumber";

// Circular progress (0-100) that fills on load.
const ProgressRing = ({ value = 0, size = 112, stroke = 8, label, sublabel }) => {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - stroke) / 2;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          pathLength="100"
          className="ring-fill"
          style={{ "--ring-offset": 100 - pct, strokeDashoffset: 100 - pct }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-semibold text-ink leading-none">
          <AnimatedNumber value={pct} />
          <span className="text-sm text-ink-subtle">%</span>
        </span>
        {label && <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-ink-subtle">{label}</span>}
        {sublabel && <span className="text-[10px] text-ink-faint">{sublabel}</span>}
      </div>
      <span className="sr-only">{`${label || "Progress"}: ${pct}%`}</span>
    </div>
  );
};

export default ProgressRing;
