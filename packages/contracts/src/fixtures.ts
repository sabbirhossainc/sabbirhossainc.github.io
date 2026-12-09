/**
 * Fixture VMs for theme stories and contract tests. Real content from the CV,
 * so a theme story looks like the live site.
 */
import type {
  AboutPageVM,
  ArticlesPageVM,
  AwardsPageVM,
  ComingSoonPageVM,
  CommunityPageVM,
  CoursePageVM,
  CoursesPageVM,
  LessonPageVM,
  PressPageVM,
  TalksPageVM,
  TalkVM,
  VideoVM,
  ArticleCardVM,
  ArticlePageVM,
  BlogPageVM,
  ContactPageVM,
  HomePageVM,
  NavVM,
  NotFoundVM,
  ProjectCardVM,
  ProjectPageVM,
  ProjectsPageVM,
  SearchPageVM,
  SeoVM,
  SiteSettingsVM,
  SocialLinkVM,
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
    noteLabel: null,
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
    noteLabel: "Wakes in up to a minute",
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
    noteLabel: null,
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

export const socialFixtures: SocialLinkVM[] = [
  { platform: "github", label: "GitHub", href: "https://github.com/sabbirhossainc" },
  { platform: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/sabbirhossainbio" },
];

const base = { site: siteFixture, nav: navFixture, seo: seoFixture };

const bodyHtml =
  '<h2 id="why">Why</h2><p>The old site rendered everything with JavaScript.</p>' +
  '<h3 id="numbers">Numbers</h3><p>Mobile performance was 70.</p>' +
  '<pre class="shiki"><code><span class="line">const x = 1;</span></code></pre>';
const toc = [
  { id: "why", text: "Why", depth: 2 as const },
  { id: "numbers", text: "Numbers", depth: 3 as const },
];

export const projectPageFixture: ProjectPageVM = {
  ...base,
  project: projectCardFixtures[0]!,
  bodyMd: "## Why\n\nThe old site rendered everything with JavaScript.",
  bodyHtml,
  toc,
  gallery: [],
  stars: 3,
  backHref: "/projects",
};

export const articlePageFixture: ArticlePageVM = {
  ...base,
  article: articleCardFixtures[0]!,
  bodyMd: "## Why",
  bodyHtml,
  toc,
  share: [
    {
      network: "linkedin",
      label: "LinkedIn",
      href: "https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fsabbirhossain.dev%2Fblog%2Fhello-world",
    },
    { network: "copy", label: "Copy link", href: "https://sabbirhossain.dev/blog/hello-world" },
  ],
  cover: null,
  fallback: false,
  backHref: "/blog",
  newer: null,
  older: null,
};

export const aboutPageFixture: AboutPageVM = {
  ...base,
  name: "Md. Sabbir Hossain",
  headline: "Full-stack Developer",
  avatar: null,
  bioHtml: "<p>I build web apps end to end with React, Next.js and NestJS.</p>",
  facts: [
    { label: "Based in", value: "Dhaka, Bangladesh" },
    { label: "Now", value: "Full Stack Developer at Techgeen" },
  ],
  knownFor: ["Cut a legacy front end's first load from 6–7 s to about 1 s."],
  links: socialFixtures,
  resume: null,
  contact: { label: "Contact", href: "/contact" },
};

export const projectsPageFixture: ProjectsPageVM = {
  ...base,
  featured: projectCardFixtures,
  archive: [
    {
      slug: "erp-solution",
      year: 2023,
      title: "ERP Management Dashboard",
      summary: "Dashboard for an ERP product.",
      stack: ["React", "Tailwind CSS"],
      href: null,
      liveUrl: "https://erp-master.netlify.app/",
      source: null,
      note: null,
      noteLabel: null,
    },
  ],
};

export const blogPageFixture: BlogPageVM = {
  ...base,
  posts: articleCardFixtures,
  tags: [{ label: "nextjs", href: "/blog?tag=nextjs" }],
  activeTag: null,
  rssHref: "/rss.xml",
  emptyNote: "First posts on the way. Follow along with RSS.",
};

export const contactPageFixture: ContactPageVM = {
  ...base,
  intro: "Have a role, a project or a question? Send a message and I'll reply by email.",
  links: socialFixtures,
  turnstileSiteKey: "1x00000000000000000000AA",
};

export const searchPageFixture: SearchPageVM = {
  ...base,
  query: "next",
  hits: [
    {
      kind: "project",
      title: "Dua & Raka'ah",
      snippet: "Duas for every moment of the day.",
      href: "/projects/dua-rakaah",
    },
  ],
  popular: [{ label: "Projects", href: "/projects" }],
};

export const notFoundFixture: NotFoundVM = {
  site: siteFixture,
  nav: navFixture,
  links: [
    { label: "Home", href: "/" },
    { label: "Projects", href: "/projects" },
  ],
};

// ---- growth pages (1.2.0). Sample content: the owner has none of these yet. ----

export const videoFixtures: VideoVM[] = [
  {
    id: "v1",
    title: "Sample: server actions in ten minutes",
    href: "https://www.youtube.com/watch?v=sample1",
    platform: "youtube",
    locale: "en",
    date: "5 Dec 2026",
  },
  {
    id: "v2",
    title: "নমুনা: রিঅ্যাক্ট দিয়ে শুরু",
    href: "https://www.youtube.com/watch?v=sample2",
    platform: "youtube",
    locale: "bn",
    date: "২৮ নভে, ২০২৬",
  },
];

export const talkFixtures: TalkVM[] = [
  {
    id: "t1",
    title: "Sample: fast front ends on slow phones",
    event: "Sample meetup, Dhaka",
    role: "Speaker",
    date: "14 Mar 2026",
    dateIso: "2026-03-14",
    year: "2026",
    href: null,
    slides: "https://example.com/slides",
    video: videoFixtures[0]!,
  },
];

const externalArticle: ArticleCardVM = {
  slug: "sample-external",
  title: "Sample: a guide on another publication",
  excerpt: "An article published on freeCodeCamp.",
  date: "1 Dec 2026",
  dateIso: "2026-12-01T00:00:00.000Z",
  readingMin: 8,
  tags: ["react"],
  href: "https://www.freecodecamp.org/news/sample/",
  external: { publisher: "freeCodeCamp" },
};

export const articlesPageFixture: ArticlesPageVM = {
  ...base,
  articles: [externalArticle],
  publishers: ["freeCodeCamp"],
};

export const talksPageFixture: TalksPageVM = {
  ...base,
  years: [{ year: "2026", talks: talkFixtures }],
  invite: { label: "Invite me to speak", href: "/contact" },
};

const courseCard = {
  slug: "next-basics",
  title: "Sample: Next.js basics",
  summary: "Build and deploy a small app with the App Router.",
  level: "Beginner",
  locale: "en" as const,
  languageLabel: "English",
  lessonCount: 2,
  href: "/courses/next-basics",
};

const lessons = [
  {
    slug: "setup",
    title: "Setup",
    href: "/courses/next-basics/setup",
    hasVideo: true,
    current: true,
  },
  {
    slug: "routing",
    title: "Routing",
    href: "/courses/next-basics/routing",
    hasVideo: false,
    current: false,
  },
];

export const coursesPageFixture: CoursesPageVM = {
  ...base,
  courses: [courseCard],
  videos: { en: [videoFixtures[0]!], bn: [videoFixtures[1]!] },
};

export const coursePageFixture: CoursePageVM = {
  ...base,
  course: courseCard,
  summaryHtml: "<p>Build and deploy a small app with the App Router.</p>",
  lessons: lessons.map((l) => ({ ...l, current: false })),
  start: { label: "Setup", href: "/courses/next-basics/setup" },
  backHref: "/courses",
};

export const lessonPageFixture: LessonPageVM = {
  ...base,
  course: { label: courseCard.title, href: courseCard.href },
  title: "Setup",
  bodyHtml: '<h2 id="install">Install</h2><p>Run <code>pnpm create next-app</code>.</p>',
  toc: [{ id: "install", text: "Install", depth: 2 }],
  video: videoFixtures[0]!,
  lessons,
  prev: null,
  next: { label: "Routing", href: "/courses/next-basics/routing" },
};

export const communityPageFixture: CommunityPageVM = {
  ...base,
  items: [
    {
      id: "c1",
      org: "Sample university club",
      role: "Mentor",
      kind: "mentor",
      kindLabel: "Mentoring",
      period: "Jan 2025 – Present",
      current: true,
      href: null,
    },
  ],
};

export const awardsPageFixture: AwardsPageVM = {
  ...base,
  awards: [
    {
      id: "a1",
      title: "UX/UI Design",
      issuer: "ICT Division",
      kind: "Certification",
      date: "Sep 2018",
      href: null,
    },
  ],
};

export const pressPageFixture: PressPageVM = {
  ...base,
  mentions: [
    {
      id: "p1",
      outlet: "Sample company blog",
      title: "Sample: meet the team",
      href: "https://example.com/press",
      date: "1 Feb 2026",
      locale: "en",
    },
  ],
};

export const comingSoonPageFixture: ComingSoonPageVM = {
  ...base,
  seo: { ...seoFixture, noindex: true },
  title: "Talks",
  message: "Talks and workshops will be listed here. Want one at your event? Get in touch.",
  rssHref: "/rss.xml",
  links: [
    { label: "Contact", href: "/contact" },
    { label: "Blog", href: "/blog" },
  ],
};
