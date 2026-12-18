import type { Story } from "@ladle/react";
import { BrandLogo } from "../primitives/brand-logo";

/**
 * The SH monogram at header size and large. Switch Ladle's theme to see it on
 * the light and dark surfaces: the light tokens live on :root only, so a
 * nested light panel can't be shown beside a dark one.
 */
export const BrandLogoSizes: Story = () => (
  <div className="flex items-center gap-8 rounded-lg border bg-background p-8 text-foreground">
    <BrandLogo className="h-8 w-auto" />
    <BrandLogo className="h-40 w-auto" />
  </div>
);
