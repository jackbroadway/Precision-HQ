import { supabase } from "./client";

export async function getMyName(): Promise<string | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name")
    .maybeSingle();

  if (error || !data) return null;
  return data.full_name;
}

export async function setMyName(fullName: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const { error } = await supabase
    .from("profiles")
    .upsert({ user_id: user.id, full_name: fullName, updated_at: new Date().toISOString() });

  if (error) throw error;
}
