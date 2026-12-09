import { decodeBase32IgnorePadding, encodeBase32NoPadding } from "@oslojs/encoding";
import { createTOTPKeyURI, verifyHOTP } from "@oslojs/otp";
import type { Otp } from "@portfolio/portfolio-sdk";
import { randomBytes } from "node:crypto";

const PERIOD = 30;
const DIGITS = 6;
/** One step either side, so a phone clock up to ~30 s off still works. */
const DRIFT_STEPS = 1;

/**
 * RFC 6238 TOTP with @oslojs/otp: 6 digits, 30 s steps, HMAC-SHA1 (what
 * every authenticator app expects). The secret is 20 random bytes, kept as
 * base32 so the SDK can seal it as a string. Time comes from the caller, so
 * the SDK's clock decides, not this adapter.
 */
export const osloOtp: Otp = {
  generateSecret: () => encodeBase32NoPadding(randomBytes(20)),
  verify(secret, code, at) {
    if (!/^\d{6}$/.test(code)) return false;
    const key = decodeBase32IgnorePadding(secret);
    const step = BigInt(Math.floor(at.getTime() / 1000 / PERIOD));
    for (let d = -DRIFT_STEPS; d <= DRIFT_STEPS; d++)
      if (verifyHOTP(key, step + BigInt(d), DIGITS, code)) return true;
    return false;
  },
  keyUri: (secret, account, issuer) =>
    createTOTPKeyURI(issuer, account, decodeBase32IgnorePadding(secret), PERIOD, DIGITS),
};
