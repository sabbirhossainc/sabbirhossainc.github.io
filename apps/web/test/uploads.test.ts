import { describe, expect, it } from "vitest";
import { failureOf, safeAction } from "@/lib/notify";
import { ACCEPT, checkUpload, describeAccept, UPLOAD_MAX_BYTES } from "@/lib/uploads";

describe("checkUpload", () => {
  const png = { name: "shot.png", type: "image/png", size: 1024 };

  it("accepts an allowed type under the limit", () => {
    expect(checkUpload(png, ACCEPT.image)).toBeNull();
    expect(checkUpload({ ...png, size: UPLOAD_MAX_BYTES }, ACCEPT.image)).toBeNull();
  });

  it("refuses a file over the limit with its size", () => {
    const r = checkUpload({ ...png, size: 6 * 1024 * 1024 }, ACCEPT.image);
    expect(r?.title).toBe("File too large");
    expect(r?.description).toContain("6.0 MB");
    expect(r?.description).toContain("4 MB");
  });

  it("refuses a type outside the accept list and names the allowed ones", () => {
    const r = checkUpload({ name: "IMG_1.heic", type: "image/heic", size: 10 }, ACCEPT.image);
    expect(r?.title).toBe("File type not supported");
    expect(r?.description).toContain("PNG, JPEG, WebP, AVIF or GIF");
    expect(checkUpload({ name: "x", type: "", size: 10 }, ACCEPT.pdf)?.description).toContain(
      "an unknown type",
    );
  });

  it("checks the type before the size", () => {
    expect(
      checkUpload({ name: "a.svg", type: "image/svg+xml", size: 9e9 }, ACCEPT.image)?.title,
    ).toBe("File type not supported");
  });

  it("describes accept lists", () => {
    expect(describeAccept(ACCEPT.pdf)).toBe("PDF");
    expect(describeAccept("image/png,image/jpeg")).toBe("PNG or JPEG");
  });
});

describe("safeAction", () => {
  it("passes results through", async () => {
    expect(await safeAction(async () => ({ ok: true as const, data: 1 }))).toEqual({
      ok: true,
      data: 1,
    });
  });

  it("turns a thrown error into a failed result", async () => {
    const r = await safeAction(async () => {
      throw new Error("Body exceeded 1 MB limit.");
    });
    expect(r).toMatchObject({ ok: false, code: "VALIDATION", message: "File too large" });
  });

  it("lets Next.js redirects through", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/x",
    });
    await expect(
      safeAction(async () => {
        throw redirect;
      }),
    ).rejects.toBe(redirect);
  });
});

describe("failureOf", () => {
  it("maps network failures and unknown errors", () => {
    expect(failureOf(new TypeError("Failed to fetch")).message).toBe("Couldn't reach the server");
    expect(
      failureOf(new Error("An unexpected response was received from the server.")).message,
    ).toBe("The server refused the request");
    expect(failureOf("boom")).toMatchObject({
      code: "INTERNAL",
      message: "Something went wrong on the server",
    });
  });
});
