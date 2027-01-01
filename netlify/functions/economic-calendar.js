const { getBlobStore } = require("./_blob-store");

// Shared across every visitor for the day, so this only needs to refresh
// often enough to pick up "actual" values as releases happen through the
// day — no need to hammer Finnhub per page load.
const CACHE_TTL_MS = 15 * 60 * 1000;

// The two sessions referenced elsewhere in the app (London / New York) -
// these are the bank holidays worth calling out when there's little/no
// news, since that's usually why.
const HOLIDAY_COUNTRIES = [
  { code: "GB", label: "United Kingdom" },
  { code: "US", label: "United States" },
];

function todayInTimeZone(timeZone) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function fetchFromFinnhub(apiKey, date) {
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

async function fetchHolidays(date) {
  const year = date.slice(0, 4);
  const results = await Promise.all(
    HOLIDAY_COUNTRIES.map(async ({ code, label }) => {
      try {
        const res = await fetch(
          `https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`,
        );
        if (!res.ok) return null;
        const list = await res.json();
        const todayHoliday = Array.isArray(list)
          ? list.find((h) => h.date === date)
          : null;
        return todayHoliday
          ? { country: label, name: todayHoliday.localName }
          : null;
      } catch {
        return null;
      }
    }),
  );
  return results.filter(Boolean);
}

exports.handler = async () => {
  const apiKey = process.env.FINNHUB_API_KEY;
  const date = todayInTimeZone("Europe/London");

  const store = getBlobStore("economic-calendar");
  const cached = await store.get(date, { type: "json" });
  const isFresh = cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS;

  if (isFresh) {
    return {
      statusCode: 200,
      headers: {
        "content-type": "application/json",
        "cache-control": "public, max-age=300",
      },
      body: JSON.stringify({ events: cached.events, holidays: cached.holidays }),
    };
  }

  try {
    const [events, holidays] = await Promise.all([
      apiKey ? fetchFromFinnhub(apiKey, date) : Promise.resolve([]),
      fetchHolidays(date),
    ]);
    await store.setJSON(date, { events, holidays, fetchedAt: Date.now() });
    return {
      statusCode: 200,
      headers: {
        "content-type": "application/json",
        "cache-control": "public, max-age=300",
      },
      body: JSON.stringify({ events, holidays }),
    };
  } catch (err) {
    if (cached) {
      return {
        statusCode: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          events: cached.events,
          holidays: cached.holidays,
        }),
      };
    }
    return { statusCode: 502, body: JSON.stringify({ error: err.message }) };
  }
};
