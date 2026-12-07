import { useEffect } from "react";

// App-wide micro-interactions using event delegation, so pages don't need changes:
//  - ripple on primary (accent) and inverse (ink) buttons
//  - pointer-following glow on any element with the `card-lift` class
export default function useGlobalEffects() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    const onPointerDown = (e) => {
      if (reduce.matches) return;
      const btn = e.target.closest("button, a");
      if (!btn || btn.disabled) return;
      const cls = btn.className || "";
      if (typeof cls !== "string" || !/(^|\s)(bg-accent|bg-ink)(\s|$)/.test(cls)) return;

      btn.classList.add("ripple-host");
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const span = document.createElement("span");
      span.className = "ripple";
      span.style.width = span.style.height = `${size}px`;
      span.style.left = `${e.clientX - rect.left - size / 2}px`;
      span.style.top = `${e.clientY - rect.top - size / 2}px`;
      btn.appendChild(span);
      span.addEventListener("animationend", () => span.remove());
    };

    const onPointerMove = (e) => {
      const card = e.target.closest?.(".card-lift");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointermove", onPointerMove);
    };
  }, []);
}
