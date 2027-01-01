const { createClient } = require("@supabase/supabase-js");

// Same "verify the caller's own session, then check ADMIN_EMAIL" gate as
// admin-stats.js. Lists every signed-up user with their entitlements and
// journal trade count - needs the service role key since auth.admin.listUsers
// isn't reachable with the anon key.
exports.handler = async (event) => {
  const authHeader = event.headers.authorization || event.headers.Authorization;
  const accessToken = authHeader?.replace(/^Bearer\s+/i, "");
  if (!accessToken) {
    return { statusCode: 401, body: JSON.stringify({ error: "Not signed in." }) };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !adminEmail) {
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

  if (user.email?.toLowerCase() !== adminEmail.toLowerCase()) {
    return { statusCode: 403, body: JSON.stringify({ error: "Not authorized." }) };
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const authUsers = [];
    for (let page = 1; ; page++) {
      const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      authUsers.push(...data.users);
      if (data.users.length < 1000) break;
    }

    const { data: entitlements, error: entError } = await adminClient
      .from("entitlements")
      .select("email, product");
    if (entError) throw entError;

    const { data: trades, error: tradesError } = await adminClient
      .from("trades")
      .select("user_id");
    if (tradesError) throw tradesError;

    const tradeCounts = {};
    for (const t of trades) {
      tradeCounts[t.user_id] = (tradeCounts[t.user_id] || 0) + 1;
    }

    const entByEmail = {};
    for (const e of entitlements) {
      const key = e.email.toLowerCase();
      if (!entByEmail[key]) entByEmail[key] = [];
      entByEmail[key].push(e.product);
    }

    const users = authUsers
      .map((u) => ({
        id: u.id,
        email: u.email,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at || null,
        entitlements: entByEmail[u.email?.toLowerCase()] || [],
        tradeCount: tradeCounts[u.id] || 0,
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ users }),
    };
  } catch (err) {
    return { statusCode: 502, body: JSON.stringify({ error: err.message }) };
  }
};
