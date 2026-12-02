// Starting a selfie or ID check. The server (start-verification Edge Function)
// creates the check for the signed in account and returns Persona's secure link.

import { supabase } from '@/lib/supabase';

export type VerificationKind = 'selfie' | 'id';

export async function startVerification(kind: VerificationKind): Promise<{ url?: string; alreadyVerified?: boolean }> {
  const { data, error } = await supabase.functions.invoke('start-verification', { body: { kind } });
  if (error) {
    // Pull the friendly message out of the function's error response if there is one.
    const ctx = (error as { context?: Response }).context;
    const body = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
    throw new Error(body?.error ?? 'Could not start verification. Try again in a minute.');
  }
  return data ?? {};
}
