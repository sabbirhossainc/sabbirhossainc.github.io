/**
 * Seed content. Sources, in order of precedence: the owner's CV (received
 * 9 Dec 2026, D55), the owner's answers in the plan (D58–D61), the Phase 0
 * drafts in docs/content/phase-0-content.md, then the v1 site (tag v1-legacy).
 * No phone number and no private email anywhere (D56).
 *
 * Ids are stable so the seed is idempotent: rows that already exist are left
 * alone, so edits made in the admin are never overwritten.
 */

export const profile = {
  id: "profile",
  openToWork: true,
  en: {
    name: "Md. Sabbir Hossain",
    headline: "Full-stack Developer",
    stackLine: "React · Next.js · TypeScript · Node.js · NestJS",
    tagline: "I work from Dhaka and build whole web apps, from the interface to the database.",
    location: "Dhaka, Bangladesh",
    bioMd: [
      "I've built for the web since 2021: an internship first, then a junior developer role, and full-time product work since November 2024. React and Next.js on the front end, Node.js and NestJS on the back end, TypeScript throughout.",
      "At Techgeen I own both the front end and the back end of an internal PDF tools app. I build authenticated REST APIs, design relational and document databases, and set up Dockerized monorepos with CI/CD through staging.",
      "I use AI coding tools, and I review and test every line they produce.",
    ].join("\n\n"),
    knownFor: [
      "Cut a legacy front end's first load from 6–7 s to about 1 s (EBITANS).",
      "Own the front end and back end of an internal PDF tools app (Techgeen).",
      "Built Dua & Raka'ah in English and Bangla: offline, with synced bookmarks.",
    ],
  },
} as const;

export const socialLinks = [
  {
    id: "social_github",
    platform: "github",
    label: "GitHub",
    url: "https://github.com/sabbirhossainc",
  },
  {
    id: "social_linkedin",
    platform: "linkedin",
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/sabbirhossainbio",
  },
  {
    id: "social_facebook",
    platform: "facebook",
    label: "Facebook",
    url: "https://www.facebook.com/sabbirhossainf",
  },
  { id: "social_x", platform: "x", label: "X", url: "https://x.com/Sabbir_Tr" },
] as const;

type Kind = "job" | "internship" | "freelance" | "career_gap";
export interface ExperienceSeed {
  id: string;
  kind: Kind;
  start: string;
  end: string | null;
  en: { company?: string; role?: string; location?: string; bullets?: string[]; note?: string };
}

export const experience: ExperienceSeed[] = [
  {
    id: "exp_techgeen",
    kind: "job",
    start: "2026-01",
    end: null,
    en: {
      company: "Techgeen",
      role: "Full Stack Developer",
      location: "Dhaka",
      bullets: [
        "Own the front end and back end of an internal PDF tools app (company-owned and private: no repo or live link).",
        "Build Next.js and React interfaces for client products, with Redux and TanStack Query.",
        "Work in a shared monorepo with Docker and CI/CD through staging.",
      ],
    },
  },
  {
    id: "exp_ebitans",
    kind: "job",
    start: "2024-11",
    end: "2025-12",
    en: {
      company: "EBITANS",
      role: "Front-end Developer",
      location: "Dhaka",
      bullets: [
        "Cut the first load of a legacy front end from 6–7 s to about 1 s.",
        "Made components about 50% more reusable, saving the team 11+ hours a week.",
        "Turned Figma designs into React and Next.js pages; mentored newer developers.",
      ],
    },
  },
  {
    id: "exp_gap_2022",
    kind: "career_gap",
    start: "2022-05",
    end: "2024-10",
    en: { note: "Learning and personal projects" },
  },
  {
    id: "exp_beautysiaa",
    kind: "job",
    start: "2021-06", // owner's dates (D59); Phase 0 flagged a conflict with the old PDFs
    end: "2022-04",
    en: {
      company: "Beautysiaa Ltd.",
      role: "Junior Web Developer",
      location: "Dhaka",
      bullets: [
        "Built and maintained responsive WordPress sites with custom HTML, CSS and JavaScript.",
        "Fixed bugs and handled feature requests from the development manager and the product team.",
        "Gathered requirements from users and joined estimation sessions with the product team.",
      ],
    },
  },
  {
    id: "exp_expert_consortium",
    kind: "internship",
    start: "2021-03",
    end: "2021-05",
    en: {
      company: "Expert Consortium Ltd.",
      role: "Front-end Developer Intern",
      location: "Dhaka",
    },
  },
];

