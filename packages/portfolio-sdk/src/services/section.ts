import type { ListKind, Section } from "../domain/entities";
import type { Owner } from "../domain/owner";
import type { ListOrdering, SectionRepository } from "../ports/repositories";
import { ReorderInput, VisibilityInput } from "../schemas";
import { afterWrite, type Shared, Tags } from "./shared";
import { notFound } from "../domain/errors";

const TAGS_FOR: Record<ListKind | "section", string[]> = {
  section: [Tags.sections, Tags.site],
  social_link: [Tags.socials],
  experience: [Tags.experience],
  education: [Tags.education],
  skill_group: [Tags.skills],
  skill: [Tags.skills],
  project: [Tags.projects],
  article: [Tags.articles],
  testimonial: [Tags.projects],
  video: [Tags.videos],
  talk: [Tags.talks],
  course: [Tags.courses],
  lesson: [Tags.courses],
  award: [Tags.recognition],
  press: [Tags.recognition],
  community: [Tags.community],
};

/** Show, hide and reorder every section and every list item (D35). */
export class SectionService {
  constructor(private d: Shared & { sections: SectionRepository; ordering: ListOrdering }) {}

  /** Visible sections of a page, in order. */
  list(page: string): Promise<Section[]> {
    return this.d.sections.list(page, {});
  }

  listAll(page: string): Promise<Section[]> {
    return this.d.sections.list(page, { includeHidden: true });
  }

  async setVisible(owner: Owner, raw: unknown): Promise<void> {
    const v = VisibilityInput.parse(raw);
    const found = await this.d.ordering.setVisible(v.list, v.id, v.visible);
    if (!found) throw notFound("Item");
    await afterWrite(this.d, owner, `${v.list}.visibility`, v.list, v.id, TAGS_FOR[v.list], {
      visible: v.visible,
    });
  }

  async reorder(owner: Owner, raw: unknown): Promise<void> {
    const v = ReorderInput.parse(raw);
    await this.d.ordering.reorder(v.list, v.ids);
    await afterWrite(this.d, owner, `${v.list}.reorder`, v.list, null, TAGS_FOR[v.list], {
      ids: v.ids,
    });
  }
}
