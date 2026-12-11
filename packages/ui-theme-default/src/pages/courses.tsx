import type {
  CoursePageVM,
  CoursesPageVM,
  LessonLinkVM,
  LessonPageVM,
  Locale,
} from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@portfolio/ui/components/tabs";
import { cn } from "@portfolio/ui/lib/utils";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import Link from "next/link";
import { OutLink, VideoList } from "../primitives/lists";
import { RenderedHtml } from "../primitives/markdown";
import { PageFrame, Toc } from "../primitives/page";
import { Reveal } from "../primitives/reveal";
import { SectionHeading } from "../primitives/section";
import { num, ui } from "../strings";

export function CoursesPage({ vm }: { vm: CoursesPageVM }) {
  const locale = vm.site.locale;
  const t = ui(locale);
  const hasVideos = vm.videos.en.length + vm.videos.bn.length > 0;
  return (
    <PageFrame title={t.courses} lede={t.coursesLede} wide>
      {vm.courses.length ? (
        <Reveal>
          <ul className="grid gap-4 sm:grid-cols-2">
            {vm.courses.map((c) => (
              <li key={c.slug} lang={c.locale}>
                <Link
                  href={c.href}
                  className="glass-card flex h-full flex-col gap-2 rounded-xl border p-5 transition-colors hover:border-primary"
                >
                  <div className="flex gap-2">
                    <Badge variant="outline">{c.level}</Badge>
                    <Badge variant="outline">{c.languageLabel}</Badge>
                  </div>
                  <h2 className="font-heading text-base font-semibold leading-6">{c.title}</h2>
                  <p className="text-sm text-muted-foreground">{c.summary}</p>
                  <p className="mt-auto text-xs text-muted-foreground">
                    {t.lessonCount(c.lessonCount, num(locale, c.lessonCount))}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      ) : null}
      {hasVideos ? (
        <section aria-labelledby="videos-heading" className="mt-12 max-w-prose">
          <SectionHeading id="videos-heading" className="mb-4">
            {t.videos}
          </SectionHeading>
          <Tabs defaultValue={vm.videos.en.length ? "en" : "bn"}>
            <TabsList>
              <TabsTrigger value="en" disabled={!vm.videos.en.length}>
                {t.english}
              </TabsTrigger>
              <TabsTrigger value="bn" disabled={!vm.videos.bn.length}>
                {t.bangla}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="en" className="pt-4">
              <VideoList videos={vm.videos.en} />
            </TabsContent>
            <TabsContent value="bn" className="pt-4">
              <VideoList videos={vm.videos.bn} />
            </TabsContent>
          </Tabs>
        </section>
      ) : null}
    </PageFrame>
  );
}

function LessonNav({ lessons, locale }: { lessons: LessonLinkVM[]; locale: Locale }) {
  const t = ui(locale);
  return (
    <ol className="flex flex-col gap-1 text-sm">
      {lessons.map((l, i) => (
        <li key={l.slug}>
          <Link
            href={l.href}
            aria-current={l.current ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted",
              l.current ? "font-semibold text-primary" : "text-muted-foreground",
            )}
          >
            <span className="w-5 text-right tabular-nums">{num(locale, i + 1)}.</span>
            <span className="flex-1">{l.title}</span>
            {l.hasVideo ? <Play aria-label={t.hasVideo} className="size-3.5" /> : null}
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function CoursePage({ vm }: { vm: CoursePageVM }) {
  const c = vm.course;
  const locale = vm.site.locale;
  const t = ui(locale);
  return (
    <PageFrame
      title={<span lang={c.locale}>{c.title}</span>}
      back={{ href: vm.backHref, label: t.allCourses }}
      meta={`${c.level} · ${c.languageLabel} · ${t.lessonCount(c.lessonCount, num(locale, c.lessonCount))}`}
    >
      <RenderedHtml html={vm.summaryHtml} className="mb-8" />
      {vm.start ? (
        <Link
          href={vm.start.href}
          className="mb-10 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {t.start(vm.start.label)} <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      ) : null}
      <section aria-labelledby="lessons-heading">
        <SectionHeading id="lessons-heading" className="mb-4">
          {t.lessons}
        </SectionHeading>
        <LessonNav lessons={vm.lessons} locale={locale} />
      </section>
    </PageFrame>
  );
}

export function LessonPage({ vm }: { vm: LessonPageVM }) {
  const locale = vm.site.locale;
  const t = ui(locale);
  return (
    <PageFrame
      title={vm.title}
      back={{ href: vm.course.href, label: vm.course.label }}
      aside={
        <div className="sticky top-24 flex flex-col gap-8">
          <nav aria-label={t.lessons}>
            <p className="mb-3 font-heading text-sm font-semibold">{t.lessons}</p>
            <LessonNav lessons={vm.lessons} locale={locale} />
          </nav>
          <Toc items={vm.toc} locale={locale} />
        </div>
      }
    >
      {vm.video ? (
        <p className="mb-6 rounded-lg border p-4 text-sm">
          <Play aria-hidden className="mr-2 inline size-4 text-primary" />
          <OutLink href={vm.video.href}>{t.watch(vm.video.title)}</OutLink>
        </p>
      ) : null}
      <RenderedHtml html={vm.bodyHtml} />
      <nav
        aria-label={t.lessonPages}
        className="mt-12 flex justify-between gap-4 border-t pt-6 text-sm"
      >
        {vm.prev ? (
          <Link href={vm.prev.href} className="inline-flex items-center gap-1.5 hover:text-primary">
            <ArrowLeft aria-hidden className="size-3.5" /> {vm.prev.label}
          </Link>
        ) : (
          <span />
        )}
        {vm.next ? (
          <Link href={vm.next.href} className="inline-flex items-center gap-1.5 hover:text-primary">
            {vm.next.label} <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        ) : null}
      </nav>
    </PageFrame>
  );
}
