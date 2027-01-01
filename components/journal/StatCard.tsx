import { Fragment } from "react";
import { CURRENCIES, isCurrencyUnit } from "@/lib/supabase/types";
import type { GroupStats, UnitStats } from "@/lib/supabase/stats";

function formatAmount(value: number, unit: UnitStats["unit"], showPlus = false) {
  const sign = value < 0 ? "-" : showPlus && value > 0 ? "+" : "";
  const symbol = isCurrencyUnit(unit) ? CURRENCIES[unit] : "";
  return `${sign}${symbol}${Math.abs(value).toFixed(2)}`;
}

export function StatCard({
  title,
  stats,
  accent = false,
}: {
  title: string;
  stats: GroupStats;
  accent?: boolean;
}) {
  const mixed = stats.results.length > 1;
  const rows: (UnitStats | null)[] = stats.results.length
    ? stats.results
    : [null];

  return (
    <div
      className={`rounded-2xl border p-5 transition-colors ${
        accent
          ? "border-gold-dim/40 bg-gold/5 shadow-[0_0_40px_-20px_rgba(201,160,106,0.5)]"
          : "border-border bg-surface"
      }`}
    >
      <p className="font-heading text-sm normal-case tracking-normal text-ink">
        {title}
      </p>
      <p className="mt-1 font-mono text-xs text-ink-faint">
        {stats.count} trade{stats.count === 1 ? "" : "s"}
      </p>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
            Win Rate
          </p>
          <p className="mt-1 font-heading text-xl text-ink sm:text-2xl">
            {stats.count ? `${stats.winRate.toFixed(0)}%` : "—"}
          </p>
        </div>
        {rows.map((row, i) => {
          const label = row && isCurrencyUnit(row.unit) ? "Profit" : "R";
          return (
            <Fragment key={row?.unit ?? "empty"}>
              {i > 0 && <div aria-hidden="true" />}
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
                  Avg {label}
                </p>
                <p className="mt-1 whitespace-nowrap font-heading text-xl text-ink sm:text-2xl">
                  {row ? formatAmount(row.avgResult, row.unit) : "—"}
                </p>
                {mixed && row && (
                  <p className="mt-0.5 font-mono text-[10px] text-ink-faint">
                    {row.count} trade{row.count === 1 ? "" : "s"}
                  </p>
                )}
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
                  Total {label}
                </p>
                <p
                  className={`mt-1 whitespace-nowrap font-heading text-xl sm:text-2xl ${
                    !row || row.totalResult >= 0 ? "text-gold" : "text-danger"
                  }`}
                >
                  {row ? formatAmount(row.totalResult, row.unit, true) : "—"}
                </p>
              </div>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
