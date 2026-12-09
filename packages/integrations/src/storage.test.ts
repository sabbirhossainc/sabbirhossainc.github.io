import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { LocalFsStorage } from "./storage";

describe("LocalFsStorage", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "store-"));
  afterAll(() => rm(dir, { recursive: true, force: true }));
  const s = new LocalFsStorage(dir);

  it("writes, reads and removes", async () => {
    const o = await s.put("media/a.pdf", new TextEncoder().encode("hi"));
    expect(o).toEqual({ key: "media/a.pdf", url: "/uploads/media/a.pdf", bytes: 2 });
    expect(await s.read("media/a.pdf")).toMatchObject({ mime: "application/pdf" });
    await s.remove("media/a.pdf");
    expect(await s.read("media/a.pdf")).toBeNull();
  });

  it("refuses keys that climb out of the root", async () => {
    await expect(s.put("../evil.txt", new Uint8Array())).rejects.toThrow("Bad storage key");
  });
});
