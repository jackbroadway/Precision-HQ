// Supabase Edge Function: start a selfie or ID check for the signed in user.
//
// The phone calls this with its login token. WE decide which account the check
// is for (from the token), create the Persona inquiry on the server with that
// account as the reference, and send back the link to Persona's secure page.
// The phone can never start a check on behalf of someone else.
//
// Secrets (Supabase dashboard > Edge Functions > Secrets):
//   PERSONA_API_KEY          Persona API key (sandbox key while testing)
//   PERSONA_TEMPLATE_SELFIE  inquiry template id for the selfie check (itmpl_...)
//   PERSONA_TEMPLATE_ID      inquiry template id for ID + selfie (itmpl_...)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.

import { createClient } from 'npm:@supabase/supabase-js@2';

const PERSONA_API = 'https://withpersona.com/api/v1';
const PERSONA_VERSION = '2023-01-05';
const MAX_ATTEMPTS_PER_DAY = 5;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  // Who is asking? Taken from their login token, never from the request body.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: userData } = await admin.auth.getUser(token);
  const user = userData?.user;
  if (!user) return json({ error: 'Please sign in again' }, 401);

  let kind: 'selfie' | 'id';
  try {
    const body = await req.json();
    if (body?.kind !== 'selfie' && body?.kind !== 'id') throw new Error();
    kind = body.kind;
  } catch {
    return json({ error: 'kind must be "selfie" or "id"' }, 400);
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('verified, id_verified, banned')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile) return json({ error: 'Finish your profile first' }, 400);
  if (profile.banned) return json({ error: 'This account cannot be verified' }, 403);
  if ((kind === 'selfie' && profile.verified) || (kind === 'id' && profile.id_verified)) {
    return json({ alreadyVerified: true });
  }

  const { data: attempts } = await admin.rpc('verification_attempts_today', { uid: user.id });
  if ((attempts ?? 0) >= MAX_ATTEMPTS_PER_DAY) {
    return json({ error: 'Too many attempts today. Try again tomorrow.' }, 429);
  }

  const templateId = Deno.env.get(kind === 'id' ? 'PERSONA_TEMPLATE_ID' : 'PERSONA_TEMPLATE_SELFIE');
  const apiKey = Deno.env.get('PERSONA_API_KEY');
  if (!templateId || !apiKey) return json({ error: 'Verification is not set up yet' }, 503);

  const res = await fetch(`${PERSONA_API}/inquiries`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Persona-Version': PERSONA_VERSION,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      data: { attributes: { 'inquiry-template-id': templateId, 'reference-id': user.id } },
    }),
  });
  if (!res.ok) {
    console.error('Persona error', res.status, await res.text());
    return json({ error: 'Could not start verification. Try again in a minute.' }, 502);
  }
  const inquiryId: string | undefined = (await res.json())?.data?.id;
  if (!inquiryId) return json({ error: 'Could not start verification' }, 502);

  const { error } = await admin.from('verifications').insert({ user_id: user.id, kind, provider_ref: inquiryId });
  if (error) {
    console.error('DB error', error);
    return json({ error: 'Could not start verification' }, 500);
  }

  return json({ url: `https://withpersona.com/verify?inquiry-id=${encodeURIComponent(inquiryId)}` });
});
