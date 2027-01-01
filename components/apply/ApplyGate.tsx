"use client";

import { useSession } from "@/lib/supabase/useSession";
import { LoginScreen } from "@/components/journal/LoginScreen";

export function ApplyGate({ children }: { children: React.ReactNode }) {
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

  if (!session) return <LoginScreen />;

  return <>{children}</>;
}
