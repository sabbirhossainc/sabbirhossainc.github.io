import type { Story } from "@ladle/react";
import * as f from "@portfolio/contracts/fixtures";
import type { ContactResult } from "@portfolio/contracts";
import { AboutPage } from "../pages/about";
import { ArticlePage } from "../pages/article";
import { BlogPage } from "../pages/blog";
import { ContactPage } from "../pages/contact";
import { NotFoundPage } from "../pages/not-found";
import { ProjectPage } from "../pages/project";
import { ProjectsPage } from "../pages/projects";
import { SearchPage } from "../pages/search";
import { ComingSoonPage } from "../pages/coming-soon";
import { CoursePage, CoursesPage, LessonPage } from "../pages/courses";
import { ArticlesPage, AwardsPage, CommunityPage, PressPage, TalksPage } from "../pages/growth";

/** Each page from its fixture VM: the theme needs nothing but contracts. */
export const About: Story = () => <AboutPage vm={f.aboutPageFixture} />;
export const Projects: Story = () => <ProjectsPage vm={f.projectsPageFixture} />;
export const CaseStudy: Story = () => <ProjectPage vm={f.projectPageFixture} />;
export const Blog: Story = () => <BlogPage vm={f.blogPageFixture} />;
export const Article: Story = () => <ArticlePage vm={f.articlePageFixture} />;
export const Search: Story = () => <SearchPage vm={f.searchPageFixture} />;
export const NotFound: Story = () => <NotFoundPage vm={f.notFoundFixture} />;

const fakeSubmit = async (): Promise<ContactResult> => ({ ok: true, data: { received: true } });
export const Contact: Story = () => (
  <ContactPage vm={{ ...f.contactPageFixture, turnstileSiteKey: null }} action={fakeSubmit} />
);

// Growth pages (contracts 1.2.0), from sample fixtures.
export const Articles: Story = () => <ArticlesPage vm={f.articlesPageFixture} />;
export const Talks: Story = () => <TalksPage vm={f.talksPageFixture} />;
export const Courses: Story = () => <CoursesPage vm={f.coursesPageFixture} />;
export const Course: Story = () => <CoursePage vm={f.coursePageFixture} />;
export const Lesson: Story = () => <LessonPage vm={f.lessonPageFixture} />;
export const Community: Story = () => <CommunityPage vm={f.communityPageFixture} />;
export const Awards: Story = () => <AwardsPage vm={f.awardsPageFixture} />;
export const Press: Story = () => <PressPage vm={f.pressPageFixture} />;
export const ComingSoon: Story = () => <ComingSoonPage vm={f.comingSoonPageFixture} />;
