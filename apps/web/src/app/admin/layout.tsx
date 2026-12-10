import type { Metadata } from "next";
import { Document } from "@/components/providers/document";

export const metadata: Metadata = {
  metadataBase: new URL("https://sabbirhossain.dev"),
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

/**
 * The admin is its own root layout, English only, outside [locale]. It is part
 * of the system, not a theme (D62): plain shadcn/ui, no motion.
 */
export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <Document lang="en">
      <div className="flex min-h-full flex-1 flex-col bg-background text-foreground">
        {children}
      </div>
    </Document>
  );
}
