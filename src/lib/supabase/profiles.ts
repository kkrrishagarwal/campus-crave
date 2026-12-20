import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { SupabaseProfileRow } from "@/types/college";

export async function fetchUserProfile(
  userId: string
): Promise<SupabaseProfileRow | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load profile: ${error.message}`);
  }
  return (data as SupabaseProfileRow | null) ?? null;
}

export async function upsertUserProfile(
  payload: Omit<SupabaseProfileRow, "created_at" | "updated_at">
): Promise<SupabaseProfileRow> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        ...payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to save profile: ${error.message}`);
  }
  return data as SupabaseProfileRow;
}
