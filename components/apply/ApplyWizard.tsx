"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Eyebrow } from "../ui/Eyebrow";
import { Reveal } from "../ui/Reveal";
import { trackEvent } from "@/lib/analytics";
import { links } from "@/lib/config";

type Question =
  | {
      key: string;
      label: string;
      type: "text" | "email" | "tel";
      placeholder: string;
      autoComplete: string;
    }
  | { key: string; label: string; type: "choice"; options: string[] };

const QUESTIONS: Question[] = [
  {
    key: "fullName",
    label: "What's your full name?",
    type: "text",
    placeholder: "Your full name",
    autoComplete: "name",
  },
  {
    key: "email",
    label: "What's your best email?",
    type: "email",
    placeholder: "name@example.com",
    autoComplete: "email",
  },
  {
    key: "phone",
    label: "What's your phone number?",
    type: "tel",
    placeholder: "+44 7700 900000",
    autoComplete: "tel",
  },
  {
    key: "country",
    label: "What country are you from?",
    type: "text",
    placeholder: "e.g. United Kingdom",
    autoComplete: "country-name",
  },
  {
    key: "experience",
    label: "How long have you been trading?",
    type: "choice",
    options: [
      "Beginner (0 to 3 months)",
      "Intermediate (3 to 12 months)",
      "Advanced (1+ year)",
    ],
  },
  {
    key: "readyToInvest",
    label: "Are you ready to invest in your trading education?",
    type: "choice",
    options: ["Yes", "No"],
  },
];

const BLOCKER_OPTIONS = [
  "No clear strategy",
  "I know the theory but can't execute",
  "Overtrading or revenge trades",
  "Not enough time to study the markets",
];

type Stage = "gate" | "gateFollowup" | "bridge" | "question" | "book" | "done";

