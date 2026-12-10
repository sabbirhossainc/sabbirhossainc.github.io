/**
 * One small data set loaded into every adapter under test (in-memory, Drizzle,
 * a future Postgres), so the contract suite asserts the same facts on each.
 * Has Bangla rows for some items and not others, to test English fallback.
 */
import type {
  Education,
  Experience,
  Flag,
  Profile,
  ProjectBase,
  ProjectText,
  Section,
  SocialLink,
} from "../domain/entities";
import type {
  Award,
  CommunityRole,
  Course,
  Lesson,
  PressMention,
  Talk,
  Video,
} from "../domain/growth";
import type { Locale } from "../domain/locale";
import type { ArticleText, NewArticle } from "../ports/repositories";

type I18n<T> = Partial<Record<Locale, T & { visible?: boolean }>> & {
  en?: T & { visible?: boolean };
};

export interface Fixture {
  owner: { userId: string; sessionId: string; githubId: string; email: string };
  profile: Pick<Profile, "id" | "openToWork"> & {
    i18n: I18n<Omit<Profile, "id" | "openToWork" | "avatarId" | "resumeId">>;
  };
  socials: SocialLink[];
  experience: (Pick<Experience, "id" | "kind" | "start" | "end" | "url" | "visible" | "sort"> & {
    i18n: I18n<
      Pick<Experience, "company" | "role" | "location" | "summaryMd" | "bullets" | "note">
    >;
  })[];
  education: (Pick<
    Education,
    "id" | "kind" | "start" | "end" | "cgpa" | "showCgpa" | "url" | "visible" | "sort"
  > & {
    i18n: I18n<Pick<Education, "org" | "title" | "location">>;
  })[];
  skillGroups: {
    id: string;
    key: string;
    visible: boolean;
    sort: number;
    i18n: I18n<{ name: string }>;
    skills: { id: string; name: string; visible: boolean; sort: number }[];
  }[];
  projects: { base: Omit<ProjectBase, "lastSyncedAt">; i18n: I18n<ProjectText> }[];
  articles: {
    base: NewArticle & { id: string; visible: boolean; sort: number };
    i18n: I18n<ArticleText>;
    tags: string[];
  }[];
  flags: Flag[];
  sections: Section[];
  settings: Record<string, unknown>;
  growth: {
    videos: Video[];
    talks: Talk[];
    courses: Course[];
    lessons: Lesson[];
    awards: Award[];
    press: PressMention[];
    community: CommunityRole[];
  };
}

const NOW = new Date("2026-12-09T10:00:00.000Z");
export const FIXTURE_NOW = NOW;
const day = (n: number) => new Date(NOW.getTime() + n * 86_400_000);

const projectBase = (
  id: string,
  slug: string,
  over: Partial<Omit<ProjectBase, "lastSyncedAt">> = {},
): Omit<ProjectBase, "lastSyncedAt"> => ({
  id,
  slug,
  year: 2025,
  liveUrl: `https://${slug}.netlify.app/`,
  sourceUrl: `https://github.com/sabbirhossainc/${slug}`,
  repoPrivate: false,
  origin: "github",
  coverId: null,
  featuredRank: null,
  status: "published",
  sourceRepo: `sabbirhossainc/${slug}`,
  repoId: null,
  homepageUrl: null,
  stars: 0,
  languages: { TypeScript: 100 },
  topics: [],
  readmeMd: null,
  readmeEtag: null,
  lockedFields: [],
  syncEnabled: true,
  deployProvider: "netlify",
  deployUrl: null,
  deployProjectId: null,
  deployState: null,
  lastDeployedAt: null,
  visible: true,
  sort: 0,
  ...over,
});

const text = (title: string, summary = `${title} summary`): ProjectText => ({
  title,
  summary,
  bodyMd: "",
  note: "",
  visible: true,
});

const art = (over: Partial<ArticleText> & { title: string }): ArticleText => ({
  excerpt: "",
  bodyMd: "Body text",
  status: "published",
  publishedAt: day(-3),
  readingMin: 1,
  visible: true,
  ...over,
});

