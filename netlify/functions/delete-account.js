const { createClient } = require("@supabase/supabase-js");

// Deleting a Supabase auth user requires the service-role key, which must
// never reach the browser. This function holds it instead: it verifies the
// caller's own access token first, then only ever deletes that exact user.
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "method not allowed" };
  }

  const authHeader = event.headers.authorization || event.headers.Authorization;
  const accessToken = authHeader?.replace(/^Bearer\s+/i, "");
  if (!accessToken) {
    return { statusCode: 401, body: JSON.stringify({ error: "Not signed in." }) };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Supabase environment variables not configured." }),
    };
  }

  const callerClient = createClient(supabaseUrl, anonKey);
  const {
    data: { user },
    error: userError,
  } = await callerClient.auth.getUser(accessToken);

  if (userError || !user) {
    return { statusCode: 401, body: JSON.stringify({ error: "Invalid session." }) };
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Best-effort screenshot cleanup — trades/weekly_reviews rows cascade
  // automatically via their foreign keys, but storage objects don't.
  const { data: files } = await adminClient.storage
    .from("trade-screenshots")
    .list(user.id);
  if (files && files.length > 0) {
    await adminClient.storage
      .from("trade-screenshots")
      .remove(files.map((f) => `${user.id}/${f.name}`));
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);
  if (deleteError) {
    return { statusCode: 500, body: JSON.stringify({ error: deleteError.message }) };
  }

  return { statusCode: 200, body: JSON.stringify({ ok: true }) };
};
