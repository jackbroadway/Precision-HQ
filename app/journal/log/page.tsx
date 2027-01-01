"use client";

import { useState } from "react";
import { TradeForm } from "@/components/journal/TradeForm";

export default function LogTradePage() {
  const [justSaved, setJustSaved] = useState(false);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-heading text-xl uppercase tracking-wide text-ink">
        Log Trade
      </h1>
      <p className="mt-1 font-body text-sm text-ink-muted">
        Capture it while it&rsquo;s fresh.
      </p>

      {justSaved && (
        <p className="mt-4 rounded-sm border border-gold-dim/40 bg-gold/5 px-4 py-3 font-body text-sm text-gold">
          Trade logged. Find it under My Trades.
        </p>
      )}

      <div className="mt-6">
        <TradeForm
          key={justSaved ? "after-save" : "fresh"}
          onSaved={() => setJustSaved(true)}
        />
      </div>
    </div>
  );
}
