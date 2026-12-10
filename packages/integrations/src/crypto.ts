import type { Hasher, SecretBox } from "@portfolio/portfolio-sdk";
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomInt,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

/**
 * AES-256-GCM with a 32-byte key from the environment (base64). Output is
 * "v1.<iv>.<tag>.<ciphertext>" in base64url, so the key can be rotated later
 * by adding "v2".
 */
export class AesGcmSecretBox implements SecretBox {
  private key: Buffer;
  constructor(base64Key: string) {
    this.key = Buffer.from(base64Key, "base64");
    if (this.key.length !== 32) throw new Error("SecretBox key must be 32 bytes, base64-encoded");
  }
  seal(plain: string): string {
    const iv = randomBytes(12);
    const c = createCipheriv("aes-256-gcm", this.key, iv);
    const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
    return ["v1", iv, c.getAuthTag(), body]
      .map((p) => (typeof p === "string" ? p : p.toString("base64url")))
      .join(".");
  }
  open(sealed: string): string {
    const [v, iv, tag, body] = sealed.split(".");
    if (v !== "v1" || !iv || !tag || body === undefined) throw new Error("Unknown sealed format");
    const d = createDecipheriv("aes-256-gcm", this.key, Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(body, "base64url")), d.final()]).toString("utf8");
  }
}

/** scrypt for backup codes; HMAC-SHA256 for analytics hashes. */
export const nodeHasher: Hasher = {
  async hash(value) {
    const salt = randomBytes(16);
    const key = await scryptAsync(value, salt, 32);
    return `scrypt.${salt.toString("base64url")}.${key.toString("base64url")}`;
  },
  async verify(value, stored) {
    const [alg, salt, key] = stored.split(".");
    if (alg !== "scrypt" || !salt || !key) return false;
    const want = Buffer.from(key, "base64url");
    const got = await scryptAsync(value, Buffer.from(salt, "base64url"), want.length);
    return timingSafeEqual(want, got);
  },
  digest(value, salt) {
    return createHmac("sha256", salt).update(value).digest("base64url").slice(0, 22);
  },
};

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no 0/o, 1/l/i

/** "xxxxx-xxxxx", about 49 bits each. */
export function randomBackupCode(): string {
  const pick = () => Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${pick()}-${pick()}`;
}
