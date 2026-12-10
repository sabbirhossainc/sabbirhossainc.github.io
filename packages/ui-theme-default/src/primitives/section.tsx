import type { ComponentProps, ReactNode } from "react";
import { cn } from "@portfolio/ui/lib/utils";

/** Page width container: 1200px, 16px gutters on phones. */
export function Container({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("mx-auto w-full max-w-site px-4 sm:px-6 lg:px-8", className)} {...props} />
  );
}

/** Name and page titles: clamp(32px, 4.5vw, 44px) / 1.1, 700. */
export function PageTitle({ className, ...props }: ComponentProps<"h1">) {
  return (
    <h1
      className={cn(
        "font-heading text-[clamp(2rem,4.5vw,2.75rem)] leading-[1.1] font-bold tracking-[-0.02em]",
        className,
      )}
      {...props}
    />
  );
}

/** Section heading: 22 / 30, 600. */
export function SectionHeading({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      className={cn("font-heading text-[1.375rem] leading-[1.875rem] font-semibold", className)}
      {...props}
    />
  );
}

type SectionProps = Omit<ComponentProps<"section">, "title"> & {
  id: string;
  title?: ReactNode;
  /** Visually hide the heading but keep it for screen readers. */
  srOnlyTitle?: boolean;
};

/** A titled block with the section gap (64px phones, 96px desktop) and an anchor id. */
export function Section({ id, title, srOnlyTitle, className, children, ...props }: SectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={cn("scroll-mt-20 py-[calc(var(--section-gap)/2)]", className)}
      {...props}
    >
      {title ? (
        <SectionHeading id={headingId} className={cn("mb-6", srOnlyTitle && "sr-only")}>
          {title}
        </SectionHeading>
      ) : null}
      {children}
    </section>
  );
}

/** One reading column of 68ch for inner pages and articles. */
export function Prose({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("max-w-prose text-base leading-[1.8]", className)} {...props} />;
}
