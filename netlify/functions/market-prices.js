const { getBlobStore } = require("./_blob-store");

// Twelve Data's free tier has a tight daily request quota, so every
// visitor must not trigger its own API call — this caches the result in
// Netlify Blobs and only re-fetches once the cache is older than this.
const CACHE_TTL_MS = 5 * 60 * 1000;

const SYMBOLS = [
  { symbol: "XAU/USD", label: "Gold" },
  { symbol: "EUR/USD", label: "EUR/USD" },
  { symbol: "GBP/USD", label: "GBP/USD" },
];

async function fetchSeries(symbol, apiKey) {
  // Last ~8 hours of hourly closes for the sparkline — real history, not a
  // fabricated shape, so it's fine to show even while labelled "Live".
  const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(symbol)}&interval=1h&outputsize=8&apikey=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data.values)) return [];
  return data.values
    .map((v) => Number(v.close))
    .reverse();
}

async function fetchFromTwelveData(apiKey) {
  const symbolParam = SYMBOLS.map((s) => s.symbol).join(",");
  const url = `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(symbolParam)}&apikey=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Twelve Data responded ${res.status}`);
  const data = await res.json();

  return Promise.all(
    SYMBOLS.map(async ({ symbol, label }) => {
      const quote = SYMBOLS.length === 1 ? data : data[symbol];
      if (!quote || quote.code) return null;
      const series = await fetchSeries(symbol, apiKey);
      return {
        symbol,
        label,
        price: Number(quote.close),
        change: Number(quote.change),
        changePercent: Number(quote.percent_change),
        dayHigh: Number(quote.high),
        dayLow: Number(quote.low),
        series: series.length >= 2 ? series : [Number(quote.close)],
      };
    })
  ).then((results) => results.filter(Boolean));
}

exports.handler = async () => {
  const apiKey = process.env.TWELVEDATA_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      // Empty array — the homepage component falls back to its own
      // placeholder data and labels it "Delayed" instead of breaking.
      body: "[]",
    };
  }

  const store = getBlobStore("market-prices");
  const cached = await store.get("latest", { type: "json" });
  const isFresh = cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS;

  if (isFresh) {
    return {
      statusCode: 200,
      headers: { "content-type": "application/json", "cache-control": "public, max-age=60" },
      body: JSON.stringify(cached.instruments),
    };
  }

  try {
    const instruments = await fetchFromTwelveData(apiKey);
    await store.setJSON("latest", { instruments, fetchedAt: Date.now() });
    return {
      statusCode: 200,
      headers: { "content-type": "application/json", "cache-control": "public, max-age=60" },
      body: JSON.stringify(instruments),
    };
  } catch (err) {
    // Serve the last good cache rather than nothing, even if it's stale.
    if (cached) {
      return {
        statusCode: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(cached.instruments),
      };
    }
    return { statusCode: 502, body: JSON.stringify({ error: err.message }) };
  }
};
