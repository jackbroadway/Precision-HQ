import { ApplyWizard } from "./ApplyWizard";
import { Eyebrow } from "../ui/Eyebrow";
import { Reveal } from "../ui/Reveal";

export function ApplyHero() {
  return (
    <section className="container-px pb-12 pt-40 sm:pb-16 sm:pt-48 lg:pb-20">
      <div className="mx-auto max-w-2xl text-center">
        <Reveal>
          <Eyebrow>1:1 Mentorship — Precision HQ</Eyebrow>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-4 text-h1 text-ink">
            How Everyday Traders Are Finally Trading Gold{" "}
            <span className="text-gold">With A Plan</span> Instead Of
            Guessing Every Entry
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="mx-auto mt-6 max-w-xl font-body text-ink-muted">
            A private, structured two month mentorship designed to give you a
            clear, repeatable approach to trading and the discipline to
            execute it without second guessing yourself.
          </p>
        </Reveal>
        <Reveal delay={0.2} className="mt-5 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold-dim/40 bg-gold/5 px-4 py-1.5 font-mono text-xs uppercase tracking-wide text-gold">
            Trusted By 200+ Active Traders
          </span>
        </Reveal>
        <Reveal delay={0.26}>
          <p className="mt-8 font-heading text-base text-ink sm:text-lg">
            Answer these questions below so we can understand your
            situation 👇
          </p>
        </Reveal>
      </div>

      <ApplyWizard embedded />
    </section>
  );
}
