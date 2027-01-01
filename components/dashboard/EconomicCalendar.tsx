"use client";

import { useEffect, useState } from "react";

type CalendarEvent = {
  time: string;
  country: string;
  event: string;
  impact: "low" | "medium" | "high" | string;
  actual: number | string | null;
  estimate: number | string | null;
  previous: number | string | null;
  unit: string;
};

type Holiday = {
  country: string;
  name: string;
};

const IMPACT_STYLES: Record<string, string> = {
  high: "border-danger/40 bg-danger/10 text-danger",
  medium: "border-gold/40 bg-gold/10 text-gold",
  low: "border-border-strong bg-surface-raised text-ink-faint",
};

function formatTime(time: string) {
  const d = new Date(time.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  });
}

export function EconomicCalendar() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/.netlify/functions/economic-calendar")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.events)) setEvents(data.events);
        if (Array.isArray(data.holidays)) setHolidays(data.holidays);
      })
      .catch(() => {
        // Just show nothing rather than a broken section.
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!loaded || (events.length === 0 && holidays.length === 0)) return null;

  return (
    <div className="mt-6 rounded-lg border border-border bg-surface p-4">
      <p className="font-mono text-xs uppercase tracking-wide text-ink-faint">
        Today&rsquo;s Economic Events{" "}
        <span className="text-ink-faint/70">(UK Time)</span>
      </p>

      {holidays.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {holidays.map((h) => (
            <div key={h.country} className="flex items-start gap-2">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-gold" aria-hidden="true" />
              <p className="font-body text-sm text-ink-muted whitespace-nowrap">
                {h.country} Bank Holiday: {h.name}
              </p>
            </div>
          ))}
          {events.length === 0 && (
            <div className="flex items-start gap-2">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-gold" aria-hidden="true" />
              <p className="font-body text-sm text-ink-muted whitespace-nowrap">
                Lighter news flow expected today.
              </p>
            </div>
          )}
        </div>
      )}

      {events.length > 0 && (
        <div className="mt-3 space-y-2">
          {events.map((e, i) => (
            <div
              key={`${e.time}-${i}`}
              className="flex items-center gap-3 font-body text-sm"
            >
              <span className="w-16 shrink-0 whitespace-nowrap font-mono text-xs text-ink-faint">
                {formatTime(e.time)}
              </span>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ${
                  IMPACT_STYLES[e.impact] || IMPACT_STYLES.low
                }`}
              >
                {e.impact}
              </span>
              <span className="shrink-0 font-mono text-xs text-ink-faint">
                {e.country}
              </span>
              <span className="min-w-0 flex-1 truncate text-ink">
                {e.event}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
