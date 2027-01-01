import type { GroupStats } from "@/lib/supabase/stats";

export function StatCard({
  title,
  stats,
  accent = false,
}: {
  title: string;
  stats: GroupStats;
  accent?: boolean;
}) {
  const resultLabel =
    stats.unit === "currency"
      ? "Profit"
      : stats.unit === "mixed"
        ? "Result"
        : "R";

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
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
            Avg {resultLabel}
          </p>
          <p className="mt-1 font-heading text-xl text-ink sm:text-2xl">
            {stats.count
              ? `${stats.unit === "currency" ? "$" : ""}${stats.avgResult.toFixed(2)}`
              : "—"}
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
            Total {resultLabel}
          </p>
          <p
            className={`mt-1 font-heading text-xl sm:text-2xl ${
              stats.totalResult >= 0 ? "text-gold" : "text-danger"
            }`}
          >
            {stats.count
              ? `${stats.totalResult > 0 ? "+" : ""}${stats.unit === "currency" ? "$" : ""}${stats.totalResult.toFixed(2)}`
              : "—"}
          </p>
        </div>
      </div>
    </div>
  );
}
