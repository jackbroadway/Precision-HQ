"use client";

import { useState, type FormEvent } from "react";
import { setMyName } from "@/lib/supabase/profile";

export function NamePrompt({ onDone }: { onDone: (name: string) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError("");
    try {
      await setMyName(name.trim());
      onDone(name.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-lg border border-border bg-surface p-6"
      >
        <h2 className="font-heading text-lg text-ink">What should we call you?</h2>
        <p className="mt-1.5 font-body text-sm text-ink-muted">
          Just so we can say hello properly.
        </p>
        <input
          type="text"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="mt-4 w-full rounded-lg border border-border-strong bg-transparent px-4 py-3 font-body text-ink placeholder:text-ink-faint transition-colors focus:border-gold focus:outline-none"
        />
        {error && <p className="mt-2 font-body text-sm text-danger">{error}</p>}
        <button
          type="submit"
          disabled={busy || !name.trim()}
          className="mt-4 min-h-[48px] w-full rounded-full btn-gold-glow font-heading text-sm normal-case tracking-normal text-background transition-shadow disabled:opacity-60"
        >
          {busy ? "Saving..." : "Continue"}
        </button>
      </form>
    </div>
  );
}
