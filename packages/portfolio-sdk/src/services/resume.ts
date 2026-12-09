import { DomainError } from "../domain/errors";
import type { Owner } from "../domain/owner";
import type { PdfText } from "../ports/infra";
import { containsPhone } from "../schemas/phone";
import type { MediaService } from "./media";
import type { SettingsService } from "./settings";

export const RESUME_MAX_BYTES = 5 * 1024 * 1024;

/**
 * The public "Download résumé" file (D56). The upload is refused when its
 * text holds a phone number or the owner's private email; each accepted
 * upload bumps the version in the `resume` setting.
 */
export class ResumeService {
  constructor(
    private d: {
      media: MediaService;
      settings: SettingsService;
      pdf: PdfText;
      ownerEmail: string;
    },
  ) {}

  /** Problems found in the PDF's text; empty means it can be published. */
  async check(body: Uint8Array): Promise<string[]> {
    let text: string;
    try {
      text = await this.d.pdf.extract(body);
    } catch {
      return ["The file could not be read as a PDF"];
    }
    const problems: string[] = [];
    if (containsPhone(text)) problems.push("It contains a phone number");
    const email = this.d.ownerEmail.trim().toLowerCase();
    if (email && text.toLowerCase().includes(email))
      problems.push("It contains the private email address");
    if (!text.trim()) problems.push("No text found: export the PDF with selectable text");
    return problems;
  }

  async upload(owner: Owner, file: { name: string; body: Uint8Array; mime: string }) {
    if (file.mime !== "application/pdf")
      throw new DomainError("VALIDATION", "Upload a PDF", { file: ["PDF only"] });
    if (file.body.byteLength > RESUME_MAX_BYTES)
      throw new DomainError("VALIDATION", "The PDF is over 5 MB", { file: ["Too large"] });
    const problems = await this.check(file.body);
    if (problems.length)
      throw new DomainError("VALIDATION", "This PDF can't be published", { file: problems });
    const prev = await this.d.settings.get("resume");
    const media = await this.d.media.upload(owner, {
      name: file.name,
      mime: file.mime,
      body: file.body,
      alt: "Résumé of Md. Sabbir Hossain (PDF)",
    });
    const value = {
      mediaId: media.id,
      version: (prev?.version ?? 0) + 1,
      updatedOn: new Date().toISOString().slice(0, 10),
    };
    await this.d.settings.set(owner, "resume", value);
    return value;
  }
}