export const education = [
  {
    id: "edu_diu",
    kind: "degree",
    start: "2017-01",
    end: "2020-12",
    cgpa: "3.14",
    showCgpa: true,
    en: {
      org: "Daffodil International University",
      title: "BSc in Computer Science and Engineering",
      location: "Dhaka",
    },
  },
  {
    id: "edu_ict_uxui",
    kind: "certification",
    start: null,
    end: "2018-09",
    cgpa: null,
    showCgpa: false,
    en: { org: "ICT Division", title: "UX/UI Design", location: "" },
  },
  {
    id: "edu_bohubrihi",
    kind: "certification",
    start: null,
    end: "2020-01",
    cgpa: null,
    showCgpa: false,
    en: { org: "Bohubrihi", title: "Full Stack Web Development", location: "" },
  },
] as const;

export const skillGroups: ReadonlyArray<
  readonly [key: string, name: string, skills: readonly string[]]
> = [
  [
    "frontend",
    "Languages & Frontend",
    [
      "TypeScript",
      "JavaScript",
      "HTML",
      "CSS",
      "React",
      "Next.js",
      "Tailwind CSS",
      "shadcn/ui",
      "daisyUI",
      "Chart.js",
      "SSR",
      "SSG",
    ],
  ],
  [
    "backend",
    "Backend & Security",
    [
      "Node.js",
      "NestJS",
      "Express.js",
      "Next.js backend",
      "REST APIs",
      "Authentication",
      "JWT refresh tokens",
      "RBAC",
      "Request validation",
    ],
  ],
  [
    "databases",
    "Databases & ORMs",
    [
      "MongoDB",
      "PostgreSQL",
      "MySQL",
      "Prisma",
      "TypeORM",
      "Mongoose",
      "Schema design",
      "Indexing",
      "Query optimization",
      "Migrations",
    ],
  ],
  ["state", "State & Data", ["Redux", "Context API", "TanStack Query", "RTK Query"]],
  [
    "containers",
    "Containers & Monorepos",
    [
      "Docker",
      "Docker Compose",
      "Multi-stage builds",
      "pnpm workspaces",
      "Turborepo",
      "Shared packages",
      "Env configuration",
    ],
  ],
  [
    "cicd",
    "CI/CD & Cloud",
    [
      "GitHub Actions",
      "GitLab CI",
      "Docker image publishing",
      "Staging deployment",
      "AWS EC2",
      "Oracle Cloud (OCI) Compute",
    ],
  ],
  [
    "testing",
    "Testing & Practices",
    [
      "Jest",
      "React Testing Library",
      "Supertest",
      "Playwright",
      "TDD",
      "SOLID",
      "RESTful design",
      "Git",
      "CLI",
      "Postman",
      "Agile",
    ],
  ],
  ["ai", "AI-Assisted Development", ["Cursor", "Claude Code", "Codex", "GitHub Copilot"]],
];

export interface ProjectSeed {
  slug: string;
  title: string;
  summary: string;
  liveUrl?: string;
  sourceRepo?: string;
  repoPrivate?: boolean;
  featuredRank?: number;
  deployProvider?: "vercel" | "netlify" | "none";
  note?: string;
  visible?: boolean;
  /** v1 screenshot under img/ on tag v1-legacy; moved to media storage later. */
  v1Image?: string;
}

const GH = "sabbirhossainc";

