import Image from "next/image";
import { PillNavbar } from "./PillNavbar";
import { HeroProofStrip } from "../HeroProofStrip";
import { EmailCapture } from "../EmailCapture";
import { links, media } from "@/lib/config";

// The VSL used to sit right here, between the email capture and the
// mentorship CTA. Pulled out per Jack's request (not deleted — ../VSL.tsx
// is untouched) for a later funnel: VSL after the email capture, not
// before it.

type VideoHeroProps = {
  /**
   * True when mounted under the site's real fixed Nav (which already
   * provides navigation + the scroll progress bar). Hides the built-in
   * PillNavbar to avoid a duplicate, and adds top clearance so the
   * headline doesn't sit under the fixed bar.
   */
  embedded?: boolean;
};

/**
 * Video hero variant, built to preview a floating-pill-nav + full-bleed
 * hero pattern against Precision HQ's actual brand. Reskinned from a
 * generic SaaS reference: dark theme (the brand is dark only), gold
 * instead of orange, Barlow Condensed instead of a serif accent (the
 * brand spec never called for a serif face), and no hotlinked third
 * party video. Set lib/config.ts `media.heroVideoUrl` to your own hosted
 * clip once you have one; until then this falls back to the same radial
 * gold glow used on the real homepage hero.
 */
export function VideoHero({ embedded = false }: VideoHeroProps) {
  return (
    <div id="top" className={`w-full bg-background p-3 sm:p-4 ${embedded ? "" : "min-h-screen"}`}>
      <div
        className={`relative w-full overflow-hidden rounded-2xl bg-surface sm:rounded-3xl ${
          embedded ? "" : "h-[calc(100vh-24px)] sm:h-[calc(100vh-32px)]"
        }`}
      >
        {media.heroVideoUrl ? (
          <video
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            disableRemotePlayback
            poster={media.heroPosterUrl || undefined}
            src={media.heroVideoUrl}
          />
        ) : (
          <div className="absolute inset-0" aria-hidden="true">
            <div className="absolute -top-1/4 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-gold opacity-[0.1] blur-[160px]" />
            <div className="noise-overlay" />
          </div>
        )}

        <div
          className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/20 to-background"
          aria-hidden="true"
        />

        <div className="relative z-10 flex h-full flex-col">
          {!embedded && <PillNavbar />}

          <div
            className={`flex flex-col items-center px-4 pb-8 text-center sm:pb-12 ${
              embedded ? "pt-16 sm:pt-36 lg:pt-28" : "pt-10 sm:pt-16"
            }`}
          >
            <Image
              src="/brand/logo.png"
              alt="Precision HQ"
              width={1013}
              height={251}
              className={embedded ? "hidden" : "h-10 w-auto sm:h-12"}
              priority
            />

            <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold-dim/40 bg-gold/5 px-4 py-1.5 font-body text-sm normal-case tracking-normal text-gold shadow-[0_0_24px_-8px_rgba(201,160,106,0.5)]">
              Free Client Dashboard · No Card Needed
              <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>

            <h1 className="mt-4 max-w-4xl text-[22px] font-semibold normal-case tracking-normal text-ink sm:text-h1">
              Master Forex &amp; Gold Trading{" "}
              <span className="text-gold-underline text-gold-fade">With Expert Mentorship</span>
            </h1>

            <p className="mt-3 max-w-md font-body text-base font-normal normal-case text-ink-muted sm:text-lg">
              Get instant access to your own free client dashboard: a daily
              checklist to run before every trade, a live economic calendar
              and a private trade journal, built to keep you consistent from
              day one.
            </p>

            <div className="mt-6 w-full">
              <EmailCapture />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
              {["Trade journal", "Economic calendar", "Daily checklist"].map(
                (item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 font-body text-xs text-ink-faint"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      className="h-3.5 w-3.5 shrink-0 text-gold"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 10.5l3.5 3.5L16 5.5" />
                    </svg>
                    {item}
                  </span>
                )
              )}
            </div>

            <div className="mt-4 inline-flex items-center gap-3 rounded-full bg-ink px-3 py-2 shadow-lg">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full btn-gold-glow">
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 text-background"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2 14.9 8.6 22 9.3 16.7 14 18.2 21 12 17.4 5.8 21 7.3 14 2 9.3 9.1 8.6Z" />
                </svg>
              </span>
              <span className="text-left font-body text-xs leading-tight text-background">
                <span className="block font-semibold">Trusted By</span>
                <span className="mt-0.5 flex gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <svg key={i} viewBox="0 0 24 24" className="h-3 w-3 text-gold" fill="currentColor">
                      <path d="M12 2 14.9 8.6 22 9.3 16.7 14 18.2 21 12 17.4 5.8 21 7.3 14 2 9.3 9.1 8.6Z" />
                    </svg>
                  ))}
                </span>
              </span>
              <span className="h-8 w-px shrink-0 bg-background/15" aria-hidden="true" />
              <span className="text-left leading-tight text-background">
                <span className="block font-heading text-lg">700+</span>
                <span className="block font-body text-[11px] text-ink-faint">Active Traders</span>
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center gap-2 sm:mt-8">
              <span className="font-mono text-xs text-ink-faint">Want more?</span>
              <a
                href={links.mentorshipApplication}
                className="rounded-full border border-gold/50 bg-gold/10 px-5 py-2 font-mono text-xs uppercase tracking-wide text-gold shadow-[0_0_30px_-6px_rgba(201,160,106,0.65)] transition-shadow hover:shadow-[0_0_40px_-4px_rgba(201,160,106,0.85)]"
              >
                Apply For 1:1 Coaching
              </a>
            </div>

            <div className="mt-4">
              <HeroProofStrip />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
