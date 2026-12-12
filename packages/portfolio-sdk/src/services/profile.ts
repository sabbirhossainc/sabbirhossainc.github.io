import type { Education, Experience, Profile, SkillGroup, SocialLink } from "../domain/entities";
import { notFound } from "../domain/errors";
import type { Locale, Localized } from "../domain/locale";
import type { Owner } from "../domain/owner";
import type { ProfileReader, ProfileWriter } from "../ports/repositories";
import { ExperienceInput, ProfileInput } from "../schemas";
import { afterWrite, type Shared, Tags } from "./shared";

export class ProfileService {
  constructor(private d: Shared & { reader: ProfileReader; writer: ProfileWriter }) {}

  async profile(locale: Locale): Promise<Localized<Profile>> {
    const p = await this.d.reader.get({ locale });
    if (!p) throw notFound("Profile");
    return p;
  }

  socialLinks(): Promise<SocialLink[]> {
    return this.d.reader.socialLinks({});
  }

  experience(locale: Locale, includeHidden = false): Promise<Localized<Experience>[]> {
    return this.d.reader.experience({ locale, includeHidden });
  }

  /** The CGPA is blanked for the public when its own toggle is off. */
  async education(locale: Locale, includeHidden = false): Promise<Localized<Education>[]> {
    const rows = await this.d.reader.education({ locale, includeHidden });
    return includeHidden ? rows : rows.map((e) => (e.showCgpa ? e : { ...e, cgpa: null }));
  }

  skills(locale: Locale, includeHidden = false): Promise<Localized<SkillGroup>[]> {
    return this.d.reader.skills({ locale, includeHidden });
  }

  async saveProfile(owner: Owner, raw: unknown): Promise<void> {
    const input = ProfileInput.parse(raw);
    await this.d.writer.saveProfile(input);
    await afterWrite(this.d, owner, "profile.update", "profile", null, [Tags.profile, Tags.site], {
      locale: input.locale,
    });
  }

  /** Sets or clears the profile photo: the home hero and the site's share image. */
  async setAvatar(owner: Owner, mediaId: string | null): Promise<void> {
    await this.d.writer.setAvatar(mediaId);
    await afterWrite(this.d, owner, "profile.avatar", "profile", null, [Tags.profile, Tags.site], {
      mediaId,
    });
  }

  async createExperience(owner: Owner, raw: unknown): Promise<string> {
    const input = ExperienceInput.parse(raw);
    const id = await this.d.writer.createExperience(input);
    await afterWrite(this.d, owner, "experience.create", "experience", id, [Tags.experience]);
    return id;
  }

  async updateExperience(owner: Owner, id: string, raw: unknown): Promise<void> {
    const input = ExperienceInput.parse(raw);
    await this.d.writer.updateExperience(id, input);
    await afterWrite(this.d, owner, "experience.update", "experience", id, [Tags.experience]);
  }

  async removeExperience(owner: Owner, id: string): Promise<void> {
    await this.d.writer.removeExperience(id);
    await afterWrite(this.d, owner, "experience.delete", "experience", id, [Tags.experience]);
  }
}
