"use client";

import { useSession } from "@/lib/supabase/useSession";
import { LoginScreen } from "@/components/journal/LoginScreen";
import { TopBar } from "@/components/journal/TopBar";
import { BottomNav } from "@/components/journal/BottomNav";

export default function JournalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, loading } = useSession();

  if (loading) {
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

  return (
    <div className="min-h-screen bg-background">
      <TopBar />
      <main className="container-px pb-24 pt-6">{children}</main>
      <BottomNav />
    </div>
  );
}
