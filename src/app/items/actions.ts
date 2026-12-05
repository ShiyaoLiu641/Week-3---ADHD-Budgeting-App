"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  isValidItemName,
  isValidLink,
  isValidDecision,
  revisitDateFromDays,
} from "@/lib/validation";

export type ItemFormState = { error?: string; ok?: number };

// US-1.1 — Save (park) an item. Name is required; link/note/revisit optional.
export async function createItem(
  _prev: ItemFormState,
  formData: FormData
): Promise<ItemFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const link = String(formData.get("link") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const revisitDays = String(formData.get("revisitDays") ?? "").trim();
  const revisitDate = String(formData.get("revisitDate") ?? "").trim();

  // Keep the user's typed input and show a plain message if name is empty.
  if (!isValidItemName(name)) {
    return { error: "Please type what you want to park." };
  }

  // If a link was typed, it must be a real web address.
  if (!isValidLink(link)) {
    return { error: "That link doesn't look like a web address (it should start with http:// or https://)." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Your session ended. Please log in again." };
  }

  // Work out the revisit date. A specific calendar date wins; otherwise
  // turn "wait N days" into a date (tested rule). Either one is optional.
  let revisit_at: string | null = null;
  if (revisitDate) {
    // "T09:00:00" (no Z) is parsed as local time, avoiding an off-by-one-day
    // shift from UTC midnight.
    const d = new Date(`${revisitDate}T09:00:00`);
    if (!Number.isNaN(d.getTime())) revisit_at = d.toISOString();
  } else {
    revisit_at = revisitDateFromDays(revisitDays);
  }

  const { error } = await supabase.from("items").insert({
    user_id: user.id,
    name,
    link: link || null,
    note: note || null,
    revisit_at,
  });

  if (error) {
    return { error: "Could not save. Please try again." };
  }

  revalidatePath("/items");
  return { ok: Date.now() };
}

// US-3.1 — Record / change a decision: buy | let_go | still_deciding.
export async function setDecision(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!id || !isValidDecision(decision)) return;

  const supabase = await createClient();
  // Row Level Security makes sure a user can only change their own rows.
  await supabase.from("items").update({ decision }).eq("id", id);
  revalidatePath("/items");
}

// Remove an item the user no longer wants on the list.
export async function deleteItem(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("items").delete().eq("id", id);
  revalidatePath("/items");
}

// US-4.2 — Delete all of the user's data. Destructive, so the UI confirms first.
export type DeleteAllState = { error?: string; ok?: number };

export async function deleteAllItems(
  _prev: DeleteAllState,
  _formData: FormData
): Promise<DeleteAllState> {
  const supabase = await createClient();

  // Check on the server that someone is logged in (never trust the UI alone).
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Your session ended. Please log in again." };
  }

  // Scope the delete to this user. Row Level Security enforces it too.
  const { error } = await supabase.from("items").delete().eq("user_id", user.id);

  if (error) {
    // Log the real reason for us; show the user a plain message.
    console.error("deleteAllItems failed:", error);
    return { error: "Could not delete your data. Please try again." };
  }

  revalidatePath("/items");
  return { ok: Date.now() };
}
