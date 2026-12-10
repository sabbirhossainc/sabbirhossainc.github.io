import { createHmac } from "node:crypto";
import { decodeBase32IgnorePadding } from "@oslojs/encoding";
import { describe, expect, it } from "vitest";
import { osloOtp } from "./otp";

/** Independent RFC 4226 implementation, so the adapter isn't checked against itself. */
function hotp(secret: string, step: number) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", Buffer.from(decodeBase32IgnorePadding(secret)))
    .update(msg)
    .digest();
  const o = h[h.length - 1]! & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

describe("osloOtp", () => {
  it("matches RFC 6238's SHA-1 test vector", () => {
    // Secret "12345678901234567890", T = 59 s → 94287082 (8 digits); 6 digits → 287082.
    const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    expect(osloOtp.verify(secret, "287082", new Date(59_000))).toBe(true);
    expect(osloOtp.verify(secret, "287083", new Date(59_000))).toBe(false);
  });

  it("accepts one step of drift either way and no more", () => {
    const secret = osloOtp.generateSecret();
    const at = new Date(1_800_000_000_000);
    const step = Math.floor(at.getTime() / 30_000);
    expect(osloOtp.verify(secret, hotp(secret, step), at)).toBe(true);
    expect(osloOtp.verify(secret, hotp(secret, step - 1), at)).toBe(true);
    expect(osloOtp.verify(secret, hotp(secret, step + 1), at)).toBe(true);
    expect(osloOtp.verify(secret, hotp(secret, step + 2), at)).toBe(false);
    expect(osloOtp.verify(secret, "12345", at)).toBe(false);
  });

  it("makes 160-bit secrets and an otpauth URI apps can scan", () => {
    const secret = osloOtp.generateSecret();
    expect(decodeBase32IgnorePadding(secret)).toHaveLength(20);
    const uri = new URL(osloOtp.keyUri(secret, "owner", "sabbirhossain.dev"));
    expect(uri.protocol).toBe("otpauth:");
    expect(uri.searchParams.get("secret")).toBe(secret);
    expect(uri.searchParams.get("issuer")).toBe("sabbirhossain.dev");
    expect(uri.searchParams.get("digits")).toBe("6");
  });
});
