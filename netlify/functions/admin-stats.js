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
  const goatcounterToken = process.env.GOATCOUNTER_API_TOKEN;
  const goatcounterCode = process.env.GOATCOUNTER_SITE_CODE;

  if (!supabaseUrl || !anonKey || !adminEmail || !goatcounterToken || !goatcounterCode) {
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
    const base = `https://${goatcounterCode}.goatcounter.com/api/v0`;
    const headers = { Authorization: `Bearer ${goatcounterToken}` };

    // Omitting start/end gives GoatCounter's own default window: the last
    // full 7 days up to right now, which is exactly what this box shows.
    const [totalRes, hitsRes] = await Promise.all([
      fetch(`${base}/stats/total`, { headers }),
      fetch(`${base}/stats/hits`, { headers }),
    ]);
    if (!totalRes.ok) throw new Error(`GoatCounter responded ${totalRes.status}`);
    if (!hitsRes.ok) throw new Error(`GoatCounter responded ${hitsRes.status}`);

    const totalData = await totalRes.json();
    const hitsData = await hitsRes.json();

    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        pageViews: hitsData.total ?? 0,
        uniqueSessions: totalData.total ?? 0,
        totalClicks: totalData.total_events ?? 0,
      }),
    };
  } catch (err) {
    return { statusCode: 502, body: JSON.stringify({ error: err.message }) };
  }
};
