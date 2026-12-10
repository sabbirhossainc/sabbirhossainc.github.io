"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "../guard";
import { markSkimmed } from "./translation";

/** bn9: the owner says they have read the Bangla. */
export async function markSkimmedAction(): Promise<void> {
  await requireOwner();
  await markSkimmed();
  revalidatePath("/admin");
}
