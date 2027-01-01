"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/journal/log", label: "Log Trade" },
  { href: "/journal/trades", label: "My Trades" },
  { href: "/journal/stats", label: "Stats" },
  { href: "/journal/review", label: "Review" },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 backdrop-blur-md">
      <div className="mx-auto grid max-w-container grid-cols-4">
        {TABS.map((tab) => {
          const active = pathname?.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 font-mono text-[10px] uppercase tracking-wide transition-colors ${
                active ? "text-gold" : "text-ink-faint hover:text-ink-muted"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${active ? "bg-gold" : "bg-transparent"}`}
              />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
