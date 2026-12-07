import { useLayoutEffect, useRef } from "react";

// Tabs with a background pill that slides to the active option.
// tabs: [{ id, label, count?, icon? }]
const SegmentedTabs = ({ tabs, value, onChange, className = "" }) => {
  const containerRef = useRef(null);
  const indicatorRef = useRef(null);
  const tabRefs = useRef({});

  useLayoutEffect(() => {
    const place = () => {
      const el = tabRefs.current[value];
      const ind = indicatorRef.current;
      if (!el || !ind) return;
      ind.style.width = `${el.offsetWidth}px`;
      ind.style.height = `${el.offsetHeight}px`;
      ind.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;
      ind.style.opacity = "1";
    };
    place();
    const ro = new ResizeObserver(place);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [value, tabs]);

  const onKeyDown = (e) => {
    const idx = tabs.findIndex((t) => t.id === value);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = tabs[(idx + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      onChange(next.id);
      tabRefs.current[next.id]?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      role="tablist"
      onKeyDown={onKeyDown}
      className={`relative inline-flex items-center gap-1 p-1 rounded-lg bg-muted border border-line max-w-full overflow-x-auto ${className}`}
    >
      <span
        ref={indicatorRef}
        aria-hidden="true"
        className="slide-indicator absolute left-0 top-0 rounded-md bg-surface border border-line opacity-0"
      />
      {tabs.map((tab) => {
        const active = tab.id === value;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            ref={(el) => (tabRefs.current[tab.id] = el)}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`relative z-10 h-8 px-3.5 rounded-md text-sm whitespace-nowrap flex items-center gap-2 transition-colors ${active ? "text-ink font-medium" : "text-ink-subtle hover:text-ink"
              }`}
          >
            {Icon && <Icon className={`w-4 h-4 ${active ? "text-accent-text" : ""}`} />}
            <span>{tab.label}</span>
            {tab.count > 0 && (
              <span
                className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-semibold font-mono tabular flex items-center justify-center ${active ? "bg-accent-soft text-accent-text" : "bg-surface text-ink-subtle"
                  }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default SegmentedTabs;
