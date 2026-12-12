/**
 * "@portfolio/contracts/theme": the React-typed Theme interface, kept out of the
 * main entry so view models stay framework-free (D62).
 */
import type { ComponentType, ReactNode } from "react";
import type {
  AboutPageVM,
  ArticlePageVM,
  ArticlesPageVM,
  AwardsPageVM,
  BlogPageVM,
  ComingSoonPageVM,
  CommunityPageVM,
  CoursePageVM,
  CoursesPageVM,
  LessonPageVM,
  PressPageVM,
  TalksPageVM,
  CONTRACTS_MAJOR,
  ContactPageVM,
  ContactResult,
  Locale,
  NavVM,
  NotFoundVM,
  ProjectPageVM,
  ProjectsPageVM,
  SearchHitVM,
  SearchPageVM,
  SectionKey,
  SectionVMs,
  SiteSettingsVM,
} from "./index";

/**
 * Server actions handed to a theme as props. A theme never imports the app,
 * so interactive pieces receive these instead.
 */
export interface ThemeActions {
  /** ⌘K and search-as-you-type; debounce, one call at a time. */
  search: (query: string) => Promise<SearchHitVM[]>;
  /** The contact form; `useActionState` shape. */
  contact: (prev: ContactResult | null, form: FormData) => Promise<ContactResult>;
}

/**
 * Places the app fills with its own components, so a theme never imports the
 * app (1.3.0). A theme renders what it is given and may ignore a slot.
 */
export interface LayoutSlots {
  /** The language switcher, at the end of the header. */
  headerEnd?: ReactNode;
  /** A thin notice above the header, such as the "also in Bangla" hint. */
  banner?: ReactNode;
}

export interface LayoutProps {
  nav: NavVM;
  site: SiteSettingsVM;
  actions: Pick<ThemeActions, "search">;
  slots?: LayoutSlots;
  children: ReactNode;
}

/** The home page frame: `lead` sits in the sticky left column on desktop. */
export interface HomeLayoutProps {
  lead: ReactNode;
  /** In-page links for the sticky side column, from the sections actually rendered. */
  toc: { id: string; label: string }[];
  locale: Locale;
  children: ReactNode;
}

export type SectionComponent<K extends SectionKey> = ComponentType<{
  vm: SectionVMs[K];
  title: string | null;
  /** The page's language, for the interface text a section adds around its VM. */
  locale: Locale;
}>;

export interface ThemePages {
  About: ComponentType<{ vm: AboutPageVM }>;
  Projects: ComponentType<{ vm: ProjectsPageVM }>;
  Project: ComponentType<{ vm: ProjectPageVM }>;
  Blog: ComponentType<{ vm: BlogPageVM }>;
  Article: ComponentType<{ vm: ArticlePageVM }>;
  Contact: ComponentType<{ vm: ContactPageVM; action: ThemeActions["contact"] }>;
  Search: ComponentType<{ vm: SearchPageVM }>;
  NotFound: ComponentType<{ vm: NotFoundVM }>;
  // 1.2.0: growth pages, built and flagged off until there is content.
  Articles: ComponentType<{ vm: ArticlesPageVM }>;
  Talks: ComponentType<{ vm: TalksPageVM }>;
  Courses: ComponentType<{ vm: CoursesPageVM }>;
  Course: ComponentType<{ vm: CoursePageVM }>;
  Lesson: ComponentType<{ vm: LessonPageVM }>;
  Community: ComponentType<{ vm: CommunityPageVM }>;
  Awards: ComponentType<{ vm: AwardsPageVM }>;
  Press: ComponentType<{ vm: PressPageVM }>;
  ComingSoon: ComponentType<{ vm: ComingSoonPageVM }>;
}

export interface Theme {
  id: string;
  /** The contract major this theme was built against. */
  contracts: typeof CONTRACTS_MAJOR;
  Layout: ComponentType<LayoutProps>;
  HomeLayout: ComponentType<HomeLayoutProps>;
  /** Missing sections fall back to the default theme, or are skipped. */
  sections: { [K in SectionKey]?: SectionComponent<K> };
  /** Missing pages fall back to the default theme. */
  pages: Partial<ThemePages>;
}
