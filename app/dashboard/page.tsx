"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/supabase/useSession";
import { LoginScreen } from "@/components/journal/LoginScreen";
import { Sidebar, type TopicKey } from "@/components/dashboard/Sidebar";
import { TopicCard } from "@/components/dashboard/TopicCard";
import { NamePrompt } from "@/components/dashboard/NamePrompt";
import { EconomicCalendar } from "@/components/dashboard/EconomicCalendar";
import { DailyChecklist } from "@/components/dashboard/DailyChecklist";
import { getMyEntitlements } from "@/lib/supabase/entitlements";
import { getMyName } from "@/lib/supabase/profile";
import { links, indicatorPrice } from "@/lib/config";

export default function DashboardPage() {
  const { session, loading } = useSession();
  const [hasIndicator, setHasIndicator] = useState(false);
  const [hasVip, setHasVip] = useState(false);
  const [hasJournal, setHasJournal] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<TopicKey>("overview");
  const [name, setName] = useState<string | null>(null);
  const [askForName, setAskForName] = useState(false);
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
    );
  }, []);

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
    getMyName().then((fullName) => {
      if (fullName) setName(fullName);
      else setAskForName(true);
    });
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
      {askForName && (
        <NamePrompt
          onDone={(fullName) => {
            setName(fullName);
            setAskForName(false);
          }}
        />
      )}

      <Sidebar
        selectedTopic={selectedTopic}
        onSelectTopic={setSelectedTopic}
        hasIndicator={hasIndicator}
        hasVip={hasVip}
        hasJournal={hasJournal}
        isAdmin={isAdmin}
      />

      <div className="min-w-0 flex-1 px-5 pb-16 pt-20 md:pt-10">
        <div className="mx-auto max-w-2xl">
          {selectedTopic === "overview" && (
            <div className="text-center sm:text-left">
              {today && (
                <p className="font-mono text-xs uppercase tracking-wide text-gold">
                  {today}
                </p>
              )}
              <h1 className="mt-1 font-heading text-2xl uppercase tracking-wide text-ink">
                Client Dashboard
              </h1>
              {name && (
                <p className="mt-4 font-heading text-lg text-ink">
                  Hey, {name.split(" ")[0]}, good to have you here.
                </p>
              )}
              <p className="mt-2 font-body text-sm text-ink-muted">
                Pick something from the sidebar to see what&rsquo;s included
                and what to do next, or head straight to your journal to log
                today&rsquo;s trades.
              </p>
              <EconomicCalendar />
              <DailyChecklist />
            </div>
          )}

          {selectedTopic === "freeChannel" && (
            <TopicCard
              icon="channel"
              badge="Community"
              title="Free Channel"
              description="Daily trade ideas and community updates, open to every member at no cost."
              included={[
                "Daily trade ideas posted live",
                "Community updates & market commentary",
                "100% free, no catch",
              ]}
              status="active"
              cta={
                <a
                  href={links.joinFree}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full btn-gold-glow px-8 font-heading text-sm normal-case tracking-normal text-background transition-shadow"
                >
                  Open Telegram
                </a>
              }
            />
          )}

          {selectedTopic === "mentorship" && (
            <TopicCard
              icon="people"
              badge="Personal Coaching"
              title="1-to-1 Mentorship"
              description="Our premium mentoring service for traders who want direct guidance and faster progress."
              included={[
                "Weekly private 1:1 video calls",
                "Live trade breakdowns",
                "Personalised trading plan",
                "Entry, stop & target refinement",
                "Risk management & mindset coaching",
                "Two month structured program",
              ]}
              tiles={[
                { icon: "chat", label: "Direct Support" },
                { icon: "target", label: "Personalised Plan" },
                { icon: "call", label: "Live Trade Calls" },
              ]}
              footnote="Built to help you trade with clarity, structure and confidence - no guessing, no noise."
              cta={
                <a
                  href="/apply"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full btn-gold-glow px-8 font-heading text-sm normal-case tracking-normal text-background transition-shadow"
                >
                  Enquire Now
                </a>
              }
            />
          )}

          {selectedTopic === "vip" && (
            <TopicCard
              icon="vip"
              badge="Premium Tier"
              title="VIP Access"
              description="Our highest tier of daily signals and support, for members who want more than the free channel."
              included={[
                "Daily trade ideas",
                "Community chat",
                "Trade breakdowns & educational videos",
                "Weekly market outlooks",
                "News updates",
                "Mindset tips",
              ]}
              status={checkingAccess ? undefined : hasVip ? "active" : "inactive"}
              cta={
                hasVip ? (
                  links.vipPrivateChannel ? (
                    <a
                      href={links.vipPrivateChannel}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-full btn-gold-glow px-8 font-heading text-sm normal-case tracking-normal text-background transition-shadow"
                    >
                      Open VIP Channel
                    </a>
                  ) : (
                    <p className="text-center font-body text-sm text-ink-muted">
                      Access active.{" "}
                      <a href={links.vipEliteInterest} className="text-gold underline">
                        Message us
                      </a>{" "}
                      for your invite link.
                    </p>
                  )
                ) : (
                  <a
                    href={links.vipEliteInterest}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-gold/50 bg-gold/10 px-8 font-heading text-sm normal-case tracking-normal text-gold shadow-[0_0_20px_-10px_rgba(201,160,106,0.6)] transition-all hover:bg-gold/20 hover:shadow-[0_0_28px_-8px_rgba(201,160,106,0.8)]"
                  >
                    Request Access
                  </a>
                )
              }
            />
          )}

          {selectedTopic === "indicator" && (
            <TopicCard
              icon="indicator"
              badge="Invite-Only"
              title="Precision Sniper Indicator"
              description="Our invite-only TradingView indicator, built around the Precision Sniper model taught across Precision HQ."
              included={[
                "Invite-only TradingView script",
                "Built around the Precision Sniper model",
                "Works on every pair, spotting key high probability zones, with a focus on XAUUSD, GBPUSD, EURUSD, BTCUSD & USTEC100",
              ]}
              status={checkingAccess ? undefined : hasIndicator ? "active" : "inactive"}
              cta={
                hasIndicator ? (
                  <p className="text-center font-body text-sm text-ink-muted">
                    Access active. Find it on TradingView under Invite-Only
                    Scripts. Wrong username at checkout?{" "}
                    <a href={links.indicatorAccessHelp} className="text-gold underline">
                      Message support
                    </a>
                    .
                  </p>
                ) : (
                  <a
                    href={links.indicatorCheckout}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full btn-gold-glow px-8 font-heading text-sm normal-case tracking-normal text-background transition-shadow"
                  >
                    Get Access ({indicatorPrice})
                  </a>
                )
              }
            />
          )}

          {selectedTopic === "course" && (
            <TopicCard
              icon="course"
              badge="Self-Paced"
              title="Trading Course"
              description="A structured course that teaches the Precision Sniper model from the ground up, at your own pace. Currently in production."
              included={[
                "Clear video lessons on the Precision Sniper model",
                "Real trade breakdowns & worked examples",
                "Learn at your own pace, revisit anytime",
              ]}
              status="coming-soon"
              cta={
                <a
                  href={links.joinFree}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-gold/50 bg-gold/10 px-8 font-heading text-sm normal-case tracking-normal text-gold shadow-[0_0_20px_-10px_rgba(201,160,106,0.6)] transition-all hover:bg-gold/20 hover:shadow-[0_0_28px_-8px_rgba(201,160,106,0.8)]"
                >
                  Get Notified When It Drops
                </a>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
