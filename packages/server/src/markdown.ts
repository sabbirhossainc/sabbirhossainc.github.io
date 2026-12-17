import "server-only";
import rehypeShiki from "@shikijs/rehype";
import type { Element, Root } from "hast";
import { toString } from "hast-util-to-string";
import rehypeSanitize, { defaultSchema, type Options as SanitizeSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

export interface TocItem {
  id: string;
  text: string;
  depth: 2 | 3;
}

/** Keeps code-fence language classes through sanitising, so Shiki can read them. */
const schema: SanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [
      ...(defaultSchema.attributes?.code ?? []),
      ["className", /^language-[\w-]+$/] as [string, RegExp],
    ],
  },
};

/** Collects h2 and h3 (after rehype-slug gave them ids) for "On this page". */
function collectToc(out: TocItem[]) {
  return () => (tree: Root) => {
    const walk = (node: Root | Element) => {
      for (const child of node.children) {
        if (child.type !== "element") continue;
        if ((child.tagName === "h2" || child.tagName === "h3") && child.properties.id) {
          out.push({
            id: String(child.properties.id),
            text: toString(child),
            depth: child.tagName === "h2" ? 2 : 3,
          });
        }
        walk(child);
      }
    };
    walk(tree);
  };
}

/**
 * Markdown → safe HTML. Order matters: raw HTML is dropped by remark-rehype,
 * then the tree is sanitised; ids (rehype-slug) and Shiki's highlighting are
 * added after sanitising, since both are produced by us, not the author.
 */
export async function renderMarkdown(md: string): Promise<{ html: string; toc: TocItem[] }> {
  if (!md.trim()) return { html: "", toc: [] };
  const toc: TocItem[] = [];
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSanitize, schema)
    .use(rehypeSlug)
    .use(collectToc(toc))
    .use(rehypeShiki, {
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
      fallbackLanguage: "text",
    })
    .use(rehypeStringify)
    .process(md);
  return { html: String(file), toc };
}