export const fixture: Fixture = {
  owner: {
    userId: "usr_owner",
    sessionId: "ses_owner",
    githubId: "1234567",
    email: "owner@example.com",
  },
  profile: {
    id: "profile",
    openToWork: true,
    i18n: {
      en: {
        name: "Md. Sabbir Hossain",
        headline: "Full-stack Developer",
        stackLine: "React · Next.js",
        tagline: "Builds web apps",
        bioMd: "About me",
        location: "Dhaka",
        knownFor: ["Fast front ends"],
      },
      bn: {
        name: "মো. সাব্বির হোসেন",
        headline: "ফুল-স্ট্যাক ডেভেলপার",
        stackLine: "React · Next.js",
        tagline: "ওয়েব অ্যাপ বানাই",
        bioMd: "আমার কথা",
        location: "ঢাকা",
        knownFor: [],
      },
    },
  },
  socials: [
    {
      id: "soc_gh",
      platform: "github",
      label: "GitHub",
      url: "https://github.com/sabbirhossainc",
      visible: true,
      sort: 0,
    },
    {
      id: "soc_x",
      platform: "x",
      label: "X",
      url: "https://x.com/Sabbir_Tr",
      visible: false,
      sort: 1,
    },
    {
      id: "soc_li",
      platform: "linkedin",
      label: "LinkedIn",
      url: "https://linkedin.com/in/sabbirhossainbio",
      visible: true,
      sort: 2,
    },
  ],
  experience: [
    {
      id: "exp_b",
      kind: "job",
      start: "2024-11",
      end: "2025-12",
      url: null,
      visible: true,
      sort: 1,
      i18n: {
        en: {
          company: "EBITANS",
          role: "Front-end Developer",
          location: "Dhaka",
          summaryMd: "",
          bullets: ["Cut load"],
          note: "",
        },
      },
    },
    {
      id: "exp_a",
      kind: "job",
      start: "2026-01",
      end: null,
      url: null,
      visible: true,
      sort: 0,
      i18n: {
        en: {
          company: "Techgeen",
          role: "Full Stack Developer",
          location: "Dhaka",
          summaryMd: "",
          bullets: [],
          note: "",
        },
        bn: {
          company: "টেকজিন",
          role: "ফুল স্ট্যাক ডেভেলপার",
          location: "ঢাকা",
          summaryMd: "",
          bullets: [],
          note: "",
        },
      },
    },
    {
      id: "exp_gap",
      kind: "career_gap",
      start: "2022-05",
      end: "2024-10",
      url: null,
      visible: false,
      sort: 2,
      i18n: {
        en: {
          company: null,
          role: null,
          location: "",
          summaryMd: "",
          bullets: [],
          note: "Learning",
        },
      },
    },
  ],
  education: [
    {
      id: "edu_diu",
      kind: "degree",
      start: "2017-01",
      end: "2020-12",
      cgpa: "3.14",
      showCgpa: false,
      url: null,
      visible: true,
      sort: 0,
      i18n: { en: { org: "DIU", title: "BSc in CSE", location: "Dhaka" } },
    },
  ],
  skillGroups: [
    {
      id: "sg_b",
      key: "backend",
      visible: true,
      sort: 1,
      i18n: { en: { name: "Backend" } },
      skills: [{ id: "sk_node", name: "Node.js", visible: true, sort: 0 }],
    },
    {
      id: "sg_a",
      key: "frontend",
      visible: true,
      sort: 0,
      i18n: { en: { name: "Frontend" }, bn: { name: "ফ্রন্টএন্ড" } },
      skills: [
        { id: "sk_next", name: "Next.js", visible: true, sort: 1 },
        { id: "sk_react", name: "React", visible: true, sort: 0 },
        { id: "sk_jq", name: "jQuery", visible: false, sort: 2 },
      ],
    },
    {
      id: "sg_hidden",
      key: "old",
      visible: false,
      sort: 2,
      i18n: { en: { name: "Old" } },
      skills: [],
    },
  ],
  projects: [
    {
      base: projectBase("prj_dua", "dua-rakaah", { featuredRank: 1, sort: 0 }),
      i18n: { en: text("Dua & Raka'ah"), bn: text("দোয়া ও রাকাআত") },
    },
    {
      base: projectBase("prj_photo", "photo-booth", { featuredRank: 2, sort: 1 }),
      i18n: { en: { ...text("Photo Booth"), note: "Wakes in a minute" } },
    },
    {
      base: projectBase("prj_cx", "cognition-x", { featuredRank: 3, sort: 2, topics: ["ai"] }),
      i18n: { en: text("CognitionX", "AI chat app") },
    },
    {
      base: projectBase("prj_hidden", "hidden-one", { featuredRank: 4, visible: false, sort: 3 }),
      i18n: { en: text("Hidden") },
    },
    {
      base: projectBase("prj_draft", "draft-one", { status: "draft", sort: 4 }),
      i18n: { en: text("Draft") },
    },
    {
      base: projectBase("prj_cz", "commerzoo", {
        origin: "manual",
        repoPrivate: true,
        sourceUrl: null,
        sourceRepo: null,
        syncEnabled: false,
        sort: 5,
      }),
      i18n: { en: text("Commerzoo", "Online store platform") },
    },
  ],
  articles: [
    {
      base: {
        id: "art_old",
        slug: "older-post",
        source: "own",
        publisher: null,
        externalUrl: null,
        coverId: null,
        visible: true,
        sort: 0,
      },
      i18n: {
        en: art({ title: "Older post", publishedAt: day(-10) }),
        bn: art({ title: "পুরোনো লেখা", publishedAt: day(-9) }),
      },
      tags: ["nextjs"],
    },
    {
      base: {
        id: "art_new",
        slug: "newer-post",
        source: "own",
        publisher: null,
        externalUrl: null,
        coverId: null,
        visible: true,
        sort: 0,
      },
      i18n: { en: art({ title: "Newer post", publishedAt: day(-1) }) },
      tags: ["react", "nextjs"],
    },
    {
      base: {
        id: "art_draft",
        slug: "draft-post",
        source: "own",
        publisher: null,
        externalUrl: null,
        coverId: null,
        visible: true,
        sort: 0,
      },
      i18n: { en: art({ title: "Draft post", status: "draft", publishedAt: null }) },
      tags: [],
    },
    {
      base: {
        id: "art_sched",
        slug: "scheduled-post",
        source: "own",
        publisher: null,
        externalUrl: null,
        coverId: null,
        visible: true,
        sort: 0,
      },
      i18n: { en: art({ title: "Scheduled post", status: "scheduled", publishedAt: day(2) }) },
      tags: [],
    },
    {
      base: {
        id: "art_due",
        slug: "due-post",
        source: "own",
        publisher: null,
        externalUrl: null,
        coverId: null,
        visible: true,
        sort: 0,
      },
      i18n: { en: art({ title: "Due post", status: "scheduled", publishedAt: day(-0.01) }) },
      tags: [],
    },
    {
      base: {
        id: "art_bn",
        slug: "bangla-only",
        source: "own",
        publisher: null,
        externalUrl: null,
        coverId: null,
        visible: true,
        sort: 0,
      },
      i18n: { bn: art({ title: "শুধু বাংলা", publishedAt: day(-2) }) },
      tags: [],
    },
  ],
  flags: [
    { key: "page.blog", state: "live", note: "" },
    { key: "page.courses", state: "hidden", note: "" },
    { key: "locale.bn", state: "preview", note: "" },
  ],
  sections: [
    { key: "home.projects", page: "/", titleOverride: null, visible: true, sort: 2 },
    { key: "home.hero", page: "/", titleOverride: null, visible: true, sort: 0 },
    { key: "home.talks", page: "/", titleOverride: null, visible: false, sort: 3 },
    { key: "home.about", page: "/", titleOverride: "About me", visible: true, sort: 1 },
    { key: "about.facts", page: "/about", titleOverride: null, visible: true, sort: 0 },
  ],
  settings: { "site.theme": "default", "nav.order": ["about", "blog"] },
  growth: {
    videos: [
      {
        id: "vid_en1",
        title: "Server actions in 10 minutes",
        url: "https://youtu.be/en1",
        platform: "youtube",
        locale: "en",
        publishedAt: day(-20),
        visible: true,
        sort: 0,
      },
      {
        id: "vid_en2",
        title: "Caching in Next.js 16",
        url: "https://youtu.be/en2",
        platform: "youtube",
        locale: "en",
        publishedAt: day(-5),
        visible: true,
        sort: 1,
      },
      {
        id: "vid_bn1",
        title: "রিঅ্যাক্ট শুরু",
        url: "https://youtu.be/bn1",
        platform: "youtube",
        locale: "bn",
        publishedAt: day(-10),
        visible: true,
        sort: 0,
      },
      {
        id: "vid_hid",
        title: "Hidden video",
        url: "https://youtu.be/h",
        platform: "youtube",
        locale: "en",
        publishedAt: day(-1),
        visible: false,
        sort: 2,
      },
    ],
    talks: [
      {
        id: "tlk_1",
        title: "Fast front ends",
        event: "DIU Tech Club",
        role: "speaker",
        date: "2026-03-14",
        url: null,
        slidesUrl: "https://example.com/slides",
        videoId: "vid_en1",
        visible: true,
        sort: 0,
      },
      {
        id: "tlk_2",
        title: "Monorepos for one",
        event: "Dhaka JS",
        role: "speaker",
        date: "2026-10-02",
        url: "https://example.com/t2",
        slidesUrl: null,
        videoId: null,
        visible: true,
        sort: 1,
      },
      {
        id: "tlk_hid",
        title: "Draft talk",
        event: "Nowhere",
        role: "speaker",
        date: "2026-12-01",
        url: null,
        slidesUrl: null,
        videoId: null,
        visible: false,
        sort: 2,
      },
    ],
    courses: [
      {
        id: "crs_1",
        slug: "next-basics",
        title: "Next.js basics",
        summaryMd: "Learn **Next.js**.",
        level: "beginner",
        locale: "en",
        status: "published",
        visible: true,
        sort: 1,
      },
      {
        id: "crs_draft",
        slug: "draft-course",
        title: "Draft course",
        summaryMd: "",
        level: "beginner",
        locale: "en",
        status: "draft",
        visible: true,
        sort: 0,
      },
    ],
    lessons: [
      {
        id: "les_2",
        courseId: "crs_1",
        slug: "routing",
        title: "Routing",
        bodyMd: "## Routes",
        videoId: null,
        visible: true,
        sort: 1,
      },
      {
        id: "les_1",
        courseId: "crs_1",
        slug: "setup",
        title: "Setup",
        bodyMd: "## Install",
        videoId: "vid_en2",
        visible: true,
        sort: 0,
      },
      {
        id: "les_hid",
        courseId: "crs_1",
        slug: "hidden",
        title: "Hidden lesson",
        bodyMd: "",
        videoId: null,
        visible: false,
        sort: 2,
      },
    ],
    awards: [
      {
        id: "awd_1",
        title: "UX/UI Design",
        issuer: "ICT Division",
        date: "2018-09",
        kind: "certification",
        url: null,
        visible: true,
        sort: 0,
      },
      {
        id: "awd_2",
        title: "Hackathon runner-up",
        issuer: "DIU",
        date: "2019-05",
        kind: "award",
        url: "https://example.com/a",
        visible: true,
        sort: 1,
      },
    ],
    press: [
      {
        id: "prs_1",
        outlet: "Techgeen blog",
        title: "Meet the team",
        url: "https://example.com/p1",
        date: "2026-02-01",
        locale: "en",
        visible: true,
        sort: 0,
      },
      {
        id: "prs_hid",
        outlet: "Hidden",
        title: "Hidden",
        url: "https://example.com/h",
        date: "2026-03-01",
        locale: "en",
        visible: false,
        sort: 1,
      },
    ],
    community: [
      {
        id: "com_1",
        org: "freeCodeCamp",
        role: "Contributor",
        kind: "contribution",
        start: "2024-01",
        end: "2024-06",
        url: null,
        visible: true,
        sort: 0,
      },
      {
        id: "com_2",
        org: "DIU CSE Club",
        role: "Mentor",
        kind: "mentor",
        start: "2025-01",
        end: null,
        url: null,
        visible: true,
        sort: 1,
      },
    ],
  },
};
