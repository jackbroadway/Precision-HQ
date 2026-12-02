// Supabase Edge Function: permanently delete the signed in user's account.
//
// Required by Apple (in app account deletion) and by data protection laws.
// Removes their photos from storage, then deletes the login. The database
// cascades from there: profile, swipes, matches, messages, games, results,
// verifications and notifications all go with it.
//
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.

import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  // Only ever deletes the account the login token belongs to.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data } = await admin.auth.getUser(token);
  const user = data?.user;
  if (!user) return json({ error: 'Please sign in again' }, 401);

  // Photos live in photos/<user id>/...
  const { data: files } = await admin.storage.from('photos').list(user.id, { limit: 100 });
  if (files?.length) {
    const { error } = await admin.storage.from('photos').remove(files.map((f) => `${user.id}/${f.name}`));
    if (error) {
      console.error('photo delete failed', error);
      return json({ error: 'Could not delete your photos. Try again.' }, 500);
    }
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error('user delete failed', error);
    return json({ error: 'Could not delete your account. Try again.' }, 500);
  }
  return json({ deleted: true });
});
