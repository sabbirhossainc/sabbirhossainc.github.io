import type { PasskeyCredential, WebAuthn } from "@portfolio/portfolio-sdk";
import {
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type RegistrationResponseJSON,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL, isoUint8Array } from "@simplewebauthn/server/helpers";

const TRANSPORTS = new Set<string>([
  "ble",
  "cable",
  "hybrid",
  "internal",
  "nfc",
  "smart-card",
  "usb",
]);
const transports = (t: string[]) => t.filter((x): x is AuthenticatorTransport => TRANSPORTS.has(x));

/**
 * Passkeys as a second factor with @simplewebauthn/server (D32). The relying
 * party is the site's own host, so a passkey made on a preview URL won't work
 * in production, and that is intended. User verification is required: the
 * passkey itself must check a PIN or biometric.
 */
export class SimpleWebAuthn implements WebAuthn {
  private rpID: string;
  private origin: string;

  constructor(
    siteUrl: string,
    private rpName = "sabbirhossain.dev admin",
  ) {
    const u = new URL(siteUrl);
    this.rpID = u.hostname;
    this.origin = u.origin;
  }

  async registrationOptions(o: Parameters<WebAuthn["registrationOptions"]>[0]) {
    const options = await generateRegistrationOptions({
      rpName: this.rpName,
      rpID: this.rpID,
      userName: o.userName,
      userID: isoUint8Array.fromUTF8String(o.userId),
      attestationType: "none",
      excludeCredentials: o.exclude.map((e) => ({
        id: e.credentialId,
        transports: transports(e.transports),
      })),
      authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
    });
    return { options, challenge: options.challenge };
  }

  async verifyRegistration(o: { response: unknown; challenge: string }) {
    try {
      const v = await verifyRegistrationResponse({
        response: o.response as RegistrationResponseJSON,
        expectedChallenge: o.challenge,
        expectedOrigin: this.origin,
        expectedRPID: this.rpID,
        requireUserVerification: true,
      });
      if (!v.verified || !v.registrationInfo) return null;
      const c = v.registrationInfo.credential;
      return {
        credentialId: c.id,
        publicKey: isoBase64URL.fromBuffer(c.publicKey),
        counter: c.counter,
        transports: c.transports ?? [],
      } satisfies PasskeyCredential;
    } catch (err) {
      console.warn("[webauthn] registration refused:", (err as Error).message);
      return null;
    }
  }

  async authenticationOptions(o: Parameters<WebAuthn["authenticationOptions"]>[0]) {
    const options = await generateAuthenticationOptions({
      rpID: this.rpID,
      userVerification: "required",
      allowCredentials: o.allow.map((a) => ({
        id: a.credentialId,
        transports: transports(a.transports),
      })),
    });
    return { options, challenge: options.challenge };
  }

  responseCredentialId(response: unknown) {
    const id = (response as { id?: unknown } | null)?.id;
    return typeof id === "string" && id.length <= 1024 ? id : null;
  }

  async verifyAuthentication(o: {
    response: unknown;
    challenge: string;
    credential: PasskeyCredential;
  }) {
    try {
      const v = await verifyAuthenticationResponse({
        response: o.response as AuthenticationResponseJSON,
        expectedChallenge: o.challenge,
        expectedOrigin: this.origin,
        expectedRPID: this.rpID,
        requireUserVerification: true,
        credential: {
          id: o.credential.credentialId,
          publicKey: isoBase64URL.toBuffer(o.credential.publicKey),
          counter: o.credential.counter,
          transports: transports(o.credential.transports),
        },
      });
      return v.verified ? { newCounter: v.authenticationInfo.newCounter } : null;
    } catch (err) {
      console.warn("[webauthn] authentication refused:", (err as Error).message);
      return null;
    }
  }
}
