"use client";

import { useState } from "react";
import { signOut } from "@/lib/supabase/auth";
import { exportTrades, deleteAccount } from "@/lib/supabase/account";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  useBodyScrollLock();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleExport(format: "json" | "csv") {
    setBusy(true);
    setError("");
    try {
      await exportTrades(format);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    setError("");
    try {
      await deleteAccount();
      // deleteAccount signs out on success; the auth gate will swap to the
      // login screen on its own once the session clears.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deletion failed.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-4">
      <div className="max-h-[80dvh] w-full max-w-sm overflow-y-auto rounded-lg border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg uppercase tracking-wide text-ink">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="font-body text-sm text-ink-faint hover:text-ink"
          >
            Close
          </button>
        </div>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleExport("csv")}
            className="min-h-[44px] w-full rounded-lg border border-border-strong px-4 text-left font-body text-sm text-ink transition-colors hover:border-gold-dim disabled:opacity-60"
          >
            Export Trades (CSV)
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleExport("json")}
            className="min-h-[44px] w-full rounded-lg border border-border-strong px-4 text-left font-body text-sm text-ink transition-colors hover:border-gold-dim disabled:opacity-60"
          >
            Export Trades (JSON)
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              await signOut();
            }}
            className="min-h-[44px] w-full rounded-lg border border-border-strong px-4 text-left font-body text-sm text-ink transition-colors hover:border-gold-dim disabled:opacity-60"
          >
            Sign Out
          </button>
        </div>

        <div className="mt-6 border-t border-border pt-6">
          {!confirmingDelete ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="font-body text-sm text-danger hover:underline"
            >
              Delete My Account
            </button>
          ) : (
            <div>
              <p className="font-heading text-sm text-ink">
                Are you sure you want to delete your account?
              </p>
              <p className="mt-1.5 font-body text-sm text-ink-muted">
                You&rsquo;ll lose every trade and screenshot you&rsquo;ve
                logged, permanently. This can&rsquo;t be undone.
              </p>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="min-h-[44px] flex-1 rounded-full bg-danger px-4 font-heading text-xs uppercase tracking-wide text-background disabled:opacity-60"
                >
                  {busy ? "Deleting..." : "Yes, Delete Everything"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-[44px] flex-1 rounded-full border border-border-strong font-heading text-xs uppercase tracking-wide text-ink"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          {error && (
            <p className="mt-3 font-body text-sm text-danger">{error}</p>
          )}
        </div>
      </div>
    </div>
  );
}
