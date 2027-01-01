"use client";

import { useEffect, useState } from "react";
import { Eyebrow } from "./ui/Eyebrow";
import { Reveal } from "./ui/Reveal";

type Instrument = {
  symbol: string;
  label: string;
  price: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
};

// Shown until the live feed responds (or if it's ever unreachable) so the
// section never renders broken/empty — replaced by components/CoreInstruments
// once netlify/functions/market-prices.js returns real quotes.
const FALLBACK: Instrument[] = [
  {
    symbol: "XAU/USD",
    label: "Gold",
    price: 2084.24,
    change: -5.21,
    changePercent: -0.25,
    dayHigh: 2095.2,
    dayLow: 2083.1,
  },
  {
    symbol: "EUR/USD",
    label: "EUR/USD",
    price: 1.0892,
    change: 0.0002,
    changePercent: 0.02,
    dayHigh: 1.0898,
    dayLow: 1.0868,
  },
  {
    symbol: "GBP/USD",
    label: "GBP/USD",
    price: 1.275,
    change: 0.0005,
    changePercent: 0.04,
    dayHigh: 1.2765,
    dayLow: 1.2738,
  },
];

function formatPrice(symbol: string, value: number) {
  return symbol === "XAU/USD" ? value.toFixed(2) : value.toFixed(4);
}

export function CoreInstruments() {
  const [instruments, setInstruments] = useState<Instrument[]>(FALLBACK);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/.netlify/functions/market-prices")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setInstruments(data);
          setIsLive(true);
        }
      })
      .catch(() => {
        // Keep showing FALLBACK — better than a broken/empty section.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="section-y container-px">
      <div className="mx-auto max-w-2xl text-center">
        <Reveal>
          <Eyebrow>Real-Time Market Data</Eyebrow>
        </Reveal>
        <Reveal delay={0.08}>
          <h2 className="mt-4 text-h2 text-ink">Our Core Trading Instruments</h2>
        </Reveal>
        <Reveal delay={0.14}>
          <p className="mt-3 font-body text-sm text-ink-muted">
            The markets our community actively trades daily.
          </p>
        </Reveal>
      </div>

      <Reveal
        delay={0.2}
        className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3"
      >
        {instruments.map((inst) => {
          const up = inst.change >= 0;
          const range = inst.dayHigh - inst.dayLow;
          const position =
            range > 0
              ? ((inst.price - inst.dayLow) / range) * 100
              : 50;

          return (
            <div
              key={inst.symbol}
              className="rounded-lg border border-border bg-surface p-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-heading text-sm uppercase tracking-wide text-ink">
                  {inst.label}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
                  {inst.symbol} &middot; {isLive ? "Live" : "Delayed"}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-heading text-2xl text-ink">
                  {inst.symbol === "XAU/USD" ? "$" : ""}
                  {formatPrice(inst.symbol, inst.price)}
                </span>
                <span
                  className={`font-mono text-xs ${up ? "text-gold" : "text-danger"}`}
                >
                  {up ? "\u2191" : "\u2193"}{" "}
                  {formatPrice(inst.symbol, Math.abs(inst.change))}
                </span>
              </div>

              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-background">
                <div
                  className={`h-full rounded-full ${up ? "bg-gold" : "bg-danger"}`}
                  style={{ width: `${Math.min(100, Math.max(4, position))}%` }}
                />
              </div>

              <div className="mt-3 flex justify-between font-mono text-[10px] text-ink-faint">
                <span>24h Low {formatPrice(inst.symbol, inst.dayLow)}</span>
                <span>24h High {formatPrice(inst.symbol, inst.dayHigh)}</span>
              </div>
            </div>
          );
        })}
      </Reveal>
    </section>
  );
}
