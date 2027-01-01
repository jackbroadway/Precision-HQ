"use client";

import { useState, type FormEvent } from "react";
import { trackEvent } from "@/lib/analytics";
import { sendLoginCode, verifyLoginCode } from "@/lib/supabase/auth";

export function EmailCapture() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "code" | "verifying" | "error"
  >("idle");
  const [error, setError] = useState("");

  // Records the lead in Netlify Forms (for your own records/export) without
  // blocking the real signup below — if this fails, the member still gets
  // signed in, they just won't show up in the Netlify Forms list.
  function recordLead(value: string) {
    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        "form-name": "homepage-lead",
        email: value,
      }).toString(),
    }).catch(() => {});
  }

  async function handleSendCode(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("sending");
    setError("");

    recordLead(email.trim());
    const { error } = await sendLoginCode(email.trim());
    if (error) {
      setError(error.message);
      setStatus("error");
      return;
    }
    trackEvent("Homepage Email Capture", {});
    setStatus("code");
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setStatus("verifying");
    setError("");

    const { error } = await verifyLoginCode(email.trim(), code.trim());
    if (error) {
      setError(error.message);
      setStatus("code");
      return;
    }
    // Signed in — drop them straight into the members dashboard rather
    // than a "join the free channel" page.
    window.location.href = "/dashboard";
  }

  if (status === "code" || status === "verifying") {
    return (
      <div className="mx-auto w-full max-w-md">
        <form
          onSubmit={handleVerifyCode}
          className="flex w-full items-center rounded-full border border-border-strong bg-transparent p-1.5 pl-5"
        >
          <input
            type="text"
            inputMode="numeric"
            required
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter your 6-digit code"
            className="min-h-[40px] w-full min-w-0 flex-1 bg-transparent font-body text-sm tracking-[0.2em] text-ink placeholder:tracking-normal placeholder:text-ink-faint focus:outline-none"
          />
          <button
            type="submit"
            disabled={status === "verifying"}
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full btn-gold-glow px-5 font-heading text-sm normal-case tracking-normal text-background transition-all hover:opacity-90 disabled:opacity-60"
          >
            {status === "verifying" ? "Checking..." : "Sign In"}
          </button>
        </form>
        <p className="mt-2 text-center font-body text-xs text-ink-faint">
          Sent a code to {email}.{" "}
          <button
            type="button"
            onClick={() => {
              setStatus("idle");
              setCode("");
              setError("");
            }}
            className="underline transition-colors hover:text-gold"
          >
            Use a different email
          </button>
        </p>
        {error && (
          <p className="mt-2 text-center font-body text-xs text-danger">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <form
        onSubmit={handleSendCode}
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
          className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full btn-gold-glow px-5 font-heading text-sm normal-case tracking-normal text-background transition-all hover:opacity-90 disabled:opacity-60"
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
          {error || "Something went wrong — try again."}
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
