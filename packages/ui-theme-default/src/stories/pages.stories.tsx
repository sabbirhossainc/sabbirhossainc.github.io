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
