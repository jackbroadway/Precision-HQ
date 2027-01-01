import { createClient } from "@supabase/supabase-js";

// Falls back to an obviously-fake placeholder so the static export can
// still build (and so createClient doesn't throw) before the real
// NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY env vars are set
// in Netlify. Without the real values, every Supabase call below simply
// fails at runtime instead — nothing here silently talks to a real backend.
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
