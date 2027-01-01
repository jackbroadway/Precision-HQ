const { createClient } = require("@supabase/supabase-js");

// Mirrors the same "verify the caller's own Supabase session first" pattern
// as delete-account.js, then checks the verified email against ADMIN_EMAIL
// before returning anything — site-wide traffic numbers shouldn't be
// fetchable by any other signed-in /journal member, only Jack.
exports.handler = async (event) => {
  const authHeader = event.headers.authorization || event.headers.Authorization;
  const accessToken = authHeader?.replace(/^Bearer\s+/i, "");
  if (!accessToken) {
    return { statusCode: 401, body: JSON.stringify({ error: "Not signed in." }) };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;
  const plausibleApiKey = process.env.PLAUSIBLE_API_KEY;
  const siteId = process.env.PLAUSIBLE_SITE_ID || "precisionhq.io";

  if (!supabaseUrl || !anonKey || !adminEmail || !plausibleApiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Analytics environment variables not configured." }),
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

  if (user.email?.toLowerCase() !== adminEmail.toLowerCase()) {
    return { statusCode: 403, body: JSON.stringify({ error: "Not authorized." }) };
  }

  try {
    const res = await fetch(
      `https://plausible.io/api/v1/stats/aggregate?site_id=${encodeURIComponent(siteId)}&period=7d&metrics=visitors,pageviews,events`,
      { headers: { Authorization: `Bearer ${plausibleApiKey}` } }
    );
    if (!res.ok) throw new Error(`Plausible responded ${res.status}`);
    const data = await res.json();

    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        pageViews: data.results?.pageviews?.value ?? 0,
        uniqueSessions: data.results?.visitors?.value ?? 0,
        totalClicks: data.results?.events?.value ?? 0,
      }),
    };
  } catch (err) {
    return { statusCode: 502, body: JSON.stringify({ error: err.message }) };
  }
};
