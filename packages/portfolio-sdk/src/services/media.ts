import type { Media, Page } from "../domain/entities";
import { DomainError, notFound } from "../domain/errors";
import type { Owner } from "../domain/owner";
import type { StorageProvider } from "../ports/infra";
import type { MediaRepository } from "../ports/repositories";
import { MediaInput } from "../schemas";
import { afterWrite, type Shared, Tags } from "./shared";

export interface Upload {
  name: string;
  mime: string;
  body: Uint8Array;
  alt: string;
  width?: number | null;
  height?: number | null;
}

const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
};

export class MediaService {
  constructor(
    private d: Shared & { media: MediaRepository; storage: StorageProvider; newId: () => string },
  ) {}

  byIds(ids: string[]): Promise<Media[]> {
    return ids.length ? this.d.media.findMany([...new Set(ids)]) : Promise.resolve([]);
  }

  list(q: { limit?: number; offset?: number } = {}): Promise<Page<Media>> {
    return this.d.media.list({ limit: Math.min(q.limit ?? 50, 200), offset: q.offset ?? 0 });
  }

  /** Stores the bytes first, then the row; alt text is required (accessibility). */
  async upload(
    owner: Owner,
    file: Upload,
    origin: "upload" | "github_import" = "upload",
  ): Promise<Media> {
    const ext = EXT[file.mime];
    if (!ext) throw new DomainError("VALIDATION", "That file type is not allowed");
    const key = `media/${this.d.newId()}.${ext}`;
    // Validate before touching storage.
    MediaInput.parse({
      storageKey: key,
      url: "https://placeholder.invalid/",
      mime: file.mime,
      bytes: file.body.byteLength,
      width: file.width ?? null,
      height: file.height ?? null,
      alt: file.alt,
      origin,
    });
    const stored = await this.d.storage.put(key, file.body, { mime: file.mime });
    try {
      const m = await this.d.media.create(
        MediaInput.parse({
          storageKey: stored.key,
          url: stored.url,
          mime: file.mime,
          bytes: stored.bytes,
          width: file.width ?? null,
          height: file.height ?? null,
          alt: file.alt,
          origin,
        }),
      );
      await afterWrite(this.d, owner, "media.upload", "media", m.id, [Tags.media]);
      return m;
    } catch (err) {
      await this.d.storage.remove(stored.key).catch(() => {});
      throw err;
    }
  }

  /** The stored bytes of one media row. */
  async read(id: string): Promise<{ media: Media; body: Uint8Array; mime: string } | null> {
    const m = await this.d.media.findById(id);
    if (!m) return null;
    const o = await this.d.storage.read(m.storageKey);
    return o ? { media: m, ...o } : null;
  }

  async updateAlt(owner: Owner, id: string, alt: string): Promise<void> {
    const clean = alt.trim();
    if (!clean) throw new DomainError("VALIDATION", "Alt text is required", { alt: ["Required"] });
    if (!(await this.d.media.findById(id))) throw notFound("Media");
    await this.d.media.updateAlt(id, clean);
    await afterWrite(this.d, owner, "media.alt", "media", id, [Tags.media]);
  }

  async remove(owner: Owner, id: string): Promise<void> {
    const m = await this.d.media.remove(id);
    if (!m) throw notFound("Media");
    await this.d.storage.remove(m.storageKey);
    await afterWrite(this.d, owner, "media.delete", "media", id, [Tags.media]);
  }
}
