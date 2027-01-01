"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { TradeThumbnail } from "@/components/journal/TradeThumbnail";
import { TradeDetailSheet } from "@/components/journal/TradeDetailSheet";
import { formatResult } from "@/lib/supabase/format";
import type { Trade } from "@/lib/supabase/types";

export default function MyTradesPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Trade | null>(null);

  const loadTrades = useCallback(async () => {
    const { data } = await supabase
      .from("trades")
      .select("*")
      .order("created_at", { ascending: false });
    setTrades((data ?? []) as Trade[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTrades();
  }, [loadTrades]);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-heading text-xl uppercase tracking-wide text-ink">
        My Trades
      </h1>
      <p className="mt-1 font-body text-sm text-ink-muted">
        {trades.length} logged
      </p>

      <div className="mt-6 space-y-3">
        {loading && (
          <p className="font-mono text-xs uppercase tracking-wide text-ink-faint">
            Loading...
          </p>
        )}

        {!loading && trades.length === 0 && (
          <p className="font-body text-sm text-ink-muted">
            Nothing logged yet. Head to Log Trade to add your first one.
          </p>
        )}

        {trades.map((trade) => (
          <button
            key={trade.id}
            type="button"
            onClick={() => setSelected(trade)}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left transition-colors hover:border-gold-dim"
          >
            {trade.screenshot_path ? (
              <TradeThumbnail path={trade.screenshot_path} />
            ) : (
              <div className="h-14 w-14 shrink-0 rounded-lg bg-surface-raised" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading text-sm normal-case tracking-normal text-ink">
                  {trade.pair}
                </span>
                <span
                  className={`font-mono text-sm ${
                    trade.result_value >= 0 ? "text-gold" : "text-danger"
                  }`}
                >
                  {formatResult(trade)}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 font-body text-xs text-ink-faint">
                <span>{trade.direction}</span>
                <span>&middot;</span>
                <span>{trade.session}</span>
                <span>&middot;</span>
                <span>
                  {new Date(trade.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {selected && (
        <TradeDetailSheet
          trade={selected}
          onClose={() => setSelected(null)}
          onChanged={loadTrades}
        />
      )}
    </div>
  );
}
