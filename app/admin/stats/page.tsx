"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/supabase/useSession";
import { LoginScreen } from "@/components/journal/LoginScreen";

type Stats = {
  pageViews: number;
  totalClicks: number;
  uniqueSessions: number;
};

export default function AdminStatsPage() {
  const { session, loading } = useSession();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    fetch("/.netlify/functions/admin-stats", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Something went wrong.");
        }
        return res.json();
      })
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, [session]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="font-mono text-xs uppercase tracking-wide text-ink-faint">
          Loading...
        </p>
      </div>
    );
  }

  if (!session) return <LoginScreen />;

  return (
    <div className="min-h-screen bg-background px-5 pb-16 pt-10">
      <div className="mx-auto max-w-xl">
        <p className="font-mono text-xs uppercase tracking-wide text-gold">
          Precision HQ
        </p>
        <h1 className="mt-2 font-heading text-2xl uppercase tracking-wide text-ink">
          Analytics Dashboard
        </h1>
        <p className="mt-1 font-body text-sm text-ink-muted">
          Last 7 days.
        </p>

        {error && (
          <p className="mt-6 rounded-sm border border-danger/40 bg-danger/5 px-4 py-3 font-body text-sm text-danger">
            {error}
          </p>
        )}

        {!error && !stats && (
          <p className="mt-6 font-mono text-xs uppercase tracking-wide text-ink-faint">
            Loading stats...
          </p>
        )}

        {stats && (
          <div className="mt-6 space-y-4">
            <StatRow label="Page Views" value={stats.pageViews} icon="eye" />
            <StatRow label="Total Clicks" value={stats.totalClicks} icon="click" />
            <StatRow
              label="Unique Sessions"
              value={stats.uniqueSessions}
              icon="people"
            />
          </div>
        )}
      </div>
    </div>
  );
}

const ICONS: Record<string, React.ReactNode> = {
  eye: (
    <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
  ),
  click: <path d="M9 9l11 4-4.5 2-2 4.5L9 9Z" />,
  people: (
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75" />
  ),
};

function StatRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-5">
      <div className="flex items-center gap-3">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 text-gold"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {ICONS[icon]}
        </svg>
        <span className="font-body text-sm text-ink-muted">{label}</span>
      </div>
      <span className="font-heading text-2xl text-ink">{value.toLocaleString()}</span>
    </div>
  );
}
