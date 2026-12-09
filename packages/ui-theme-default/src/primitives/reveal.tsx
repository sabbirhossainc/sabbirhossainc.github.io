"use client";

import { useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { BlurFade } from "@portfolio/ui/components/blur-fade";

type Props = {
  children: ReactNode;
  className?: string;
  /** Position in a staggered list. */ index?: number;
};

/**
 * Blur Fade once per block (plan: Motion rules): 8px rise, 6px blur, 0.4 s,
 * 0.04 s stagger, never replays. Under reduced motion it renders plainly.
 */
export function Reveal({ children, className, index = 0 }: Props) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <BlurFade
      inView
      direction="up"
      offset={8}
      blur="6px"
      duration={0.4}
      delay={index * 0.04}
      className={className}
    >
      {children}
    </BlurFade>
  );
}
