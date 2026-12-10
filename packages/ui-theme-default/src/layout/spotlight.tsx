"use client";

import { useEffect, useRef } from "react";

/**
 * Pointer spotlight (our own, not Magic UI): a 600px radial glow that follows
 * a fine pointer. Off for touch and under reduced motion.
 */
export function Spotlight() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const el = ref.current;
    if (!el || !fine.matches || calm.matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--spot-x", `${e.clientX}px`);
        el.style.setProperty("--spot-y", `${e.clientY}px`);
        el.style.opacity = "1";
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden
      data-testid="spotlight"
      className="pointer-events-none fixed inset-0 -z-10 opacity-0 transition-opacity duration-500"
      style={{
        background:
          "radial-gradient(600px at var(--spot-x, 50%) var(--spot-y, 0px), color-mix(in oklab, var(--primary) 12%, transparent), transparent 80%)",
      }}
    />
  );
}
