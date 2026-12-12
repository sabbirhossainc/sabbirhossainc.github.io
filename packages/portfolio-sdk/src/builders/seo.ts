import type { Locale } from "../domain/locale";

export interface SeoDefaults {
  siteName: string;
  title: string;
  description: string;
  url: string; // "https://sabbirhossain.dev"
}

export interface SeoMeta {
  title: string;
  description: string;
  canonical: string;
  alternates: Record<string, string>;
  openGraph: { type: "website" | "article" | "profile"; image: string | null; locale: string };
  noindex: boolean;
  jsonLd: Record<string, unknown>[];
}

const OG_LOCALE: Record<Locale, string> = { en: "en_US", bn: "bn_BD" };
const prefix = (l: Locale) => (l === "en" ? "" : `/${l}`);

/**
 * Builds metadata, Open Graph and JSON-LD for a page. English lives at "/",
 * Bangla at "/bn" (D44). hreflang alternates are listed only for locales that
 * really have the page, plus x-default.
 */
export class SeoBuilder {
  private m: {
    title?: string;
    description?: string;
    path: string;
    locale: Locale;
    translated: Locale[];
    type: SeoMeta["openGraph"]["type"];
    image: string | null;
    defaultImage: string | null;
    noindex: boolean;
    jsonLd: Record<string, unknown>[];
  } = {
    path: "/",
    locale: "en",
    translated: ["en"],
    type: "website",
    image: null,
    defaultImage: null,
    noindex: false,
    jsonLd: [],
  };

  constructor(private defaults: SeoDefaults) {}

  title(t: string) {
    this.m.title = t;
    return this;
  }
  description(d: string) {
    this.m.description = d.length > 160 ? `${d.slice(0, 157).trimEnd()}…` : d;
    return this;
  }
  /** Path without the locale prefix, e.g. "/projects/dua-rakaah". */
  path(p: string) {
    this.m.path = p.startsWith("/") ? p : `/${p}`;
    return this;
  }
  locale(l: Locale, translated: Locale[] = [l]) {
    this.m.locale = l;
    this.m.translated = translated.includes("en") ? translated : ["en", ...translated];
    return this;
  }
  type(t: SeoMeta["openGraph"]["type"]) {
    this.m.type = t;
    return this;
  }
  image(url: string | null) {
    this.m.image = url ? this.abs(url) : null;
    return this;
  }
  /** The site's share image (the profile photo), used when the page sets no image of its own. */
  defaultImage(url: string | null) {
    this.m.defaultImage = url ? this.abs(url) : null;
    return this;
  }
  /** Coming-soon pages, search and English fallbacks inside /bn. */
  noindex(v = true) {
    this.m.noindex = v;
    return this;
  }
  person(p: { name: string; jobTitle: string; sameAs: string[]; worksFor?: string | null }) {
    this.m.jsonLd.push({
      "@context": "https://schema.org",
      "@type": "Person",
      name: p.name,
      jobTitle: p.jobTitle,
      url: this.defaults.url,
      sameAs: p.sameAs,
      ...(p.worksFor ? { worksFor: { "@type": "Organization", name: p.worksFor } } : {}),
    });
    return this;
  }
  article(a: { headline: string; datePublished: Date; dateModified?: Date; author: string }) {
    this.m.type = "article";
    this.m.jsonLd.push({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: a.headline,
      datePublished: a.datePublished.toISOString(),
      dateModified: (a.dateModified ?? a.datePublished).toISOString(),
      author: { "@type": "Person", name: a.author, url: this.defaults.url },
      inLanguage: this.m.locale,
      mainEntityOfPage: this.url(this.m.locale),
    });
    return this;
  }

  private abs(u: string) {
    return /^https?:\/\//.test(u) ? u : `${this.defaults.url.replace(/\/$/, "")}${u}`;
  }
  private url(l: Locale) {
    const p = this.m.path === "/" ? "" : this.m.path;
    return this.abs(`${prefix(l)}${p}` || "/");
  }

  build(): SeoMeta {
    const title = this.m.title
      ? this.m.title === this.defaults.siteName
        ? this.defaults.title
        : `${this.m.title} · ${this.defaults.siteName}`
      : this.defaults.title;
    const alternates: Record<string, string> = {};
    for (const l of this.m.translated) alternates[l] = this.url(l);
    alternates["x-default"] = this.url("en");
    return {
      title,
      description: this.m.description ?? this.defaults.description,
      canonical: this.url(this.m.locale),
      alternates,
      openGraph: {
        type: this.m.type,
        image: this.m.image ?? this.m.defaultImage,
        locale: OG_LOCALE[this.m.locale],
      },
      noindex: this.m.noindex,
      jsonLd: this.m.jsonLd,
    };
  }
}
