// Friendly empty states with small line illustrations.
// Lines use the neutral ink colour; one detail picks up the accent.

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const Illustrations = {
  sessions: (
    <svg viewBox="0 0 120 96" className="w-28 h-24" aria-hidden="true">
      <g {...base} className="text-ink-faint">
        <rect x="18" y="18" width="70" height="62" rx="8" />
        <path d="M18 34h70M36 12v12M70 12v12" />
        <path d="M32 48h10M50 48h10M68 48h6M32 62h10M50 62h10" />
      </g>
      <g {...base} className="text-accent">
        <circle cx="90" cy="70" r="14" fill="var(--surface)" />
        <path d="M90 63v7l5 3" />
      </g>
    </svg>
  ),
  messages: (
    <svg viewBox="0 0 120 96" className="w-28 h-24" aria-hidden="true">
      <g {...base} className="text-ink-faint">
        <path d="M16 22a8 8 0 0 1 8-8h46a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H40l-12 10V54h-4a8 8 0 0 1-8-8z" />
        <path d="M30 30h34M30 40h22" />
      </g>
      <g {...base} className="text-accent">
        <path
          d="M104 50a8 8 0 0 0-8-8H64a8 8 0 0 0-8 8v16a8 8 0 0 0 8 8h22l10 8v-8a8 8 0 0 0 8-8z"
          fill="var(--surface)"
        />
        <circle cx="70" cy="58" r="1.6" fill="currentColor" />
        <circle cx="80" cy="58" r="1.6" fill="currentColor" />
        <circle cx="90" cy="58" r="1.6" fill="currentColor" />
      </g>
    </svg>
  ),
  peers: (
    <svg viewBox="0 0 120 96" className="w-28 h-24" aria-hidden="true">
      <g {...base} className="text-ink-faint">
        <circle cx="38" cy="36" r="12" />
        <path d="M16 78c2-14 11-22 22-22s20 8 22 22" />
        <circle cx="84" cy="36" r="12" />
        <path d="M62 78c2-14 11-22 22-22s20 8 22 22" />
      </g>
      <g {...base} className="text-accent">
        <path d="M52 30c4-5 12-5 16 0" />
        <path d="M66 26l2 4-4 1" />
      </g>
    </svg>
  ),
  feedback: (
    <svg viewBox="0 0 120 96" className="w-28 h-24" aria-hidden="true">
      <g {...base} className="text-ink-faint">
        <rect x="22" y="14" width="64" height="72" rx="8" />
        <path d="M34 32h40M34 44h40M34 56h24" />
      </g>
      <g {...base} className="text-accent">
        <path
          d="M90 52l4.5 9 10 1.5-7.2 7 1.7 10L90 74.8 81 79.5l1.7-10-7.2-7 10-1.5z"
          fill="var(--surface)"
        />
      </g>
    </svg>
  ),
  questions: (
    <svg viewBox="0 0 120 96" className="w-28 h-24" aria-hidden="true">
      <g {...base} className="text-ink-faint">
        <rect x="20" y="16" width="80" height="64" rx="8" />
        <path d="M20 32h80" />
        <circle cx="30" cy="24" r="1.5" fill="currentColor" />
        <circle cx="37" cy="24" r="1.5" fill="currentColor" />
      </g>
      <g {...base} className="text-accent">
        <path d="M52 48a8 8 0 1 1 11 7.4c-2 .8-3 2.2-3 4.1V61" />
        <circle cx="60" cy="68" r="1.4" fill="currentColor" />
      </g>
    </svg>
  ),
};

const EmptyState = ({ illustration = "sessions", title, description, action, compact = false }) => (
  <div
    className={`text-center rounded-xl border border-dashed border-line bg-subtle ${compact ? "py-8 px-4" : "py-12 px-6"
      } animate-fade-up`}
  >
    <div className="flex justify-center mb-3">{Illustrations[illustration] || Illustrations.sessions}</div>
    {title && <h3 className="text-sm sm:text-base font-semibold text-ink">{title}</h3>}
    {description && <p className="text-xs sm:text-sm text-ink-subtle mt-1 max-w-sm mx-auto leading-relaxed">{description}</p>}
    {action && <div className="mt-4 flex justify-center gap-2 flex-wrap">{action}</div>}
  </div>
);

export default EmptyState;
