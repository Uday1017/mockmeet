import { useEffect, useRef } from "react";

// Counts up from 0 to `value` once it is on screen. Writes straight to the DOM,
// so it never triggers React re-renders while animating.
const AnimatedNumber = ({ value = 0, decimals = 0, duration = 900, className = "" }) => {
  const ref = useRef(null);
  const target = Number(value) || 0;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const format = (n) => n.toFixed(decimals);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || duration <= 0) {
      el.textContent = format(target);
      return;
    }

    let frame;
    const start = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      el.textContent = format(target * ease(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, decimals, duration]);

  return (
    <span ref={ref} className={`font-mono tabular ${className}`}>
      {target.toFixed(decimals)}
    </span>
  );
};

export default AnimatedNumber;
