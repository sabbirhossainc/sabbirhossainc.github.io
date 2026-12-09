/**
 * Fixture VMs for theme stories and contract tests. Real content from the CV,
 * so a theme story looks like the live site.
 */
import type {
  ArticleCardVM,
  HomePageVM,
  NavVM,
  ProjectCardVM,
  SeoVM,
  SiteSettingsVM,
} from "./index";

export const siteFixture: SiteSettingsVM = {
  siteName: "Md. Sabbir Hossain",
  locale: "en",
  locales: ["en"],
  theme: "default",
  colorScheme: "system",
  year: 2026,
};

export const navFixture: NavVM = {
  primary: [
    { key: "about", label: "About", href: "/about", preview: false },
    { key: "blog", label: "Blog", href: "/blog", preview: false },
    { key: "projects", label: "Projects", href: "/projects", preview: false },
    { key: "contact", label: "Contact", href: "/contact", preview: false },
  ],
  more: [],
  footer: [{ key: "rss", label: "RSS", href: "/rss.xml", preview: false }],
};

export const seoFixture: SeoVM = {
  title: "Md. Sabbir Hossain · Full-stack Developer",
  description: "Full-stack developer in Dhaka building web apps with React, Next.js and NestJS.",
  canonical: "https://sabbirhossain.dev/",
  alternates: { en: "https://sabbirhossain.dev/" },
  openGraph: { type: "profile", image: null, locale: "en_US" },
  noindex: false,
  jsonLd: [{ "@context": "https://schema.org", "@type": "Person", name: "Md. Sabbir Hossain" }],
};

export const projectCardFixtures: ProjectCardVM[] = [
  {
    slug: "dua-rakaah",
    title: "Dua & Raka'ah",
    summary: "Duas for every moment of the day, with prayer times, in English and Bangla.",
    stack: ["Next.js", "SQLite", "Turso"],
    cover: null,
    liveUrl: "https://dua-rakaah.netlify.app/",
    source: { kind: "public", url: "https://github.com/sabbirhossainc/dua-rakaah" },
    size: "large",
    note: null,
    href: "/projects/dua-rakaah",
    year: 2026,
  },
  {
    slug: "photo-booth",
    title: "Photo Booth",
    summary: "A full-stack, Threads-style photo-sharing app.",
    stack: ["React", "Express", "MongoDB"],
    cover: null,
    liveUrl: "https://photobooth-hub.netlify.app/",
    source: { kind: "public", url: "https://github.com/sabbirhossainc/photo-booth" },
    size: "large",
    note: "The API may take up to a minute to wake.",
    href: "/projects/photo-booth",
    year: 2025,
  },
  {
    slug: "commerzoo",
    title: "Commerzoo",
    summary: "Online store platform for Bangladeshi sellers.",
    stack: ["Next.js", "TypeScript", "shadcn/ui"],
    cover: null,
    liveUrl: "https://commerzoo.com/",
    source: { kind: "private" },
    size: "small",
    note: null,
    href: "/projects/commerzoo",
    year: 2026,
  },
];

export const articleCardFixtures: ArticleCardVM[] = [
  {
    slug: "hello-world",
    title: "Rebuilding my portfolio as a full-stack app",
    excerpt: "Why the site moved from custom elements to Next.js, SQLite and a typed SDK.",
    date: "9 Dec 2026",
    dateIso: "2026-12-09T00:00:00.000Z",
    readingMin: 6,
    tags: ["nextjs"],
    href: "/blog/hello-world",
    external: null,
  },
];

export const homePageFixture: HomePageVM = {
  site: siteFixture,
  nav: navFixture,
  seo: seoFixture,
  sections: [
    {
      key: "hero",
      title: null,
      vm: {
        name: "Md. Sabbir Hossain",
        headline: "Full-stack Developer",
        company: "Techgeen",
        stackLine: "React · Next.js · TypeScript · Node.js · NestJS",
        tagline: "I build web apps end to end.",
        location: "Dhaka, Bangladesh",
        openToWork: true,
        avatar: null,
        resume: { label: "Résumé", href: "/pdf/sabbir_hossain_resume.pdf" },
        contact: { label: "Contact", href: "/contact" },
      },
    },
    {
      key: "known-for",
      title: "Known for",
      vm: { items: ["Cut a legacy front end's first load from 6–7 s to about 1 s."] },
    },
    {
      key: "experience",
      title: "Experience",
      vm: [
        {
          id: "exp_techgeen",
          kind: "job",
          period: "Jan 2026 – Present",
          current: true,
          company: "Techgeen",
          role: "Full Stack Developer",
          location: "Dhaka",
          bullets: ["Owns the front end and back end of an internal PDF tools app."],
          note: null,
          url: null,
          logo: null,
        },
        {
          id: "exp_gap",
          kind: "career_gap",
          period: "May 2022 – Oct 2024",
          current: false,
          company: null,
          role: null,
          location: "",
          bullets: [],
          note: "Learning and personal projects",
          url: null,
          logo: null,
        },
      ],
    },
    { key: "featured-projects", title: "Featured projects", vm: projectCardFixtures },
    { key: "latest-posts", title: "Latest posts", vm: articleCardFixtures },
    {
      key: "skills",
      title: "Skills",
      vm: [
        { id: "sg_lang", name: "Languages & Frontend", skills: ["TypeScript", "React", "Next.js"] },
      ],
    },
    {
      key: "education",
      title: "Education",
      vm: [
        {
          id: "edu_diu",
          kind: "degree",
          title: "BSc in Computer Science and Engineering",
          org: "Daffodil International University",
          period: "2017 – 2020",
          cgpa: "3.14",
          url: null,
        },
      ],
    },
  ],
};
