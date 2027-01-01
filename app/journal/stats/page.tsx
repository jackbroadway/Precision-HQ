"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { computeGroupStats } from "@/lib/supabase/stats";
import { StatCard } from "@/components/journal/StatCard";
import type { Trade } from "@/lib/supabase/types";

export default function StatsPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("trades")
      .select("*")
      .then(({ data }) => {
        setTrades((data ?? []) as Trade[]);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <p className="font-mono text-xs uppercase tracking-wide text-ink-faint">
        Loading...
      </p>
    );
  }

  const followed = trades.filter((t) => t.followed_plan);
  const didntFollow = trades.filter((t) => !t.followed_plan);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-heading text-xl uppercase tracking-wide text-ink">
        Stats
      </h1>
      <p className="mt-1 font-body text-sm text-ink-muted">
        How much plan discipline actually matters for your results.
      </p>

      {trades.length === 0 ? (
        <p className="mt-6 font-body text-sm text-ink-muted">
          Log a few trades first and your stats will show up here.
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          <StatCard title="Overall" stats={computeGroupStats(trades)} accent />
          <StatCard
            title="Followed The Plan"
            stats={computeGroupStats(followed)}
          />
          <StatCard
            title="Didn't Follow The Plan"
            stats={computeGroupStats(didntFollow)}
          />
        </div>
      )}
    </div>
  );
}
