"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/supabase/useSession";
import { LoginScreen } from "@/components/journal/LoginScreen";

type Stats = {
  pageViews: number;
  totalClicks: number;
  uniqueSessions: number;
};

type AdminUser = {
  id: string;
  email: string;
  createdAt: string;
  lastSignInAt: string | null;
  entitlements: string[];
  tradeCount: number;
};

function useAdminFetch<T>(session: ReturnType<typeof useSession>["session"], fn: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    fetch(`/.netlify/functions/${fn}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Something went wrong.");
        }
        return res.json();
      })
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, [session, fn]);

  return { data, error };
}

export default function AdminStatsPage() {
  const { session, loading } = useSession();
  const { data: stats, error: statsError } = useAdminFetch<Stats>(session, "admin-stats");
  const { data: usersData, error: usersError } = useAdminFetch<{ users: AdminUser[] }>(
    session,
    "admin-users"
  );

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
      <div className="mx-auto max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-wide text-gold">
          Precision HQ
        </p>
        <h1 className="mt-2 font-heading text-2xl uppercase tracking-wide text-ink">
          Admin Dashboard
        </h1>

        <section className="mt-8">
          <h2 className="font-heading text-sm normal-case tracking-normal text-ink-muted">
            Traffic (Last 7 Days)
          </h2>

          {statsError && (
            <p className="mt-3 rounded-lg border border-danger/40 bg-danger/5 px-4 py-3 font-body text-sm text-danger">
              {statsError}
            </p>
          )}

          {!statsError && !stats && (
            <p className="mt-3 font-mono text-xs uppercase tracking-wide text-ink-faint">
              Loading stats...
            </p>
          )}

          {stats && (
            <div className="mt-3 space-y-3">
              <StatRow label="Page Views" value={stats.pageViews} icon="eye" />
              <StatRow label="Total Clicks" value={stats.totalClicks} icon="click" />
              <StatRow
                label="Unique Sessions"
                value={stats.uniqueSessions}
                icon="people"
              />
            </div>
          )}
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-sm normal-case tracking-normal text-ink-muted">
            Signed-Up Users{usersData ? ` (${usersData.users.length})` : ""}
          </h2>

          {usersError && (
            <p className="mt-3 rounded-lg border border-danger/40 bg-danger/5 px-4 py-3 font-body text-sm text-danger">
              {usersError}
            </p>
          )}

          {!usersError && !usersData && (
            <p className="mt-3 font-mono text-xs uppercase tracking-wide text-ink-faint">
              Loading users...
            </p>
          )}

          {usersData && (
            <div className="mt-3 space-y-3">
              {usersData.users.map((u) => (
                <UserRow key={u.id} user={u} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function UserRow({ user }: { user: AdminUser }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-body text-sm text-ink">{user.email}</span>
        <span className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
          Joined {new Date(user.createdAt).toLocaleDateString()}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-xs text-ink-muted">
        <span>
          Last sign-in{" "}
          {user.lastSignInAt
            ? new Date(user.lastSignInAt).toLocaleString()
            : "never"}
        </span>
        <span>{user.tradeCount} trade{user.tradeCount === 1 ? "" : "s"} logged</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {user.entitlements.length === 0 ? (
          <span className="rounded-full bg-ink-faint/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-ink-faint">
            No products
          </span>
        ) : (
          user.entitlements.map((e) => (
            <span
              key={e}
              className="rounded-full bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-gold"
            >
              {e}
            </span>
          ))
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
