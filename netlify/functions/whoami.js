const { createClient } = require("@supabase/supabase-js");

// Tells the caller whether they're the admin, without exposing ADMIN_EMAIL
// itself to the client - used to decide whether to show the Admin nav
// item in the dashboard sidebar. Actual admin data access is still
// re-checked independently by admin-stats.js and admin-users.js.
exports.handler = async (event) => {
  const authHeader = event.headers.authorization || event.headers.Authorization;
  const accessToken = authHeader?.replace(/^Bearer\s+/i, "");
  if (!accessToken) {
    return { statusCode: 401, body: JSON.stringify({ error: "Not signed in." }) };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!supabaseUrl || !anonKey) {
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

  const isAdmin = !!adminEmail && user.email?.toLowerCase() === adminEmail.toLowerCase();

  return {
    statusCode: 200,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ isAdmin }),
  };
};
