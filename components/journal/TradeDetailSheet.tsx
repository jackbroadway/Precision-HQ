"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { TradeForm } from "./TradeForm";
import { TradeThumbnail } from "./TradeThumbnail";
import type { Trade } from "@/lib/supabase/types";

type Props = {
  trade: Trade;
  onClose: () => void;
  onChanged: () => void;
};

export function TradeDetailSheet({ trade, onClose, onChanged }: Props) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setBusy(true);
    setError("");
    try {
      if (trade.screenshot_path) {
        await supabase.storage
          .from("trade-screenshots")
          .remove([trade.screenshot_path]);
      }
      const { error: deleteError } = await supabase
        .from("trades")
        .delete()
        .eq("id", trade.id);
      if (deleteError) throw deleteError;
      onChanged();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete this trade.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end bg-black/60 sm:items-center sm:justify-center">
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-lg border border-border bg-surface p-6 sm:max-w-xl sm:rounded-lg">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg uppercase tracking-wide text-ink">
            {trade.pair}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="font-body text-sm text-ink-faint hover:text-ink"
          >
            Close
          </button>
        </div>

        {editing ? (
          <div className="mt-6">
            <TradeForm
              trade={trade}
              onSaved={() => {
                onChanged();
                onClose();
              }}
              onCancel={() => setEditing(false)}
            />
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4 font-body text-sm">
              <Field label="Direction" value={trade.direction} />
              <Field label="Session" value={trade.session} />
              <Field label="Risk %" value={`${trade.risk_percent}%`} />
              <Field
                label="Result"
                value={`${trade.result_r > 0 ? "+" : ""}${trade.result_r}R`}
              />
              <Field label="Setup Tag" value={trade.setup_tag ?? "—"} />
              <Field label="Emotion" value={trade.emotion ?? "—"} />
              <Field
                label="Followed Plan"
                value={trade.followed_plan ? "Yes" : "No"}
              />
              <Field
                label="Logged"
                value={new Date(trade.created_at).toLocaleDateString()}
              />
            </div>

            {trade.notes && (
              <div>
                <p className="font-mono text-xs uppercase tracking-wide text-ink-faint">
                  Notes
                </p>
                <p className="mt-1 whitespace-pre-wrap font-body text-sm text-ink-muted">
                  {trade.notes}
                </p>
              </div>
            )}

            {trade.screenshot_path && (
              <div>
                <p className="font-mono text-xs uppercase tracking-wide text-ink-faint">
                  Screenshot
                </p>
                <div className="mt-2">
                  <TradeThumbnail path={trade.screenshot_path} />
                </div>
              </div>
            )}

            {error && (
              <p className="font-body text-sm text-danger">{error}</p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="min-h-[44px] flex-1 rounded-full border border-border-strong font-heading text-xs uppercase tracking-wide text-ink"
              >
                Edit
              </button>
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="min-h-[44px] flex-1 rounded-full border border-danger font-heading text-xs uppercase tracking-wide text-danger"
                >
                  Delete
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="min-h-[44px] flex-1 rounded-full bg-danger font-heading text-xs uppercase tracking-wide text-background disabled:opacity-60"
                >
                  {busy ? "Deleting..." : "Confirm Delete"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
        {label}
      </p>
      <p className="mt-0.5 text-ink">{value}</p>
    </div>
  );
}
