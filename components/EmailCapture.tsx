"use client";

import { useState, type FormEvent } from "react";
import { trackEvent } from "@/lib/analytics";
import { links } from "@/lib/config";

export function EmailCapture() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("sending");

    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          "form-name": "homepage-lead",
          email: email.trim(),
        }).toString(),
      });
      if (!res.ok) throw new Error(String(res.status));
      trackEvent("Homepage Email Capture", {});
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="font-body text-sm text-gold">
          Got it. Now join the free Telegram to get today&rsquo;s trade
          ideas.
        </p>
        <a
          href={links.joinFree}
          className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-full bg-gold px-7 font-heading text-sm uppercase tracking-wide text-background transition-colors hover:bg-gold-bright"
        >
          Join Free Academy
        </a>
      </div>
    );
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-md items-center rounded-full border border-border-strong bg-transparent p-1.5 pl-5"
      >
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email here"
          className="min-h-[40px] w-full min-w-0 flex-1 bg-transparent font-body text-sm text-ink placeholder:text-ink-faint focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-gold to-gold-bright px-5 font-heading text-sm normal-case tracking-normal text-background shadow-[0_0_30px_-8px_rgba(201,160,106,0.65)] transition-all hover:opacity-90 hover:shadow-[0_0_40px_-6px_rgba(201,160,106,0.85)] disabled:opacity-60"
        >
          {status === "sending" ? "Sending..." : "Get Started"}
          {status !== "sending" && (
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          )}
        </button>
      </form>

      {status === "error" && (
        <p className="mt-2 text-center font-body text-xs text-danger">
          Something went wrong — try again, or message us on Telegram
          directly.
        </p>
      )}

      {/* Netlify's build-time form parser scans the static HTML for a form
          with data-netlify, not the component above (which submits by
          fetch, not a native form POST). This mirrors the field so Netlify
          registers it — same pattern as the mentorship application form. */}
      <form name="homepage-lead" data-netlify="true" hidden>
        <input type="hidden" name="form-name" value="homepage-lead" />
        <input name="email" />
      </form>
    </>
  );
}
