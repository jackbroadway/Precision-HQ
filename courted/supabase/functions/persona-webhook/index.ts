// Supabase Edge Function: Persona tells us the result of a check.
//
// Every request is checked against Persona's signature (HMAC SHA256 of
// "timestamp.body" with our webhook secret) and must be recent, so nobody can
// fake or replay a "verified" message. Only then do we update the profile,
// through the server only apply_verification() database function.
//
// Deploy with JWT verification OFF (Persona doesn't send a Supabase token):
// supabase/config.toml has verify_jwt = false for this function.
//
// Secrets: PERSONA_WEBHOOK_SECRET (wbhsec_...). SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY are provided automatically.

import { createClient } from 'npm:@supabase/supabase-js@2';

const MAX_AGE_SECONDS = 5 * 60;

// Persona inquiry events -> our verification status
const STATUS: Record<string, string> = {
  'inquiry.completed': 'pending', // finished, waiting for Persona's decision
  'inquiry.marked-for-review': 'needs_review',
  'inquiry.approved': 'approved',
  'inquiry.declined': 'declined',
  'inquiry.failed': 'declined',
  'inquiry.expired': 'expired',
};

const enc = new TextEncoder();

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Header looks like "t=1700000000,v1=abc123". During secret rotation Persona
 * sends one pair per active secret, separated by spaces: accept if any matches.
 */
async function signatureValid(header: string, body: string, secret: string): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  for (const pair of header.trim().split(/\s+/)) {
    const parts = Object.fromEntries(pair.split(',').map((kv) => kv.split('=', 2) as [string, string]));
    const t = Number(parts.t);
    if (!parts.v1 || !Number.isFinite(t) || Math.abs(now - t) > MAX_AGE_SECONDS) continue;
    if (safeEqual(await hmacHex(secret, `${parts.t}.${body}`), parts.v1)) return true;
  }
  return false;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const secret = Deno.env.get('PERSONA_WEBHOOK_SECRET');
  if (!secret) return new Response('Not configured', { status: 503 });

  const raw = await req.text(); // the exact bytes Persona signed
  if (!(await signatureValid(req.headers.get('Persona-Signature') ?? '', raw, secret))) {
    return new Response('Invalid signature', { status: 401 });
  }

  let name: string | undefined;
  let inquiryId: string | undefined;
  try {
    const event = JSON.parse(raw);
    name = event?.data?.attributes?.name;
    inquiryId = event?.data?.attributes?.payload?.data?.id;
  } catch {
    return new Response('Bad JSON', { status: 400 });
  }

  const status = name ? STATUS[name] : undefined;
  if (!status || !inquiryId) return new Response('Ignored', { status: 200 });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const { error } = await admin.rpc('apply_verification', { ref: inquiryId, new_status: status });
  if (error) {
    // Checks we didn't start (e.g. made in the Persona dashboard) are ignored.
    if (/Unknown verification/.test(error.message)) return new Response('Ignored', { status: 200 });
    console.error('apply_verification failed', error);
    return new Response('Error', { status: 500 }); // Persona will retry
  }
  return new Response('OK', { status: 200 });
});
