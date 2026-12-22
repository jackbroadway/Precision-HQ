import { ApplyWizard } from "./ApplyWizard";
import { Eyebrow } from "../ui/Eyebrow";
import { Reveal } from "../ui/Reveal";

export function ApplyHero() {
  return (
    <section className="section-y container-px pt-32 sm:pt-40">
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
        <Reveal delay={0.22} className="mx-auto mt-10 max-w-xl">
          <h2 className="font-heading text-xl text-ink sm:text-2xl">
            Are you struggling to stay consistent?
          </h2>
          <p className="mt-3 font-body text-sm text-ink-muted">
            That&rsquo;s exactly why I built this mentorship, to hold you
            accountable until it becomes second nature. Answer a few quick
            questions below to see if you&rsquo;re a fit.
          </p>
        </Reveal>
      </div>

      <ApplyWizard embedded />
    </section>
  );
}
