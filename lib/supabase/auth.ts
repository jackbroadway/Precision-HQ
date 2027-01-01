import { supabase } from "./client";

/**
 * Sends an 8-digit one-time code to the given email. Works for both a
 * first-time signup and a returning member's login — there are no
 * passwords anywhere in this app. Whether the account actually gets
 * created is decided server-side by the "Before User Created" Auth Hook
 * (see supabase/schema.sql), which checks the email against the
 * allowed_emails table, so an unapproved email never receives a working
 * code even though this call itself always appears to succeed.
 */
export async function sendLoginCode(email: string) {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  return { error };
}

export async function verifyLoginCode(email: string, token: string) {
  const { error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  });
  return { error };
}

export async function signOut() {
  await supabase.auth.signOut();
  window.location.href = "/";
}
