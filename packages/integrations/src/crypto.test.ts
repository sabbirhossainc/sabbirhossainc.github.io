import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { AesGcmSecretBox, nodeHasher, randomBackupCode } from "./crypto";

describe("AesGcmSecretBox", () => {
  const box = new AesGcmSecretBox(randomBytes(32).toString("base64"));
  it("round-trips and never repeats a ciphertext", () => {
    const a = box.seal("ghp_secret");
    expect(a).not.toContain("ghp_secret");
    expect(box.open(a)).toBe("ghp_secret");
    expect(box.seal("ghp_secret")).not.toBe(a);
  });
  it("rejects tampering and wrong keys", () => {
    const a = box.seal("x");
    const parts = a.split(".");
    parts[3] = Buffer.from("y").toString("base64url");
    expect(() => box.open(parts.join("."))).toThrow();
    expect(() => new AesGcmSecretBox(randomBytes(32).toString("base64")).open(a)).toThrow();
    expect(() => new AesGcmSecretBox("short")).toThrow();
  });
});

describe("nodeHasher", () => {
  it("verifies scrypt hashes", async () => {
    const h = await nodeHasher.hash("abcde-fghjk");
    expect(await nodeHasher.verify("abcde-fghjk", h)).toBe(true);
    expect(await nodeHasher.verify("abcde-fghjx", h)).toBe(false);
    expect(await nodeHasher.verify("x", "garbage")).toBe(false);
  });
  it("digest is stable per salt and changes with it", () => {
    expect(nodeHasher.digest("1.2.3.4|ua", "s1")).toBe(nodeHasher.digest("1.2.3.4|ua", "s1"));
    expect(nodeHasher.digest("1.2.3.4|ua", "s1")).not.toBe(nodeHasher.digest("1.2.3.4|ua", "s2"));
    expect(nodeHasher.digest("1.2.3.4|ua", "s1")).not.toContain("1.2.3.4");
  });
});

it("backup codes match the SDK format", () => {
  for (let i = 0; i < 50; i++) expect(randomBackupCode()).toMatch(/^[a-z0-9]{5}-[a-z0-9]{5}$/);
});
