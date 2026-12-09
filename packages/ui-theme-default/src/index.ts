import { CONTRACTS_MAJOR } from "@portfolio/contracts";
import type { Theme } from "@portfolio/contracts/theme";
import { HomeLayout } from "./layout/home-layout";
import { SiteShell } from "./layout/site-shell";
import { AboutPage } from "./pages/about";
import { ArticlePage } from "./pages/article";
import { BlogPage } from "./pages/blog";
import { ComingSoonPage } from "./pages/coming-soon";
import { ContactPage } from "./pages/contact";
import { CoursePage, CoursesPage, LessonPage } from "./pages/courses";
import { ArticlesPage, AwardsPage, CommunityPage, PressPage, TalksPage } from "./pages/growth";
import { NotFoundPage } from "./pages/not-found";
import { ProjectPage } from "./pages/project";
import { ProjectsPage } from "./pages/projects";
import { SearchPage } from "./pages/search";
import { About } from "./sections/about";
import { Contact } from "./sections/contact";
import { Education } from "./sections/education";
import { Experience } from "./sections/experience";
import { FeaturedProjects } from "./sections/featured-projects";
import { ExternalArticles, LatestTalks, VideosBn, VideosEn } from "./sections/growth";
import { Hero } from "./sections/hero";
import { KnownFor } from "./sections/known-for";
import { LatestPosts } from "./sections/latest-posts";
import { Profiles } from "./sections/profiles";
import { Skills } from "./sections/skills";

/** The default public theme (D62): every section and page, built on contracts 1.x. */
export const defaultTheme = {
  id: "default",
  contracts: CONTRACTS_MAJOR,
  Layout: SiteShell,
  HomeLayout,
  sections: {
    hero: Hero,
    "known-for": KnownFor,
    profiles: Profiles,
    about: About,
    experience: Experience,
    "featured-projects": FeaturedProjects,
    "latest-posts": LatestPosts,
    skills: Skills,
    education: Education,
    contact: Contact,
    "videos-en": VideosEn,
    "videos-bn": VideosBn,
    "external-articles": ExternalArticles,
    "latest-talks": LatestTalks,
  },
  pages: {
    About: AboutPage,
    Projects: ProjectsPage,
    Project: ProjectPage,
    Blog: BlogPage,
    Article: ArticlePage,
    Contact: ContactPage,
    Search: SearchPage,
    NotFound: NotFoundPage,
    Articles: ArticlesPage,
    Talks: TalksPage,
    Courses: CoursesPage,
    Course: CoursePage,
    Lesson: LessonPage,
    Community: CommunityPage,
    Awards: AwardsPage,
    Press: PressPage,
    ComingSoon: ComingSoonPage,
  },
} satisfies Theme;