export const projects: ProjectSeed[] = [
  // Featured five (D48), in rank order.
  {
    slug: "dua-rakaah",
    title: "Dua & Raka'ah",
    summary:
      "Duas from the Qur'an and Sunnah for every moment of the day, with prayer times, the Hijri date and recitations. English and Bangla, free, works offline; bookmarks sync after Google sign-in.",
    liveUrl: "https://dua-rakaah.netlify.app/",
    sourceRepo: `${GH}/dua-rakaah`,
    featuredRank: 1,
    deployProvider: "netlify",
  },
  {
    slug: "photo-booth",
    title: "Photo Booth",
    summary:
      "A full-stack, Threads-style photo-sharing app: post photos, like and reply with instant updates, notifications, share links with previews and password reset by email.",
    liveUrl: "https://photobooth-hub.netlify.app/",
    sourceRepo: `${GH}/photo-booth`,
    featuredRank: 2,
    deployProvider: "netlify",
    note: "The API sleeps when idle and may take up to a minute to wake.",
  },
  {
    slug: "cognition-x",
    title: "CognitionX",
    summary:
      "A conversational AI chat app: Google sign-in keeps conversations private, guests chat without saving, Markdown replies with highlighted code; Gemini is called only from the server.",
    liveUrl: "https://cognition-x.netlify.app/",
    sourceRepo: `${GH}/cognition-x`,
    featuredRank: 3,
    deployProvider: "netlify",
  },
  {
    slug: "ai-studio",
    title: "AI Studio",
    summary:
      "Generates images, speech and text from prompts through the Pollinations API, with presets, reproducible batches by seed and downloads kept in IndexedDB.",
    liveUrl: "https://ai-studio-pollinations.netlify.app/",
    sourceRepo: `${GH}/ai-studio-pollinations`,
    featuredRank: 4,
    deployProvider: "netlify",
  },
  {
    slug: "car-reservation-invoice",
    title: "Car Reservation & Invoice",
    summary:
      "An invoice builder with a car-rental reservation flow: optional charges, promo codes, a live total and an A4 invoice that prints or saves as PDF.",
    liveUrl: "https://reservation-invoice.netlify.app/",
    sourceRepo: `${GH}/reservation-invoice`,
    featuredRank: 5,
    deployProvider: "netlify",
  },
  // From the CV (D60).
  {
    slug: "commerzoo",
    title: "Commerzoo",
    summary:
      "Online store platform for Bangladeshi sellers: ready-made themes, bKash and Nagad payments, courier booking, COD fraud checks, English and Bangla.",
    liveUrl: "https://commerzoo.com/",
    repoPrivate: true,
  },
  // Archive from v1, merged with the CV (D61).
  {
    slug: "erp-management-dashboard",
    title: "ERP Management Dashboard",
    summary: "An ERP dashboard for managing a company's operations, built with Tailwind CSS.",
    liveUrl: "https://erp-master.netlify.app/",
    deployProvider: "netlify",
    v1Image: "img/erp-solution.png",
  },
  {
    slug: "flex-fast-physio",
    title: "Flex Fast Physio",
    summary:
      "A website for a UK physiotherapy practice, built with Next.js and Tailwind CSS, using SSR and SSG for SEO and Chart.js for metrics.",
    liveUrl: "https://physio-rehab-practice.netlify.app/",
    deployProvider: "netlify",
    v1Image: "img/physio-rehab-practice.png",
  },
  {
    slug: "e-commerce-app",
    title: "E-commerce App",
    summary: "Product browsing, details, cart and checkout. Built with React and Redux.",
    liveUrl: "https://main--real-shopping-cart.netlify.app/",
    deployProvider: "netlify",
    v1Image: "img/shopping-cart.png",
  },
  {
    slug: "blog-post",
    title: "Blog Post",
    summary:
      "A blog reader with filters, bookmarks and likes, backed by a JSON server. Built with React and Redux Toolkit.",
    liveUrl: "https://blog-post-olive.vercel.app/",
    deployProvider: "vercel",
    v1Image: "img/blog-post.png",
  },
  {
    slug: "book-store",
    title: "Book Store",
    summary:
      "A book store manager: add, edit and delete books against a JSON server. Built with React and Redux.",
    liveUrl: "https://book-store-manage.netlify.app/",
    deployProvider: "netlify",
    v1Image: "img/book-store.png",
  },
  {
    slug: "ems-dashboard",
    title: "EMS Dashboard",
    summary: "An employee management dashboard page, built with Next.js.",
    liveUrl: "https://dashboard-ems-two.vercel.app/dashboard/employee-management",
    deployProvider: "vercel",
    v1Image: "img/dashboard.png",
  },
  {
    slug: "flight-booking",
    title: "Flight Booking",
    summary: "A flight booking web app, built with React and Redux.",
    liveUrl: "https://main--flight-bookingapp.netlify.app/",
    deployProvider: "netlify",
    v1Image: "img/flight-booking.png",
  },
  {
    slug: "pti-restaurant",
    title: "Pti. Restaurant",
    summary: "A restaurant landing page, built with React.",
    liveUrl: "https://pti-restrurant-app.vercel.app/",
    deployProvider: "vercel",
    v1Image: "img/restrurant.png",
  },
  {
    slug: "photo-gallery",
    title: "Photo Gallery",
    summary: "An image search gallery on the Pixabay API, built with React and Tailwind CSS.",
    liveUrl: "https://gallerypull.netlify.app/",
    deployProvider: "netlify",
    v1Image: "img/gallery.png",
  },
  {
    slug: "kidas-school",
    title: "Kidas School",
    summary: "A website for a school for autistic children, built with React.",
    liveUrl: "https://kidas.netlify.app/",
    deployProvider: "netlify",
    v1Image: "img/kidas.png",
  },
  {
    slug: "los-angeles-mountains",
    title: "Los Angeles Mountains",
    summary: "A PSD-to-HTML conversion in hand-written HTML, CSS and JavaScript.",
    liveUrl: "https://losangelsmountain.netlify.app/",
    deployProvider: "netlify",
    v1Image: "img/losangeles.png",
  },
  {
    slug: "homefi",
    title: "Homefi",
    summary: "A Figma-to-HTML conversion in hand-written HTML, CSS and JavaScript.",
    liveUrl: "https://homefi-pointflow.netlify.app/",
    deployProvider: "netlify",
    v1Image: "img/homefi.png",
  },
  {
    // v1's own card; its link was "#". Kept hidden: v2 replaces it.
    slug: "portfolio-v1",
    title: "Portfolio Website (v1)",
    summary: "The first version of this site: custom elements and Tailwind CSS.",
    sourceRepo: `${GH}/sabbirhossainc.github.io`,
    visible: false,
    v1Image: "img/portfolio.png",
  },
];

