const Stripe = require("stripe");
const { createClient } = require("@supabase/supabase-js");

// Grants indicator access automatically the moment someone pays via the
// Sniper indicator's Stripe Payment Link. There's only one Stripe product
// today, so every completed checkout is treated as an indicator purchase —
// revisit this if a second paid product is added via Stripe later.
exports.handler = async (event) => {
  const signature = event.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!signature || !webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return { statusCode: 500, body: "Stripe webhook environment variables not configured." };
  }

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body, "base64")
    : event.body;

  // Never needs to call Stripe's API, only verify its signature locally, so
  // this doesn't need a real secret key — just something to construct the
  // client with.
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_not_used");

  let stripeEvent;
  try {
    stripeEvent = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    return { statusCode: 400, body: `Webhook signature verification failed: ${err.message}` };
  }

  if (stripeEvent.type !== "checkout.session.completed") {
    return { statusCode: 200, body: "ignored" };
  }

  const session = stripeEvent.data.object;
  const email = (session.customer_details?.email || session.customer_email || "")
    .trim()
    .toLowerCase();

  if (!email) {
    return { statusCode: 200, body: "no email on session" };
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error } = await adminClient
    .from("entitlements")
    .upsert(
      { email, product: "indicator", source: "stripe" },
      { onConflict: "email,product" }
    );

  if (error) {
    return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
  }

  return { statusCode: 200, body: "ok" };
};
