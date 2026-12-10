import { COLLECTION_PARENT, type CollectionKind, type CollectionRow } from "../domain/collections";
import { DomainError, notFound } from "../domain/errors";
import type { Locale } from "../domain/locale";
import type { Owner } from "../domain/owner";
import type { CollectionRepository } from "../ports/repositories";
import { CollectionSchemas } from "../schemas/collections";
import { afterWrite, type Shared, Tags } from "./shared";

/** Cache tags each kind's public readers use. */
const TAGS: Record<CollectionKind, string[]> = {
  social_link: [Tags.socials, Tags.site],
  education: [Tags.education],
  skill_group: [Tags.skills],
  skill: [Tags.skills],
  testimonial: [Tags.projects],
  video: [Tags.videos],
  talk: [Tags.talks],
  course: [Tags.courses],
  lesson: [Tags.courses],
  award: [Tags.recognition],
  press: [Tags.recognition],
  community: [Tags.community],
};

/**
 * Create, edit and delete for the simple entities (D35). Every write is
 * parsed by the kind's schema, audited and invalidates that kind's tags.
 */
export class CollectionService {
  constructor(private d: Shared & { store: CollectionRepository }) {}

  list(kind: CollectionKind, locale: Locale, parentId?: string | null): Promise<CollectionRow[]> {
    return this.d.store.list(kind, { locale, parentId: parentId ?? null });
  }

  async get(kind: CollectionKind, id: string, locale: Locale): Promise<CollectionRow> {
    const row = await this.d.store.get(kind, id, locale);
    if (!row) throw notFound("Item");
    return row;
  }

  private async parse(kind: CollectionKind, raw: unknown) {
    const data = CollectionSchemas[kind].parse(raw) as Record<string, unknown>;
    const parent = COLLECTION_PARENT[kind];
    if (parent) {
      const pid = String(data[parent.key]);
      if (!(await this.d.store.get(parent.kind, pid, "en")))
        throw new DomainError("VALIDATION", "Pick an existing parent", {
          [parent.key]: ["Not found"],
        });
    }
    return data;
  }

  async create(owner: Owner, kind: CollectionKind, raw: unknown): Promise<string> {
    const data = await this.parse(kind, raw);
    const id = await this.d.store.create(kind, data);
    await afterWrite(this.d, owner, `${kind}.create`, kind, id, TAGS[kind]);
    return id;
  }

  async update(owner: Owner, kind: CollectionKind, id: string, raw: unknown): Promise<void> {
    const data = await this.parse(kind, raw);
    if (!(await this.d.store.update(kind, id, data))) throw notFound("Item");
    await afterWrite(this.d, owner, `${kind}.update`, kind, id, TAGS[kind]);
  }

  async remove(owner: Owner, kind: CollectionKind, id: string): Promise<void> {
    if (!(await this.d.store.remove(kind, id))) throw notFound("Item");
    await afterWrite(this.d, owner, `${kind}.delete`, kind, id, TAGS[kind]);
  }
}