/**
 * "Built with" chips per project, from the repos read on 9 Dec 2026 (plan:
 * Content). Stored as topics until the GitHub sync (Phase 9) adds real ones.
 */
export const projectStacks: Record<string, string[]> = {
  "dua-rakaah": ["Next.js 16", "React 19", "Tailwind 4", "SQLite", "Turso", "Auth.js", "Serwist"],
  "photo-booth": ["React 19", "Vite", "TanStack Query", "Express", "MongoDB", "Cloudinary"],
  "cognition-x": ["Next.js 16", "Better Auth", "MongoDB", "Gemini API", "Tailwind 4"],
  "ai-studio": ["React 19", "Vite 6", "Tailwind 4", "IndexedDB", "Pollinations API"],
  "car-reservation-invoice": ["React 18", "Vite 5", "Zustand", "Tailwind 3"],
  commerzoo: ["Next.js", "TypeScript", "shadcn/ui", "Docker", "CI/CD"],
  "erp-management-dashboard": ["React", "Tailwind CSS"],
  "flex-fast-physio": ["Next.js", "Chart.js", "Tailwind CSS"],
  "e-commerce-app": ["React", "Redux"],
};

/** Home sections in order (sumitsaha.me structure). Off ones stay hidden (D35). */
export const sections: ReadonlyArray<readonly [key: string, visible: boolean]> = [
  ["home.hero", true],
  ["home.known_for", true],
  ["home.profiles", true],
  ["home.about", true],
  ["home.experience", true],
  ["home.projects", true],
  ["home.posts", true],
  ["home.skills", true],
  ["home.education", true],
  ["home.contact", true],
  ["home.videos_en", false],
  ["home.videos_bn", false],
  ["home.articles", false],
  ["home.talks", false],
];

export const flags: ReadonlyArray<
  readonly [key: string, state: "hidden" | "preview" | "coming_soon" | "live"]
> = [
  ["page.about", "live"],
  ["page.projects", "live"],
  ["page.blog", "live"],
  ["page.contact", "live"],
  ["page.search", "live"],
  ["page.articles", "hidden"],
  ["page.talks", "hidden"],
  ["page.courses", "hidden"],
  ["page.community", "hidden"],
  ["page.awards", "hidden"],
  ["page.press", "hidden"],
  ["page.uses", "hidden"],
  ["locale.bn", "preview"],
];

export const settings: Record<string, unknown> = {
  "site.theme": "default",
  "theme.default": "system",
  "seo.defaults": {
    siteName: "Md. Sabbir Hossain",
    title: "Md. Sabbir Hossain · Full-stack Developer",
    description:
      "Full-stack developer in Dhaka building web apps with React, Next.js, TypeScript, Node.js and NestJS.",
    url: "https://sabbirhossain.dev",
  },
  "nav.order": ["about", "blog", "projects", "contact"],
  // Phone-free web edition, uploaded in the admin later (p0j, b7j).
  resume: { mediaId: null, version: 0, updatedOn: null },
};
