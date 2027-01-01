"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/useSession";
import { SESSIONS, EMOTIONS, type Trade } from "@/lib/supabase/types";

type Props = {
  trade?: Trade;
  onSaved: () => void;
  onCancel?: () => void;
};

export function TradeForm({ trade, onSaved, onCancel }: Props) {
  const { session } = useSession();
  const [pair, setPair] = useState(trade?.pair ?? "");
  const [direction, setDirection] = useState<"Long" | "Short">(
    trade?.direction ?? "Long"
  );
  const [tradeSession, setTradeSession] = useState<string>(
    trade?.session ?? SESSIONS[0]
  );
  const [riskPercent, setRiskPercent] = useState(
    trade?.risk_percent?.toString() ?? ""
  );
  const [resultR, setResultR] = useState(trade?.result_r?.toString() ?? "");
  const [setupTag, setSetupTag] = useState(trade?.setup_tag ?? "");
  const [emotion, setEmotion] = useState(trade?.emotion ?? EMOTIONS[0]);
  const [followedPlan, setFollowedPlan] = useState(
    trade?.followed_plan ?? true
  );
  const [notes, setNotes] = useState(trade?.notes ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    if (!pair.trim() || !riskPercent || !resultR) {
      setError("Fill in pair, risk % and result in R to carry on.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      let screenshotPath = trade?.screenshot_path ?? null;
      if (file) {
        const path = `${session.user.id}/${crypto.randomUUID()}-${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from("trade-screenshots")
          .upload(path, file);
        if (uploadError) throw uploadError;
        screenshotPath = path;
      }

      const payload = {
        pair: pair.trim(),
        direction,
        session: tradeSession,
        risk_percent: Number(riskPercent),
        result_r: Number(resultR),
        setup_tag: setupTag.trim() || null,
        emotion: emotion || null,
        followed_plan: followedPlan,
        notes: notes.trim() || null,
        screenshot_path: screenshotPath,
      };

      if (trade) {
        const { error: updateError } = await supabase
          .from("trades")
          .update(payload)
          .eq("id", trade.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("trades")
          .insert(payload);
        if (insertError) throw insertError;
      }

      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
          Pair
        </label>
        <input
          type="text"
          required
          value={pair}
          onChange={(e) => setPair(e.target.value)}
          placeholder="XAUUSD"
          className="mt-2 w-full rounded-sm border border-border-strong bg-transparent px-4 py-3 font-body text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
        />
      </div>

      <div>
        <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
          Direction
        </label>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          {(["Long", "Short"] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setDirection(opt)}
              className={`min-h-[44px] rounded-sm border px-4 font-body text-sm transition-colors ${
                direction === opt
                  ? "border-gold bg-gold/10 text-ink"
                  : "border-border-strong text-ink-muted hover:border-gold-dim"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
          Session
        </label>
        <select
          value={tradeSession}
          onChange={(e) => setTradeSession(e.target.value)}
          className="mt-2 w-full rounded-sm border border-border-strong bg-background px-4 py-3 font-body text-ink focus:border-gold focus:outline-none"
        >
          {SESSIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
            Risk %
          </label>
          <input
            type="number"
            step="0.1"
            required
            value={riskPercent}
            onChange={(e) => setRiskPercent(e.target.value)}
            placeholder="1"
            className="mt-2 w-full rounded-sm border border-border-strong bg-transparent px-4 py-3 font-body text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
            Result (R)
          </label>
          <input
            type="number"
            step="0.1"
            required
            value={resultR}
            onChange={(e) => setResultR(e.target.value)}
            placeholder="2"
            className="mt-2 w-full rounded-sm border border-border-strong bg-transparent px-4 py-3 font-body text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
          Setup Tag
        </label>
        <input
          type="text"
          list="setup-tags"
          value={setupTag}
          onChange={(e) => setSetupTag(e.target.value)}
          placeholder="e.g. Daily FVG retest"
          className="mt-2 w-full rounded-sm border border-border-strong bg-transparent px-4 py-3 font-body text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
        />
        <datalist id="setup-tags">
          <option value="Daily FVG retest" />
          <option value="4H order block" />
          <option value="Liquidity sweep" />
          <option value="Breakout retest" />
        </datalist>
      </div>

      <div>
        <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
          Emotion
        </label>
        <select
          value={emotion}
          onChange={(e) => setEmotion(e.target.value)}
          className="mt-2 w-full rounded-sm border border-border-strong bg-background px-4 py-3 font-body text-ink focus:border-gold focus:outline-none"
        >
          {EMOTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
          Followed Your Plan?
        </label>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          {([true, false] as const).map((opt) => (
            <button
              key={String(opt)}
              type="button"
              onClick={() => setFollowedPlan(opt)}
              className={`min-h-[44px] rounded-sm border px-4 font-body text-sm transition-colors ${
                followedPlan === opt
                  ? "border-gold bg-gold/10 text-ink"
                  : "border-border-strong text-ink-muted hover:border-gold-dim"
              }`}
            >
              {opt ? "Yes" : "No"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
          Notes
        </label>
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="What happened, what you'd repeat, what you'd change..."
          className="mt-2 w-full rounded-sm border border-border-strong bg-transparent px-4 py-3 font-body text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
        />
      </div>

      <div>
        <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
          Screenshot
        </label>
        {trade?.screenshot_path && !file && (
          <p className="mt-2 font-body text-xs text-ink-faint">
            A screenshot is already attached. Choose a new file to replace
            it.
          </p>
        )}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-2 w-full font-body text-sm text-ink-muted file:mr-4 file:rounded-full file:border-0 file:bg-gold file:px-4 file:py-2 file:font-heading file:text-xs file:uppercase file:tracking-wide file:text-background"
        />
      </div>

      {error && <p className="font-body text-sm text-danger">{error}</p>}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={busy}
          className="min-h-[48px] flex-1 rounded-full bg-gradient-to-r from-gold to-gold-bright shadow-[0_0_30px_-8px_rgba(201,160,106,0.65)] px-7 font-heading text-sm normal-case tracking-normal text-background transition-shadow hover:shadow-[0_0_40px_-6px_rgba(201,160,106,0.85)] disabled:opacity-60"
        >
          {busy ? "Saving..." : trade ? "Save Changes" : "Log Trade"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] rounded-full border border-border-strong px-7 font-heading text-sm uppercase tracking-wide text-ink"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
