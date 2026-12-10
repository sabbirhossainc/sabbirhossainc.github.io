import { del, put } from "@vercel/blob";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageProvider, StoredObject } from "@portfolio/portfolio-sdk";

const bytesOf = async (body: Blob | Uint8Array) =>
  body instanceof Uint8Array ? body : new Uint8Array(await body.arrayBuffer());

/** Vercel Blob, public objects; keys are unique ULIDs so nothing is overwritten. */
export class VercelBlobStorage implements StorageProvider {
  constructor(private token: string) {}

  async put(key: string, body: Blob | Uint8Array, meta: { mime: string }): Promise<StoredObject> {
    const bytes = await bytesOf(body);
    const blob = await put(key, Buffer.from(bytes), {
      access: "public",
      contentType: meta.mime,
      token: this.token,
      addRandomSuffix: false,
    });
    // The URL is kept as storage key too, since del() and reads use it.
    return { key: blob.url, url: blob.url, bytes: bytes.byteLength };
  }

  async remove(key: string) {
    await del(key, { token: this.token });
  }

  async read(key: string) {
    const res = await fetch(key);
    if (!res.ok) return null;
    return {
      body: new Uint8Array(await res.arrayBuffer()),
      mime: res.headers.get("content-type") ?? "application/octet-stream",
    };
  }
}

const MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  svg: "image/svg+xml",
  pdf: "application/pdf",
};

/**
 * Local disk for development and e2e: files live outside the public folder
 * and are served by the app's /uploads route, so nothing leaks by path.
 */
export class LocalFsStorage implements StorageProvider {
  constructor(
    private root: string,
    private publicBase = "/uploads",
  ) {}

  private file(key: string) {
    const full = path.resolve(this.root, key);
    if (!full.startsWith(path.resolve(this.root) + path.sep)) throw new Error("Bad storage key");
    return full;
  }

  async put(key: string, body: Blob | Uint8Array): Promise<StoredObject> {
    const bytes = await bytesOf(body);
    const full = this.file(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, bytes);
    return { key, url: `${this.publicBase}/${key}`, bytes: bytes.byteLength };
  }

  async remove(key: string) {
    await rm(this.file(key), { force: true });
  }

  async read(key: string) {
    try {
      const body = new Uint8Array(await readFile(this.file(key)));
      return { body, mime: MIME[key.split(".").pop() ?? ""] ?? "application/octet-stream" };
    } catch {
      return null;
    }
  }
}
