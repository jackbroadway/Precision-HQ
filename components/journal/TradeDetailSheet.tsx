"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { TradeForm } from "./TradeForm";
import { TradeThumbnail } from "./TradeThumbnail";
import { ShareTradeCard } from "./ShareTradeCard";
import { formatRisk, formatResult } from "@/lib/supabase/format";
import { captureAndShare } from "@/lib/shareTradeImage";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";
import type { Trade } from "@/lib/supabase/types";

type Props = {
  trade: Trade;
  onClose: () => void;
  onChanged: () => void;
};

export function TradeDetailSheet({ trade, onClose, onChanged }: Props) {
  useBodyScrollLock();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [shareScreenshotUrl, setShareScreenshotUrl] = useState<string | null>(null);
  const [shareScreenshotOrientation, setShareScreenshotOrientation] = useState<
    "portrait" | "landscape" | null
  >(null);
  const [screenshotLoading, setScreenshotLoading] = useState(
    Boolean(trade.screenshot_path),
  );
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!trade.screenshot_path) return;
    let cancelled = false;
    supabase.storage
      .from("trade-screenshots")
      .createSignedUrl(trade.screenshot_path, 60 * 10)
      .then(async ({ data }) => {
        if (cancelled || !data) return;
        try {
          // Fetch + inline as a data URL ourselves, rather than handing
          // html-to-image the remote URL: its own cross-origin fetch of
          // the signed URL was failing silently, leaving the exported
          // image blank where the screenshot should be.
          const res = await fetch(data.signedUrl);
          const blob = await res.blob();
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
          });
          if (!cancelled) {
            setShareScreenshotUrl(dataUrl);
            const orientation = await new Promise<"portrait" | "landscape">(
              (resolve) => {
                const probe = new Image();
                probe.onload = () =>
                  resolve(
                    probe.naturalHeight > probe.naturalWidth
                      ? "portrait"
                      : "landscape",
                  );
                probe.onerror = () => resolve("landscape");
                probe.src = dataUrl;
              },
            );
            if (!cancelled) setShareScreenshotOrientation(orientation);
          }
        } catch {
          // Couldn't load it for embedding - share without it instead
          // of leaving a blank gap on the card.
        }
      })
      .finally(() => {
        if (!cancelled) setScreenshotLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [trade.screenshot_path]);

  async function handleShare() {
    if (!cardRef.current) return;
    setSharing(true);
    setShareMessage("");
    try {
      const result = await captureAndShare(
        cardRef.current,
        `precision-hq-${trade.pair.replace(/\//g, "")}-${trade.id.slice(0, 8)}.png`,
      );
      if (result === "downloaded") {
        setShareMessage(
          "Image saved to your downloads — attach it in Telegram or wherever you'd like.",
        );
      }
    } catch (err) {
      if (!(err instanceof Error) || err.name !== "AbortError") {
        setShareMessage(
          err instanceof Error ? err.message : "Couldn't create the image.",
        );
      }
    } finally {
      setSharing(false);
    }
  }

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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-4">
      <div className="max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-lg border border-border bg-surface p-6">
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
              <Field label="Risk" value={formatRisk(trade)} />
              <Field label="Result" value={formatResult(trade)} />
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

            <button
              type="button"
              disabled={sharing || screenshotLoading}
              onClick={handleShare}
              className="min-h-[44px] w-full rounded-full btn-gold-glow font-heading text-xs uppercase tracking-wide text-background transition-shadow disabled:opacity-60"
            >
              {sharing
                ? "Preparing Image..."
                : screenshotLoading
                  ? "Loading Screenshot..."
                  : "Share Trade"}
            </button>
            {shareMessage && (
              <p className="font-body text-sm text-ink-muted">{shareMessage}</p>
            )}

            {/* Rendered off-screen so html-to-image can capture it. */}
            <div
              style={{
                position: "fixed",
                top: 0,
                left: -99999,
                pointerEvents: "none",
              }}
              aria-hidden="true"
            >
              <ShareTradeCard
                trade={trade}
                screenshotUrl={shareScreenshotUrl}
                screenshotOrientation={shareScreenshotOrientation}
                ref={cardRef}
              />
            </div>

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
