"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { sendLoginCode, verifyLoginCode } from "@/lib/supabase/auth";

export function LoginScreen() {
  const [stage, setStage] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSendCode(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError("");
    const { error } = await sendLoginCode(email.trim());
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setStage("code");
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError("");
    const { error } = await verifyLoginCode(email.trim(), code.trim());
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    // On success, the onAuthStateChange listener in useSession picks up the
    // new session and the auth gate swaps this screen out automatically.
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="w-full max-w-sm">
        <Image
          src="/brand/logo.png"
          alt="Precision HQ"
          width={1013}
          height={251}
          className="mx-auto h-10 w-auto"
        />
        <h1 className="mt-5 text-center font-heading text-2xl uppercase tracking-wide text-ink">
          {stage === "email" ? "Member Sign In" : "Enter Your Code"}
        </h1>

        {stage === "email" ? (
          <form onSubmit={handleSendCode} className="mt-8">
            <label className="block font-mono text-xs uppercase tracking-wide text-ink-faint">
              Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-2 w-full rounded-lg border border-border-strong bg-transparent px-4 py-3 font-body text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
            />
            {error && (
              <p className="mt-3 font-body text-sm text-danger">{error}</p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-full btn-gold-glow px-7 font-heading text-sm normal-case tracking-normal text-background transition-all disabled:opacity-60"
            >
              {busy ? "Sending..." : "Send Me A Code"}
            </button>
            <p className="mt-4 text-center font-body text-xs text-ink-faint">
              No password needed — we&apos;ll email you a one-time code.
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="mt-8">
            <p className="font-body text-sm text-ink-muted">
              We sent an 8-digit code to <span className="text-ink">{email}</span>.
            </p>
            <label className="mt-6 block font-mono text-xs uppercase tracking-wide text-ink-faint">
              Code
            </label>
            <input
              type="text"
              inputMode="numeric"
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="12345678"
              className="mt-2 w-full rounded-lg border border-border-strong bg-transparent px-4 py-3 text-center font-mono text-lg tracking-[0.3em] text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
            />
            {error && (
              <p className="mt-3 font-body text-sm text-danger">{error}</p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-full btn-gold-glow px-7 font-heading text-sm normal-case tracking-normal text-background transition-all disabled:opacity-60"
            >
              {busy ? "Checking..." : "Sign In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStage("email");
                setCode("");
                setError("");
              }}
              className="mt-3 w-full text-center font-body text-xs text-ink-faint transition-colors hover:text-gold"
            >
              Use a different email
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
