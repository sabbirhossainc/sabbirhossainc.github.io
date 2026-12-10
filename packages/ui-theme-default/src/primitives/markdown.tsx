import { cn } from "@portfolio/ui/lib/utils";

/**
 * Renders HTML the server already sanitised (rehype-sanitize) from Markdown.
 * Themes never receive raw, unsanitised HTML.
 */
export function RenderedHtml({ html, className }: { html: string; className?: string }) {
  return <div className={cn("prose-body", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