export function ApplyWizard({ embedded = false }: { embedded?: boolean }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("gate");
  const [error, setError] = useState("");
  const [submitStatus, setSubmitStatus] = useState<"idle" | "sent" | "error">(
    "idle"
  );
  const inputRef = useRef<HTMLInputElement>(null);

  const question = QUESTIONS[step];
  const isLast = step === QUESTIONS.length - 1;

  useEffect(() => {
    if (stage === "question") inputRef.current?.focus();
  }, [step, stage]);

  function setAnswer(value: string) {
    setAnswers((a) => ({ ...a, [question.key]: value }));
  }

  function validate(value: string) {
    if (!value.trim())
      return question.type === "choice"
        ? "Pick one to carry on."
        : "Fill this in to carry on.";
    if (question.type === "email" && !/^\S+@\S+\.\S+$/.test(value))
      return "That email doesn't look right.";
    if (question.type === "tel" && value.replace(/\D/g, "").length < 8)
      return "Add your full number with country code.";
    return "";
  }

  async function submitApplication(final: Record<string, string>) {
    const encoded = new URLSearchParams({
      "form-name": "mentorship-application",
      ...final,
    }).toString();
    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: encoded,
      });
      if (!res.ok) throw new Error(String(res.status));
      setSubmitStatus("sent");
    } catch {
      setSubmitStatus("error");
    }
  }

  function chooseConsistency(value: "Yes" | "No") {
    setAnswers((a) => ({ ...a, consistency: value }));
    setStage(value === "Yes" ? "bridge" : "gateFollowup");
  }

  function chooseBlocker(value: string) {
    setAnswers((a) => ({ ...a, blocker: value }));
    setStage("bridge");
  }

  function goNext(valueOverride?: string) {
    const value = valueOverride ?? answers[question.key] ?? "";
    const err = validate(value);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    const updated = { ...answers, [question.key]: value };
    setAnswers(updated);

    if (!isLast) {
      setStep((s) => s + 1);
      return;
    }

    trackEvent("Mentorship Application Submitted", {
      readyToInvest: updated.readyToInvest,
    });
    submitApplication({
      ...updated,
      strugglesConsistency: updated.consistency ?? "",
      blocker: updated.blocker ?? "",
    });
    setStage(updated.readyToInvest === "Yes" ? "book" : "done");
  }

  function goBack() {
    if (step === 0) return;
    setError("");
    setStep((s) => s - 1);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      goNext();
    }
  }

  const wrapperClass = embedded ? "mt-8" : "section-y container-px";

  function Card({ children }: { children: ReactNode }) {
    return (
      <Reveal delay={0.2} className="mx-auto max-w-xl">
        <div className="rounded-lg border border-border bg-surface p-6 sm:p-8">
          {children}
        </div>
      </Reveal>
    );
  }

  // Netlify's build-time form parser scans the static HTML for a form with
  // data-netlify, not the interactive wizard (which submits via fetch, one
  // field at a time, never as a real <form> POST). This mirrors every field
  // name so Netlify registers them correctly. It has to render unconditionally
  // on every stage, including the very first one — the static export
  // prerenders this component in its initial state ("gate"), so if this only
  // lived inside a later stage's markup, the static HTML would never include
  // it and Netlify would stop recognizing the form entirely.
  const hiddenDetectionForm = (
    <form
      name="mentorship-application"
      data-netlify="true"
      netlify-honeypot="bot-field"
      hidden
    >
      <input type="hidden" name="form-name" value="mentorship-application" />
      <input name="bot-field" />
      <input name="strugglesConsistency" />
      <input name="blocker" />
      <input name="fullName" />
      <input name="email" />
      <input name="phone" />
      <input name="country" />
      <input name="experience" />
      <input name="readyToInvest" />
    </form>
  );

  if (stage === "gate") {
    return (
      <section id="apply-form" className={wrapperClass}>
        <Card>
          <h3 className="font-heading text-lg text-ink sm:text-xl">
            Are you struggling to stay consistent?
          </h3>
          <div className="mt-6 grid gap-2.5">
            {(["Yes", "No"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => chooseConsistency(opt)}
                className="min-h-[48px] rounded-sm border border-border px-4 py-3 text-left font-body text-sm text-ink-muted transition-colors hover:border-gold-dim hover:text-ink"
              >
                {opt}
              </button>
            ))}
          </div>
        </Card>
        {hiddenDetectionForm}
      </section>
    );
  }

  if (stage === "gateFollowup") {
    return (
      <section id="apply-form" className={wrapperClass}>
        <Card>
          <h3 className="font-heading text-lg text-ink sm:text-xl">
            What&rsquo;s the biggest thing holding you back right now?
          </h3>
          <div className="mt-6 grid gap-2.5">
            {BLOCKER_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => chooseBlocker(opt)}
                className="min-h-[48px] rounded-sm border border-border px-4 py-3 text-left font-body text-sm text-ink-muted transition-colors hover:border-gold-dim hover:text-ink"
              >
                {opt}
              </button>
            ))}
          </div>
        </Card>
        {hiddenDetectionForm}
      </section>
    );
  }

  if (stage === "bridge") {
    const bridgeCopy =
      answers.consistency === "Yes"
        ? "This is exactly why I built this mentorship, to hold you accountable until it becomes second nature."
        : "That's exactly what I help traders fix inside the mentorship. Let's see if it's a fit for you.";

    return (
      <section id="apply-form" className={wrapperClass}>
        <Card>
          <h3 className="font-heading text-lg text-ink sm:text-xl">
            {bridgeCopy}
          </h3>
          <button
            type="button"
            onClick={() => setStage("question")}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-gold to-gold-bright shadow-[0_0_30px_-8px_rgba(201,160,106,0.65)] px-7 py-3 font-heading text-sm normal-case tracking-normal text-background transition-shadow hover:shadow-[0_0_40px_-6px_rgba(201,160,106,0.85)]"
          >
            Continue →
          </button>
        </Card>
        {hiddenDetectionForm}
      </section>
    );
  }

  if (stage === "book") {
    return (
      <section id="apply-form" className={wrapperClass}>
        <div className="mx-auto max-w-xl text-center">
          <Reveal>
            <Eyebrow>Last Step</Eyebrow>
          </Reveal>
          <Reveal delay={0.08}>
            <h2 className="mt-4 text-h2 text-ink">
              Great, you look like a fit.
            </h2>
          </Reveal>
          <Reveal delay={0.14}>
            <p className="mt-3 font-body text-sm text-ink-muted">
              Pick a time below for your onboarding call.
            </p>
          </Reveal>
        </div>

        <Reveal
          delay={0.2}
          className="mx-auto mt-8 max-w-xl overflow-hidden rounded-lg border border-border bg-surface"
        >
          {links.mentorshipBookingUrl ? (
            <iframe
              src={links.mentorshipBookingUrl}
              className="h-[720px] w-full"
              title="Book your onboarding call"
            />
          ) : (
            <div className="p-8 text-center sm:p-10">
              <p className="font-body text-sm text-ink-muted">
                Thanks, that&rsquo;s submitted. I&rsquo;ll message you
                directly to find a time for your call.
              </p>
              <a
                href={links.mentorshipEnquiry}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("Button Click", {
                    label: "Message Me On Telegram",
                    href: links.mentorshipEnquiry,
                  })
                }
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-gold to-gold-bright shadow-[0_0_30px_-8px_rgba(201,160,106,0.65)] px-7 py-3.5 font-heading text-base normal-case tracking-normal text-background transition-shadow hover:shadow-[0_0_40px_-6px_rgba(201,160,106,0.85)]"
              >
                Message Me On Telegram
              </a>
            </div>
          )}
        </Reveal>

        {submitStatus === "error" && (
          <p className="mt-4 text-center font-body text-sm text-danger">
            Something went wrong sending your application. Please message
            @broadfxsupport directly instead.
          </p>
        )}
        {hiddenDetectionForm}
      </section>
    );
  }

  if (stage === "done") {
    return (
      <section id="apply-form" className={wrapperClass}>
        <Reveal className="mx-auto max-w-xl rounded-lg border border-gold-dim/40 bg-gold/5 p-10 text-center">
          <h3 className="text-h3 text-gold">Application Received</h3>
          <p className="mt-3 font-body text-sm text-ink-muted">
            Thanks for applying. I read every submission myself and will
            reach out personally if it&rsquo;s a good fit.
          </p>
        </Reveal>
        {submitStatus === "error" && (
          <p className="mt-4 text-center font-body text-sm text-danger">
            Something went wrong sending your application. Please message
            @broadfxsupport directly instead.
          </p>
        )}
        {hiddenDetectionForm}
      </section>
    );
  }

  return (
    <section id="apply-form" className={wrapperClass}>
      {!embedded && (
        <div className="mx-auto max-w-xl text-center">
          <Reveal>
            <Eyebrow>Ready To Get Started?</Eyebrow>
          </Reveal>
          <Reveal delay={0.08}>
            <h2 className="mt-4 text-h2 text-ink">Apply For Mentorship</h2>
          </Reveal>
          <Reveal delay={0.14}>
            <p className="mt-3 font-body text-sm text-ink-muted">
              Seven quick questions. I read every application myself.
            </p>
          </Reveal>
        </div>
      )}

      <Reveal
        delay={0.2}
        className={`mx-auto max-w-xl ${embedded ? "" : "mt-10"}`}
      >
        <div className="rounded-lg border border-border bg-surface p-6 sm:p-8">
          <div className="flex items-center justify-between font-mono text-xs uppercase tracking-wide text-ink-faint">
            <span>
              Question {step + 1} of {QUESTIONS.length}
            </span>
            {step > 0 && (
              <button
                type="button"
                onClick={goBack}
                className="text-ink-faint transition-colors hover:text-gold"
              >
                ← Back
              </button>
            )}
          </div>

          <h3 className="mt-6 font-heading text-lg text-ink sm:text-xl">
            {question.label}
          </h3>

          {question.type === "choice" ? (
            <div className="mt-6 grid gap-2.5">
              {question.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setAnswer(opt);
                    goNext(opt);
                  }}
                  className={`min-h-[48px] rounded-sm border px-4 py-3 text-left font-body text-sm transition-colors ${
                    answers[question.key] === opt
                      ? "border-gold bg-gold/10 text-ink"
                      : "border-border text-ink-muted hover:border-gold-dim hover:text-ink"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          ) : (
            <input
              ref={inputRef}
              type={question.type}
              value={answers[question.key] ?? ""}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={question.placeholder}
              autoComplete={question.autoComplete}
              className="mt-6 w-full border-b border-border-strong bg-transparent pb-2 font-body text-lg text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
            />
          )}

          {error && (
            <p className="mt-3 font-body text-sm text-danger">{error}</p>
          )}

          {question.type !== "choice" && (
            <button
              type="button"
              onClick={() => goNext()}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-gold to-gold-bright shadow-[0_0_30px_-8px_rgba(201,160,106,0.65)] px-7 py-3 font-heading text-sm normal-case tracking-normal text-background transition-shadow hover:shadow-[0_0_40px_-6px_rgba(201,160,106,0.85)]"
            >
              OK →
            </button>
          )}
        </div>
      </Reveal>

      <p className="mx-auto mt-4 max-w-xl text-center font-mono text-xs text-ink-faint">
        Spaces are limited. I&rsquo;ll be in touch personally within a few
        days.
      </p>

      {hiddenDetectionForm}
    </section>
  );
}
