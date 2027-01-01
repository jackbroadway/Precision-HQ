"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/supabase/useSession";
import { LoginScreen } from "@/components/journal/LoginScreen";
import { TopBar } from "@/components/journal/TopBar";
import { BottomNav } from "@/components/journal/BottomNav";
import { getMyEntitlements } from "@/lib/supabase/entitlements";
import { links } from "@/lib/config";

export default function JournalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, loading } = useSession();
  const [hasJournal, setHasJournal] = useState<boolean | null>(null);

  useEffect(() => {
    if (!session) return;
    getMyEntitlements().then((entitlements) => {
      setHasJournal(entitlements.some((e) => e.product === "journal"));
    });
  }, [session]);

  if (loading || (session && hasJournal === null)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="font-mono text-xs uppercase tracking-wide text-ink-faint">
          Loading...
        </p>
      </div>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  // Signed in, but the journal specifically hasn't been unlocked for this
  // account — account creation itself is open to everyone now that
  // mentorship/VIP/indicator live behind the same login, so this is the
  // thing that actually stays restricted.
  if (!hasJournal) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-5 text-center">
        <p className="font-mono text-xs uppercase tracking-wide text-gold">
          Trading Journal
        </p>
        <h1 className="mt-3 font-heading text-xl text-ink">
          Not Unlocked Yet
        </h1>
        <p className="mt-3 max-w-sm font-body text-sm text-ink-muted">
          The journal is only available to approved members. Message us if
          you think you should have access.
        </p>
        <a
          href={links.needHelpSetup}
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full btn-gold-glow px-6 font-heading text-sm normal-case tracking-normal text-background shadow-[0_0_30px_-8px_rgba(201,160,106,0.65)] transition-shadow hover:shadow-[0_0_40px_-6px_rgba(201,160,106,0.85)]"
        >
          Message Us
        </a>
        <a
          href="/dashboard"
          className="mt-4 font-mono text-xs uppercase tracking-wide text-ink-faint transition-colors hover:text-gold"
        >
          Back To Dashboard
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopBar />
      <main className="container-px pb-24 pt-6">{children}</main>
      <BottomNav />
    </div>
  );
}
