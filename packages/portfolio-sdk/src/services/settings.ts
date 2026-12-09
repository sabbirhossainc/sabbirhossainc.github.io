import { z } from "zod";
import type { Owner } from "../domain/owner";
import type { SettingRepository } from "../ports/repositories";
import { afterWrite, type Shared, Tags } from "./shared";

/** Known settings and their shapes; unknown keys are refused. */
export const SettingSchemas = {
  "site.theme": z.string().regex(/^[a-z0-9-]+$/),
  "theme.default": z.enum(["system", "light", "dark"]),
  "seo.defaults": z.object({
    siteName: z.string().min(1),
    title: z.string().min(1),
    description: z.string().min(1).max(200),
    url: z.url(),
  }),
  "nav.order": z.array(z.string()),
  resume: z.object({
    mediaId: z.string().nullable(),
    version: z.number().int().nonnegative(),
    updatedOn: z.string().nullable(),
  }),
} as const;
export type SettingKey = keyof typeof SettingSchemas;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SettingSchemas)[K]>;

export class SettingsService {
  constructor(private d: Shared & { settings: SettingRepository }) {}

  async get<K extends SettingKey>(key: K): Promise<SettingValue<K> | null> {
    const raw = await this.d.settings.get(key);
    const parsed = SettingSchemas[key].safeParse(raw);
    return parsed.success ? (parsed.data as SettingValue<K>) : null;
  }

  async set<K extends SettingKey>(owner: Owner, key: K, value: unknown): Promise<void> {
    const schema = SettingSchemas[key] as z.ZodType;
    if (!schema) throw new Error(`Unknown setting ${String(key)}`);
    const v = schema.parse(value);
    await this.d.settings.set(key, v);
    await afterWrite(this.d, owner, "setting.set", "setting", key, [Tags.settings, Tags.site]);
  }
}
