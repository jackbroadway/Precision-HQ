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
  series: number[];
};

const META: Record<string, { icon: string; iconBg: string }> = {
  "XAU/USD": { icon: "AU", iconBg: "bg-amber-500" },
  "EUR/USD": { icon: "\u20ac", iconBg: "bg-blue-500" },
  "GBP/USD": { icon: "\u00a3", iconBg: "bg-cyan-500" },
};

// Shown until the live feed responds (or if it's ever unreachable) so the
// section never renders broken/empty — replaced by real Twelve Data quotes
// (including a real short price history for the sparkline) once
// netlify/functions/market-prices.js has a TWELVEDATA_API_KEY to work with.
const FALLBACK: Instrument[] = [
  {
    symbol: "XAU/USD",
    label: "Gold",
    price: 2084.24,
    change: -5.21,
    changePercent: -0.25,
    dayHigh: 2095.2,
    dayLow: 2083.1,
    series: [2095, 2092, 2090, 2093, 2089, 2086, 2088, 2084],
  },
  {
    symbol: "EUR/USD",
    label: "EUR/USD",
    price: 1.0892,
    change: 0.0002,
    changePercent: 0.02,
    dayHigh: 1.0898,
    dayLow: 1.0868,
    series: [1.0868, 1.0871, 1.0875, 1.088, 1.0883, 1.0887, 1.089, 1.0892],
  },
  {
    symbol: "GBP/USD",
    label: "GBP/USD",
    price: 1.275,
    change: 0.0005,
    changePercent: 0.04,
    dayHigh: 1.2765,
    dayLow: 1.2738,
    series: [1.2738, 1.2745, 1.2742, 1.2748, 1.2752, 1.2749, 1.2751, 1.275],
  },
];

function formatPrice(symbol: string, value: number) {
  return symbol === "XAU/USD" ? value.toFixed(2) : value.toFixed(4);
}

function Sparkline({ series, up }: { series: number[]; up: boolean }) {
  if (series.length < 2) return null;
  const width = 200;
  const height = 48;
  const min = Math.min(...series);
  const max = Math.max(...series);
  const range = max - min || 1;

  const points = series.map((value, i) => {
    const x = (i / (series.length - 1)) * width;
    const y = height - ((value - min) / range) * height;
    return [x, y] as const;
  });

  const linePath = points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`)
    .join(" ");
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;
  const color = up ? "rgb(52 211 153)" : "rgb(248 113 113)";
  const gradientId = `spark-${up ? "up" : "down"}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="mt-4 h-12 w-full"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth={2} />
    </svg>
  );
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
          <h2 className="mt-4 text-h2 font-semibold normal-case tracking-normal text-ink">
            Our Core Trading Instruments
          </h2>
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
          const meta = META[inst.symbol] ?? { icon: "?", iconBg: "bg-gold" };

          return (
            <div
              key={inst.symbol}
              className="rounded-lg border border-border bg-surface p-5"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-heading text-xs text-background ${meta.iconBg}`}
                >
                  {meta.icon}
                </span>
                <span className="font-heading text-sm normal-case tracking-normal text-ink">
                  {inst.label}
                </span>
              </div>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wide text-ink-faint">
                {inst.symbol} &middot; {isLive ? "Live" : "Delayed"}
              </p>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-heading text-2xl normal-case text-ink">
                  {inst.symbol === "XAU/USD" ? "$" : ""}
                  {formatPrice(inst.symbol, inst.price)}
                </span>
                <span
                  className={`font-mono text-xs ${up ? "text-emerald-400" : "text-danger"}`}
                >
                  {up ? "\u2191" : "\u2193"}{" "}
                  {formatPrice(inst.symbol, Math.abs(inst.change))}
                </span>
              </div>

              <Sparkline series={inst.series} up={up} />

              <div className="mt-3 flex justify-between font-mono text-[10px] text-ink-faint">
                <span>24h High {formatPrice(inst.symbol, inst.dayHigh)}</span>
                <span>24h Low {formatPrice(inst.symbol, inst.dayLow)}</span>
              </div>
            </div>
          );
        })}
      </Reveal>
    </section>
  );
}
