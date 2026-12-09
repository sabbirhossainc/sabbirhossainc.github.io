import type { Locale } from "../domain/locale";
import { SearchInput } from "../schemas";
import type { ArticleService } from "./article";
import type { ProjectService } from "./project";

export interface SearchHit {
  kind: "project" | "article";
  slug: string;
  title: string;
  snippet: string;
  score: number;
}

const norm = (s: string) => s.toLocaleLowerCase().normalize("NFKC");

/**
 * Searches published, visible content only, through the public services, so
 * visibility rules can't be bypassed. The data set is small (tens of rows);
 * an FTS5 adapter can replace this behind the same method later.
 */
export class SearchService {
  constructor(private d: { projects: ProjectService; articles: ArticleService }) {}

  async search(raw: { q: string; locale: Locale; limit?: number }): Promise<SearchHit[]> {
    const v = SearchInput.parse(raw);
    const terms = norm(v.q).split(/\s+/).filter(Boolean);
    const score = (title: string, body: string) => {
      const t = norm(title);
      const b = norm(body);
      let s = 0;
      for (const term of terms) {
        if (t.includes(term)) s += 3;
        else if (b.includes(term)) s += 1;
        else return 0; // every term must match somewhere
      }
      return s;
    };

    const [projects, articles] = await Promise.all([
      this.d.projects.list(v.locale),
      this.d.articles.list(v.locale, { limit: 50 }),
    ]);
    const hits: SearchHit[] = [
      ...projects.map((p) => ({
        kind: "project" as const,
        slug: p.slug,
        title: p.title,
        snippet: p.summary,
        score: score(
          p.title,
          `${p.summary} ${p.topics.join(" ")} ${Object.keys(p.languages).join(" ")}`,
        ),
      })),
      ...articles.items.map((a) => ({
        kind: "article" as const,
        slug: a.slug,
        title: a.title,
        snippet: a.excerpt,
        score: score(a.title, `${a.excerpt} ${a.tags.join(" ")}`),
      })),
    ];
    return hits
      .filter((h) => h.score > 0)
      .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
      .slice(0, v.limit);
  }
}
