const { getBlobStore } = require("./_blob-store");

// Shared across every visitor for the day, so this only needs to refresh
// often enough to pick up "actual" values as releases happen through the
// day — no need to hammer Finnhub per page load.
const CACHE_TTL_MS = 15 * 60 * 1000;

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

async function fetchFromFinnhub(apiKey) {
  const date = todayUTC();
  const url = `https://finnhub.io/api/v1/calendar/economic?from=${date}&to=${date}&token=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Finnhub responded ${res.status}`);
  const data = await res.json();
  const events = Array.isArray(data.economicCalendar)
    ? data.economicCalendar
    : [];

  return events
    .map((e) => ({
      time: e.time,
      country: e.country,
      event: e.event,
      impact: (e.impact || "low").toLowerCase(),
      actual: e.actual ?? null,
      estimate: e.estimate ?? null,
      previous: e.prev ?? null,
      unit: e.unit ?? "",
    }))
    .sort((a, b) => (a.time > b.time ? 1 : -1));
}

exports.handler = async () => {
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) {
    // No key configured yet — the dashboard component just hides the
    // section instead of showing something broken.
    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: "[]",
    };
  }

  const store = getBlobStore("economic-calendar");
  const cacheKey = todayUTC();
  const cached = await store.get(cacheKey, { type: "json" });
  const isFresh = cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS;

  if (isFresh) {
    return {
      statusCode: 200,
      headers: {
        "content-type": "application/json",
        "cache-control": "public, max-age=300",
      },
      body: JSON.stringify(cached.events),
    };
  }

  try {
    const events = await fetchFromFinnhub(apiKey);
    await store.setJSON(cacheKey, { events, fetchedAt: Date.now() });
    return {
      statusCode: 200,
      headers: {
        "content-type": "application/json",
        "cache-control": "public, max-age=300",
      },
      body: JSON.stringify(events),
    };
  } catch (err) {
    if (cached) {
      return {
        statusCode: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(cached.events),
      };
    }
    return { statusCode: 502, body: JSON.stringify({ error: err.message }) };
  }
};
