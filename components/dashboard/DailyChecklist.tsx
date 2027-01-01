"use client";

import { useEffect, useState } from "react";

const CHECKLIST_ITEMS = [
  "Checked today's economic events & news",
  "Confirmed my bias before entering",
  "Set my stop loss & position size",
  "Sticking to my max risk for today",
  "Logged yesterday's trades in the journal",
];

function todayKey() {
  return `precisionhq-checklist-${new Date().toLocaleDateString("en-CA")}`;
}

export function DailyChecklist() {
  const [checked, setChecked] = useState<boolean[]>(() =>
    CHECKLIST_ITEMS.map(() => false)
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(todayKey());
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === CHECKLIST_ITEMS.length) {
          setChecked(parsed);
        }
      } catch {
        // ignore malformed storage
      }
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(todayKey(), JSON.stringify(checked));
  }, [checked, loaded]);

  if (!loaded) return null;

  const doneCount = checked.filter(Boolean).length;

  function toggle(index: number) {
    setChecked((prev) => prev.map((v, i) => (i === index ? !v : v)));
  }

  return (
    <div className="mt-6 rounded-lg border border-border bg-surface p-4 text-left">
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-wide text-ink-faint">
          Today&rsquo;s Routine
        </p>
        <p className="font-mono text-xs text-ink-faint/70">
          {doneCount}/{CHECKLIST_ITEMS.length}
        </p>
      </div>

      <div className="mt-3 space-y-2.5">
        {CHECKLIST_ITEMS.map((item, i) => (
          <label
            key={item}
            className="flex cursor-pointer items-start gap-2.5"
          >
            <input
              type="checkbox"
              checked={checked[i]}
              onChange={() => toggle(i)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-gold"
            />
            <span
              className={`font-body text-sm ${
                checked[i] ? "text-ink-faint line-through" : "text-ink-muted"
              }`}
            >
              {item}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
