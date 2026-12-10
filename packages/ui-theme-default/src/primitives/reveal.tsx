import type { CSSProperties, ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  /** Position in a staggered list. */ index?: number;
};

/**
 * Blur Fade once per block (plan: Motion rules): 8px rise, 6px blur, 0.4 s,
 * 0.04 s stagger, never replays. Pure CSS (see theme.css): the content is in
 * the HTML and visible before JavaScript runs, and reduced motion removes the
 * animation entirely.
 */
export function Reveal({ children, className, index = 0 }: Props) {
  return (
    <div
      className={className ? `reveal ${className}` : "reveal"}
      style={{ "--reveal-delay": `${(0.04 + index * 0.04).toFixed(2)}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}
