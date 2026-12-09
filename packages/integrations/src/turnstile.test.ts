import { describe, expect, it, vi } from "vitest";
import { ResendEmail } from "./email";
import { TurnstileCheck } from "./turnstile";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("TurnstileCheck", () => {
  it("posts secret, token and ip, and passes on success", async () => {
    const http = vi.fn(async () => json({ success: true }));
    expect(await new TurnstileCheck("s3cret", http).verify("tok", "1.2.3.4")).toBe(true);
    const [, init] = http.mock.calls[0] as unknown as [string, RequestInit];
    const body = init.body as URLSearchParams;
    expect(body.get("secret")).toBe("s3cret");
    expect(body.get("response")).toBe("tok");
    expect(body.get("remoteip")).toBe("1.2.3.4");
  });

  it("fails closed on an empty token, a refusal or a network error", async () => {
    const ok = vi.fn(async () => json({ success: true }));
    expect(await new TurnstileCheck("s", ok).verify("", null)).toBe(false);
    expect(ok).not.toHaveBeenCalled();
    expect(
      await new TurnstileCheck("s", async () => json({ success: false })).verify("t", null),
    ).toBe(false);
    expect(
      await new TurnstileCheck("s", async () => {
        throw new Error("down");
      }).verify("t", null),
    ).toBe(false);
  });
});

describe("ResendEmail", () => {
  it("sends with the key and reply-to, and throws when refused", async () => {
    const http = vi.fn(async () => json({ id: "1" }));
    await new ResendEmail({ apiKey: "re_x", from: "Site <a@b.dev>" }, http).send({
      to: "o@b.dev",
      subject: "Hi",
      text: "Body",
      replyTo: "v@x.dev",
    });
    const [url, init] = http.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_x");
    expect(JSON.parse(init.body as string)).toMatchObject({ to: ["o@b.dev"], reply_to: "v@x.dev" });

    const refused = new ResendEmail({ apiKey: "k", from: "f" }, async () => json({}, 422));
    await expect(refused.send({ to: "o", subject: "s", text: "t" })).rejects.toThrow("422");
  });
});
