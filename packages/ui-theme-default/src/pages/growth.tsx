import type {
  ArticlesPageVM,
  AwardsPageVM,
  CommunityPageVM,
  PressPageVM,
  TalksPageVM,
} from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { MagicCard } from "@portfolio/ui/components/magic-card";
import Link from "next/link";
import { OutLink, TalkList } from "../primitives/lists";
import { PageFrame } from "../primitives/page";
import { Reveal } from "../primitives/reveal";
import { ArticleList } from "../sections/article-list";

/** Shown if a live page has nothing in it yet (the owner turned it on early). */
function Empty({ children }: { children: string }) {
  return (
    <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">{children}</p>
  );
}

export function ArticlesPage({ vm }: { vm: ArticlesPageVM }) {
  return (
    <PageFrame
      title="Articles"
      lede={
        vm.publishers.length
          ? `Writing published elsewhere: ${vm.publishers.join(", ")}.`
          : "Writing published on other sites."
      }
    >
      {vm.articles.length ? (
        <ArticleList posts={vm.articles} />
      ) : (
        <Empty>No external articles yet.</Empty>
      )}
    </PageFrame>
  );
}

export function TalksPage({ vm }: { vm: TalksPageVM }) {
  return (
    <PageFrame
      title="Talks"
      lede={
        <>
          Talks, workshops and interviews.{" "}
          <Link href={vm.invite.href} className="text-primary hover:underline">
            {vm.invite.label}
          </Link>
          .
        </>
      }
    >
      {vm.years.length ? (
        <div className="flex flex-col gap-10">
          {vm.years.map((y) => (
            <section key={y.year} aria-labelledby={`y-${y.year}`}>
              <h2 id={`y-${y.year}`} className="mb-4 font-heading text-lg font-semibold">
                {y.year}
              </h2>
              <TalkList talks={y.talks} />
            </section>
          ))}
        </div>
      ) : (
        <Empty>No talks yet.</Empty>
      )}
    </PageFrame>
  );
}

export function CommunityPage({ vm }: { vm: CommunityPageVM }) {
  return (
    <PageFrame title="Community" lede="Open-source contributions, organising and mentoring.">
      {vm.items.length ? (
        <ul className="flex flex-col divide-y">
          {vm.items.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 py-4 first:pt-0">
              <p className="text-xs text-muted-foreground">{c.period}</p>
              <h2 className="font-heading text-base font-semibold leading-6">
                {c.role} ·{" "}
                {c.href ? <OutLink href={c.href}>{c.org}</OutLink> : <span>{c.org}</span>}
              </h2>
              <div className="flex gap-2">
                <Badge variant="outline">{c.kindLabel}</Badge>
                {c.current ? <Badge>Current</Badge> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Nothing listed yet.</Empty>
      )}
    </PageFrame>
  );
}

/** Awards and press share a card grid: date and source on every item. */
function CardGrid({ children }: { children: React.ReactNode }) {
  return <ul className="grid gap-4 sm:grid-cols-2">{children}</ul>;
}

export function AwardsPage({ vm }: { vm: AwardsPageVM }) {
  return (
    <PageFrame title="Awards" lede="Awards, recognition and certifications." wide>
      {vm.awards.length ? (
        <Reveal>
          <CardGrid>
            {vm.awards.map((a) => (
              <li key={a.id}>
                <MagicCard className="h-full rounded-xl" gradientSize={200}>
                  <div className="flex h-full flex-col gap-2 p-5">
                    <p className="text-xs text-muted-foreground">
                      {a.date} · {a.kind}
                    </p>
                    <h2 className="font-heading text-base font-semibold leading-6">
                      {a.href ? <OutLink href={a.href}>{a.title}</OutLink> : a.title}
                    </h2>
                    <p className="text-sm text-muted-foreground">{a.issuer}</p>
                  </div>
                </MagicCard>
              </li>
            ))}
          </CardGrid>
        </Reveal>
      ) : (
        <Empty>Nothing listed yet.</Empty>
      )}
    </PageFrame>
  );
}

export function PressPage({ vm }: { vm: PressPageVM }) {
  return (
    <PageFrame title="Press" lede="Mentions and features." wide>
      {vm.mentions.length ? (
        <Reveal>
          <CardGrid>
            {vm.mentions.map((m) => (
              <li key={m.id} lang={m.locale}>
                <MagicCard className="h-full rounded-xl" gradientSize={200}>
                  <div className="flex h-full flex-col gap-2 p-5">
                    <p className="text-xs text-muted-foreground">
                      {m.date} · {m.outlet}
                    </p>
                    <h2 className="font-heading text-base font-semibold leading-6">
                      <OutLink href={m.href}>{m.title}</OutLink>
                    </h2>
                  </div>
                </MagicCard>
              </li>
            ))}
          </CardGrid>
        </Reveal>
      ) : (
        <Empty>Nothing listed yet.</Empty>
      )}
    </PageFrame>
  );
}
