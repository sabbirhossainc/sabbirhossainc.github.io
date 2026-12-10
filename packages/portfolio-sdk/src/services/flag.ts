import type { Flag, FlagState } from "../domain/entities";
import type { Owner } from "../domain/owner";
import type { FlagRepository } from "../ports/repositories";
import { FlagInput } from "../schemas";
import { afterWrite, type Shared, Tags } from "./shared";

export type Viewer = { isOwner: boolean };

/**
 * Four states per page (D34): hidden → 404 and nowhere; preview → owner only;
 * coming_soon → short noindex page, footer link; live → everywhere.
 * An unknown key is hidden: an empty page looks worse than a missing one.
 */
export class FlagService {
  constructor(private d: Shared & { flags: FlagRepository }) {}

  async all(): Promise<Record<string, FlagState>> {
    const rows = await this.d.flags.list();
    return Object.fromEntries(rows.map((f) => [f.key, f.state]));
  }

  async state(key: string): Promise<FlagState> {
    return (await this.d.flags.get(key))?.state ?? "hidden";
  }

  /** How a route should respond for this viewer. */
  static access(state: FlagState, viewer: Viewer): "render" | "coming_soon" | "not_found" {
    if (state === "live") return "render";
    if (state === "preview") return viewer.isOwner ? "render" : "not_found";
    if (state === "coming_soon") return viewer.isOwner ? "render" : "coming_soon";
    return "not_found";
  }

  /** In navigation and the sitemap only when live (preview shows for the owner). */
  static inNav(state: FlagState, viewer: Viewer): boolean {
    return state === "live" || (state === "preview" && viewer.isOwner);
  }

  // ---- admin ----
  listAll(): Promise<Flag[]> {
    return this.d.flags.list();
  }

  async set(owner: Owner, raw: unknown): Promise<void> {
    const v = FlagInput.parse(raw);
    const before = await this.d.flags.get(v.key);
    await this.d.flags.set(v.key, v.state, v.note);
    // Nav, footer, sitemap and home all read flags: one tag refreshes all four.
    await afterWrite(this.d, owner, "flag.set", "feature_flag", v.key, [Tags.flags, Tags.site], {
      from: before?.state ?? null,
      to: v.state,
    });
  }
}
