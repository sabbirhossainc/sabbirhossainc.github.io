import "server-only";
import { getDb, tables as s } from "../container";

/**
 * Translation status of a Bangla row (bn5):
 *  - missing: no Bangla row yet
 *  - outdated: the English was edited more than a minute after the Bangla
 *  - review: Bangla exists but the owner has not skimmed it yet (bn9)
 *  - done: skimmed, or edited by the owner after the last skim
 *
 * "Skimmed" is one timestamp in the settings table, so no migration is needed.
 */
import { type Row, statusOf, STATUS_LABEL, type TranslationStatus } from "./translation-status";
export { STATUS_LABEL, type TranslationStatus };

const SKIM_KEY = "i18n.skimmedAt";
async function skimmedAt(): Promise<number | null> {
  const r = (await getDb().select().from(s.setting)).find((x) => x.key === SKIM_KEY);
  return typeof r?.value === "number" ? r.value : null;
}

export async function markSkimmed(): Promise<void> {
  const now = Date.now();
  await getDb()
    .insert(s.setting)
    .values({ key: SKIM_KEY, value: now })
    .onConflictDoUpdate({ target: s.setting.key, set: { value: now } });
}

const TABLES = {
  profile: s.profileI18n,
  experience: s.experienceI18n,
  education: s.educationI18n,
  "skill-groups": s.skillGroupI18n,
  projects: s.projectI18n,
  articles: s.articleI18n,
} as const;
export type TranslatableKind = keyof typeof TABLES;

/** id → status for every row of one kind. */
export async function statusesFor(kind: TranslatableKind): Promise<Map<string, TranslationStatus>> {
  const t = TABLES[kind];
  const [rows, skim] = await Promise.all([
    getDb().select({ id: t.id, locale: t.locale, updatedAt: t.updatedAt }).from(t) as Promise<
      Row[]
    >,
    skimmedAt(),
  ]);
  const by = new Map<string, { en?: Row; bn?: Row }>();
  for (const r of rows) {
    const e = by.get(r.id) ?? {};
    if (r.locale === "en") e.en = r;
    if (r.locale === "bn") e.bn = r;
    by.set(r.id, e);
  }
  const out = new Map<string, TranslationStatus>();
  for (const [id, { en, bn }] of by) if (en) out.set(id, statusOf(en, bn, skim));
  return out;
}

export interface Coverage {
  counts: Record<TranslationStatus, number>;
  total: number;
  percentDone: number;
  skimmed: boolean;
}

/** Whole-site coverage over everything that can be translated. */
export async function coverage(): Promise<Coverage> {
  const counts: Record<TranslationStatus, number> = { done: 0, review: 0, outdated: 0, missing: 0 };
  for (const kind of Object.keys(TABLES) as TranslatableKind[])
    for (const st of (await statusesFor(kind)).values()) counts[st]++;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return {
    counts,
    total,
    percentDone: total ? Math.round((counts.done / total) * 100) : 0,
    skimmed: (await skimmedAt()) !== null,
  };
}
