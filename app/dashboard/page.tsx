"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useSession } from "@/lib/supabase/useSession";
import { LoginScreen } from "@/components/journal/LoginScreen";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { getMyEntitlements } from "@/lib/supabase/entitlements";
import { signOut } from "@/lib/supabase/auth";
import { links, indicatorPrice } from "@/lib/config";

export default function DashboardPage() {
  const { session, loading } = useSession();
  const [hasIndicator, setHasIndicator] = useState(false);
  const [hasVip, setHasVip] = useState(false);
  const [hasJournal, setHasJournal] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!session) return;
    getMyEntitlements().then((entitlements) => {
      setHasIndicator(entitlements.some((e) => e.product === "indicator"));
      setHasVip(entitlements.some((e) => e.product === "vip"));
      setHasJournal(entitlements.some((e) => e.product === "journal"));
      setCheckingAccess(false);
    });
    fetch("/.netlify/functions/whoami", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then((res) => (res.ok ? res.json() : { isAdmin: false }))
      .then((data) => setIsAdmin(!!data.isAdmin))
      .catch(() => setIsAdmin(false));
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
    <div className="flex min-h-screen bg-background">
      <Sidebar
        hasIndicator={hasIndicator}
        hasVip={hasVip}
        hasJournal={hasJournal}
        isAdmin={isAdmin}
      />

      <div className="min-w-0 flex-1 px-5 pb-16 pt-10">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between md:hidden">
            <Image
              src="/brand/logo.png"
              alt="Precision HQ"
              width={1013}
              height={251}
              className="h-8 w-auto"
            />
            <button
              onClick={() => signOut()}
              className="font-mono text-xs uppercase tracking-wide text-ink-faint transition-colors hover:text-gold"
            >
              Sign Out
            </button>
          </div>

          <h1 className="mt-8 font-heading text-2xl uppercase tracking-wide text-ink md:mt-0">
            Member Dashboard
          </h1>
          <p className="mt-1 font-body text-sm text-ink-muted">
            Everything you have access to, in one place.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Tile
            title="Free Channel"
            description="Daily trade ideas and community updates."
            active
          >
            <a
              href={links.joinFree}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-[40px] items-center justify-center rounded-full btn-gold-glow px-5 font-heading text-xs normal-case tracking-normal text-background transition-shadow"
            >
              Open Telegram
            </a>
          </Tile>

          <Tile
            title="1:1 Mentorship"
            description="Apply for the private two month mentorship."
            active
          >
            <a
              href="/apply"
              className="mt-2 inline-flex min-h-[40px] items-center justify-center rounded-full btn-gold-glow px-5 font-heading text-xs normal-case tracking-normal text-background transition-shadow"
            >
              View &amp; Apply
            </a>
          </Tile>

          <Tile
            id="indicator"
            title="Precision Sniper Indicator"
            description="Invite-only TradingView indicator."
            active={hasIndicator}
            loading={checkingAccess}
          >
            {hasIndicator ? (
              <p className="font-body text-sm text-ink-muted">
                Access active — find it on TradingView under Invite-Only
                Scripts. Wrong username at checkout?{" "}
                <a href={links.indicatorAccessHelp} className="text-gold underline">
                  Message support
                </a>
                .
              </p>
            ) : (
              <a
                href={links.indicatorCheckout}
                className="mt-2 inline-flex min-h-[40px] items-center justify-center rounded-full btn-gold-glow px-5 font-heading text-xs normal-case tracking-normal text-background transition-shadow"
              >
                Get Access — {indicatorPrice}
              </a>
            )}
          </Tile>

          <Tile
            id="vip"
            title="VIP Access"
            description="Our highest tier of daily signals and support."
            active={hasVip}
            loading={checkingAccess}
          >
            {hasVip ? (
              links.vipPrivateChannel ? (
                <a
                  href={links.vipPrivateChannel}
                  className="mt-2 inline-flex min-h-[40px] items-center justify-center rounded-full btn-gold-glow px-5 font-heading text-xs normal-case tracking-normal text-background transition-shadow"
                >
                  Open VIP Channel
                </a>
              ) : (
                <p className="font-body text-sm text-ink-muted">
                  Access active —{" "}
                  <a href={links.vipEliteInterest} className="text-gold underline">
                    message us
                  </a>{" "}
                  for your invite link.
                </p>
              )
            ) : (
              <a
                href={links.vipEliteInterest}
                className="mt-2 inline-flex min-h-[40px] items-center justify-center rounded-full border border-gold/50 bg-gold/10 px-5 font-heading text-xs normal-case tracking-normal text-gold shadow-[0_0_20px_-10px_rgba(201,160,106,0.6)] transition-all hover:bg-gold/20 hover:shadow-[0_0_28px_-8px_rgba(201,160,106,0.8)]"
              >
                Request Access
              </a>
            )}
          </Tile>

          <Tile
            id="course"
            title="Trading Course"
            description="Step-by-step lessons on our strategy."
            comingSoon
          >
            <p className="font-body text-sm text-ink-faint">
              Coming soon.
            </p>
          </Tile>

          <Tile
            title="Trading Journal"
            description="Log trades, track stats, review your week."
            active={hasJournal}
            loading={checkingAccess}
          >
            {hasJournal ? (
              <a
                href="/journal"
                className="mt-2 inline-flex min-h-[40px] items-center justify-center rounded-full btn-gold-glow px-5 font-heading text-xs normal-case tracking-normal text-background transition-shadow"
              >
                Open Journal
              </a>
            ) : (
              <p className="font-body text-sm text-ink-muted">
                Not unlocked yet —{" "}
                <a href={links.needHelpSetup} className="text-gold underline">
                  message us
                </a>{" "}
                if you think you should have access.
              </p>
            )}
          </Tile>
          </div>
        </div>
      </div>
    </div>
  );
}

function Tile({
  id,
  title,
  description,
  active,
  comingSoon,
  loading,
  children,
}: {
  id?: string;
  title: string;
  description: string;
  active?: boolean;
  comingSoon?: boolean;
  loading?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      id={id}
      className={`scroll-mt-6 rounded-lg border border-border bg-surface p-5 ${comingSoon ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-heading text-sm normal-case tracking-normal text-ink">
          {title}
        </h2>
        {!loading && !comingSoon && (
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wide ${
              active
                ? "bg-emerald-400/10 text-emerald-400"
                : "bg-ink-faint/10 text-ink-faint"
            }`}
          >
            {active ? "Active" : "Not Active"}
          </span>
        )}
      </div>
      <p className="mt-1.5 font-body text-xs text-ink-faint">{description}</p>
      <div className="mt-3">{loading ? null : children}</div>
    </div>
  );
}
