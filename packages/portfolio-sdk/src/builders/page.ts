import type { Section } from "../domain/entities";
import type { Locale } from "../domain/locale";

export interface BlockContext {
  locale: Locale;
  isOwner: boolean;
}

/** Loads one block's data; null means "nothing to show", and the block is skipped. */
export type BlockResolver<T = unknown> = (ctx: BlockContext) => Promise<T | null>;

export interface Block<T = unknown> {
  key: string; // "home.experience"
  title: string | null;
  data: T;
}

/**
 * Open/closed: a new home block is added by registering it, not by editing
 * PageBuilder. A section in the database with no registered resolver is skipped.
 */
export class BlockRegistry {
  private map = new Map<string, BlockResolver>();

  register<T>(key: string, resolver: BlockResolver<T>): this {
    if (this.map.has(key)) throw new Error(`Block ${key} is already registered`);
    this.map.set(key, resolver as BlockResolver);
    return this;
  }
  get(key: string): BlockResolver | undefined {
    return this.map.get(key);
  }
  has(key: string): boolean {
    return this.map.has(key);
  }
  keys(): string[] {
    return [...this.map.keys()];
  }
}

const isEmpty = (v: unknown) => v == null || (Array.isArray(v) && v.length === 0);

/**
 * Builds a page's blocks from its section list (already ordered and filtered
 * for visibility by the database). Resolvers run in parallel; empty blocks
 * and sections whose page flag is off are dropped.
 */
export class PageBuilder {
  constructor(
    private registry: BlockRegistry,
    private opts: { blockFlag?: (key: string) => boolean } = {},
  ) {}

  async build(sections: Section[], ctx: BlockContext): Promise<Block[]> {
    const ordered = [...sections].filter((s) => s.visible).sort((a, b) => a.sort - b.sort);
    const results = await Promise.all(
      ordered.map(async (s) => {
        if (this.opts.blockFlag && !this.opts.blockFlag(s.key)) return null;
        const resolve = this.registry.get(s.key);
        if (!resolve) return null;
        const data = await resolve(ctx);
        return isEmpty(data) ? null : { key: s.key, title: s.titleOverride, data };
      }),
    );
    return results.filter((b): b is Block => b !== null);
  }
}
