"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/useSession";
import { computeGroupStats } from "@/lib/supabase/stats";
import { StatCard } from "@/components/journal/StatCard";
import { getWeekStart, addDays, toDateKey, formatWeekRange } from "@/lib/supabase/week";
import type { Trade } from "@/lib/supabase/types";

export default function WeeklyReviewPage() {
  const { session } = useSession();
  const [weekOffset, setWeekOffset] = useState(0);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [reflection, setReflection] = useState("");
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle"
  );

  const weekStart = addDays(getWeekStart(new Date()), -7 * weekOffset);
  const weekEnd = addDays(weekStart, 7);
  const weekKey = toDateKey(weekStart);

  const loadWeek = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    const [{ data: tradeRows }, { data: review }] = await Promise.all([
      supabase
        .from("trades")
        .select("*")
        .gte("created_at", weekStart.toISOString())
        .lt("created_at", weekEnd.toISOString()),
      supabase
        .from("weekly_reviews")
        .select("*")
        .eq("week_start", weekKey)
        .maybeSingle(),
    ]);
    setTrades((tradeRows ?? []) as Trade[]);
    setReflection(review?.reflection ?? "");
    setLoading(false);
    setSaveState("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekKey, session]);

  useEffect(() => {
    loadWeek();
  }, [loadWeek]);

  async function handleSaveReflection() {
    if (!session) return;
    setSaveState("saving");
    await supabase.from("weekly_reviews").upsert(
      {
        user_id: session.user.id,
        week_start: weekKey,
        reflection,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,week_start" }
    );
    setSaveState("saved");
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-heading text-xl uppercase tracking-wide text-ink">
        Weekly Review
      </h1>

      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setWeekOffset((w) => w + 1)}
          className="font-mono text-xs uppercase tracking-wide text-ink-faint transition-colors hover:text-gold"
        >
          &larr; Prev
        </button>
        <span className="font-body text-sm text-ink">
          {formatWeekRange(weekStart)}
          {weekOffset === 0 && (
            <span className="ml-2 text-xs text-gold">This Week</span>
          )}
        </span>
        <button
          type="button"
          onClick={() => setWeekOffset((w) => Math.max(0, w - 1))}
          disabled={weekOffset === 0}
          className="font-mono text-xs uppercase tracking-wide text-ink-faint transition-colors hover:text-gold disabled:opacity-30"
        >
          Next &rarr;
        </button>
      </div>

      {loading ? (
        <p className="mt-6 font-mono text-xs uppercase tracking-wide text-ink-faint">
          Loading...
        </p>
      ) : (
        <>
          <div className="mt-6">
            {trades.length === 0 ? (
              <p className="font-body text-sm text-ink-muted">
                No trades logged this week.
              </p>
            ) : (
              <StatCard title="This Week" stats={computeGroupStats(trades)} accent />
            )}
          </div>

          <div className="mt-6">
            <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
              Reflection
            </label>
            <textarea
              rows={6}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="What went well this week? What needs work?"
              className="mt-2 w-full rounded-sm border border-border-strong bg-transparent px-4 py-3 font-body text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveReflection}
              disabled={saveState === "saving"}
              className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-gold to-gold-bright shadow-[0_0_30px_-8px_rgba(201,160,106,0.65)] px-7 font-heading text-sm normal-case tracking-normal text-background transition-shadow hover:shadow-[0_0_40px_-6px_rgba(201,160,106,0.85)] disabled:opacity-60"
            >
              {saveState === "saving"
                ? "Saving..."
                : saveState === "saved"
                  ? "Saved"
                  : "Save Reflection"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
