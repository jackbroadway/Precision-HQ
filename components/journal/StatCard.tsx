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
  return (
    <div
      className={`rounded-lg border p-5 ${
        accent ? "border-gold-dim/40 bg-gold/5" : "border-border bg-surface"
      }`}
    >
      <p className="font-heading text-sm uppercase tracking-wide text-ink">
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
            Avg R
          </p>
          <p className="mt-1 font-heading text-xl text-ink sm:text-2xl">
            {stats.count ? stats.avgR.toFixed(2) : "—"}
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
            Total R
          </p>
          <p
            className={`mt-1 font-heading text-xl sm:text-2xl ${
              stats.totalR >= 0 ? "text-gold" : "text-danger"
            }`}
          >
            {stats.count
              ? `${stats.totalR > 0 ? "+" : ""}${stats.totalR.toFixed(2)}`
              : "—"}
          </p>
        </div>
      </div>
    </div>
  );
}
