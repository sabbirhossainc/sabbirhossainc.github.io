"use server";

import type { ActionResult } from "@portfolio/contracts";
import {
  DomainError,
  isLocale,
  LIST_KINDS,
  type ListKind,
  type Locale,
  type SettingKey,
  SettingSchemas,
  toResult,
} from "@portfolio/portfolio-sdk";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "../auth";
import { sdk } from "../container";
import { requireFreshOwner, requireOwner } from "../guard";
import { renderMarkdown } from "../markdown";
import { ENTITIES, entityApi, isEntityKey } from "./entities";

/**
 * Admin mutations. Each one checks the owner on the server first (proxy.ts
 * is only the first gate), then hands raw input to the SDK, which parses it
 * with the shared Zod schema, writes, audits and invalidates the cache.
 */

const log = (err: unknown) => console.error("[admin]", err);
const admin = async () => sdk.admin((await requireOwner()).owner);
/** Deletes ask for a second factor from the last 10 minutes (D32). */
const freshAdmin = async () => sdk.admin((await requireFreshOwner()).owner);

const locale = (l: unknown): Locale => {
  if (!isLocale(l)) throw new DomainError("VALIDATION", "Unknown language");
  return l;
};
const entity = (key: string) => {
  if (!isEntityKey(key)) throw new DomainError("NOT_FOUND", "Unknown list");
  return ENTITIES[key];
};

export async function saveEntity(
  key: string,
  id: string | null,
  lang: string,
  values: Record<string, unknown>,
): Promise<ActionResult<{ id: string }>> {
  const api = await admin();
  return toResult(async () => {
    const e = entity(key);
    const ops = entityApi(api, e);
    const raw = e.i18n ? { ...values, locale: locale(lang) } : values;
    if (id) {
      await ops.update(id, raw);
      return { id };
    }
    return { id: await ops.create(raw) };
  }, log);
}

export async function deleteEntity(key: string, id: string): Promise<ActionResult<null>> {
  const api = await freshAdmin();
  return toResult(async () => {
    await entityApi(api, entity(key)).remove(id);
    return null;
  }, log);
}

const listKind = (l: string): ListKind | "section" => {
  if (l !== "section" && !(LIST_KINDS as readonly string[]).includes(l))
    throw new DomainError("VALIDATION", "Unknown list");
  return l as ListKind | "section";
};

export async function setVisible(
  list: string,
  id: string,
  visible: boolean,
): Promise<ActionResult<null>> {
  const api = await admin();
  return toResult(async () => {
    await api.sections.setVisible({ list: listKind(list), id, visible });
    return null;
  }, log);
}

export async function reorderList(list: string, ids: string[]): Promise<ActionResult<null>> {
  const api = await admin();
  return toResult(async () => {
    await api.sections.reorder({ list: listKind(list), ids });
    return null;
  }, log);
}

export async function saveProfile(
  lang: string,
  values: Record<string, unknown>,
): Promise<ActionResult<null>> {
  const api = await admin();
  return toResult(async () => {
    await api.profile.save({ ...values, locale: locale(lang) });
    return null;
  }, log);
}

export async function setFeatured(id: string, rank: number | null): Promise<ActionResult<null>> {
  const api = await admin();
  return toResult(async () => {
    await api.projects.setFeatured(id, rank);
    return null;
  }, log);
}

export async function setFlag(key: string, state: string, note = ""): Promise<ActionResult<null>> {
  const api = await admin();
  return toResult(async () => {
    await api.flags.set({ key, state, note });
    return null;
  }, log);
}

export async function saveSetting(key: string, value: unknown): Promise<ActionResult<null>> {
  const api = await admin();
  return toResult(async () => {
    if (!(key in SettingSchemas)) throw new DomainError("VALIDATION", "Unknown setting");
    if (key === "resume") throw new DomainError("FORBIDDEN", "Upload a new résumé instead");
    await api.settings.set(key as SettingKey, value);
    return null;
  }, log);
}

const fileOf = async (form: FormData, name = "file") => {
  const f = form.get(name);
  if (!(f instanceof File) || f.size === 0)
    throw new DomainError("VALIDATION", "Choose a file", { [name]: ["Required"] });
  return { name: f.name, mime: f.type, body: new Uint8Array(await f.arrayBuffer()) };
};

export async function uploadMedia(form: FormData): Promise<ActionResult<{ id: string }>> {
  const api = await admin();
  return toResult(async () => {
    const file = await fileOf(form);
    const m = await api.media.upload({ ...file, alt: String(form.get("alt") ?? "") });
    return { id: m.id };
  }, log);
}

export async function updateMediaAlt(id: string, alt: string): Promise<ActionResult<null>> {
  const api = await admin();
  return toResult(async () => {
    await api.media.updateAlt(id, alt);
    return null;
  }, log);
}

export async function deleteMedia(id: string): Promise<ActionResult<null>> {
  const api = await freshAdmin();
  return toResult(async () => {
    await api.media.remove(id);
    return null;
  }, log);
}

export async function uploadResume(
  form: FormData,
): Promise<ActionResult<{ version: number; updatedOn: string | null }>> {
  const api = await admin();
  return toResult(async () => {
    const r = await api.resume.upload(await fileOf(form));
    return { version: r.version, updatedOn: r.updatedOn };
  }, log);
}

export async function setMessageStatus(id: string, status: string): Promise<ActionResult<null>> {
  const api = await admin();
  return toResult(async () => {
    await api.inbox.setStatus({ id, status });
    return null;
  }, log);
}

export async function saveArticle(
  id: string | null,
  values: Record<string, unknown>,
): Promise<ActionResult<{ id: string }>> {
  const api = await admin();
  return toResult(async () => {
    if (id) {
      await api.articles.update(id, values);
      return { id };
    }
    return { id: await api.articles.create(values) };
  }, log);
}

export async function unpublishArticle(id: string, lang: string): Promise<ActionResult<null>> {
  const api = await admin();
  return toResult(async () => {
    await api.articles.unpublish(id, locale(lang));
    return null;
  }, log);
}

export async function deleteArticle(id: string): Promise<ActionResult<null>> {
  const api = await freshAdmin();
  return toResult(async () => {
    await api.articles.remove(id);
    return null;
  }, log);
}

/** The editor's live preview: the same sanitised renderer the public pages use. */
export async function previewMarkdown(md: string): Promise<ActionResult<{ html: string }>> {
  await requireOwner();
  return toResult(async () => ({ html: (await renderMarkdown(md.slice(0, 100_000))).html }), log);
}

export async function signOut(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/admin/sign-in");
}
