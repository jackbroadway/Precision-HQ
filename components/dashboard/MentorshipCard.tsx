const INCLUDED = [
  "Weekly private 1:1 video calls",
  "Live trade breakdowns",
  "Personalised trading plan",
  "Entry, stop & target refinement",
  "Risk management & mindset coaching",
  "Two month structured program",
];

const TILES = [
  { icon: "chat", label: "Direct Support" },
  { icon: "target", label: "Personalised Plan" },
  { icon: "call", label: "Live Trade Calls" },
] as const;

const ICONS = {
  people: (
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75" />
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-8.9 8.4 8.6 8.6 0 0 1-3.8-.9L3 20l1.3-4A8.4 8.4 0 1 1 21 11.5Z" />,
  target: (
    <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
  ),
  call: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .3 2 .7 3a2 2 0 0 1-.4 2.1L8 10.1a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2-.5c1 .3 2 .5 3 .7a2 2 0 0 1 1.7 2Z" />,
} as const;

function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

export function MentorshipCard() {
  return (
    <div className="rounded-2xl border border-gold-dim/40 bg-surface p-6 shadow-[0_0_60px_-20px_rgba(201,160,106,0.4)] sm:col-span-2 sm:p-8">
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl btn-gold-glow text-background">
          <Icon name="people" />
        </div>
        <span className="mt-4 rounded-full border border-gold-dim/40 bg-gold/5 px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-gold">
          Personal Coaching
        </span>
        <h2 className="mt-3 font-heading text-xl text-ink sm:text-2xl">
          1-to-1 Mentorship
        </h2>
        <p className="mt-2 max-w-sm font-body text-sm text-ink-muted">
          Our premium mentoring service for traders who want direct guidance
          and faster progress.
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-md space-y-2">
        {INCLUDED.map((item) => (
          <div
            key={item}
            className="flex items-center gap-3 rounded-lg border border-border bg-background/60 px-4 py-2.5"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
              <Icon name="check" className="h-3 w-3" />
            </span>
            <span className="font-body text-sm text-ink-muted">{item}</span>
          </div>
        ))}
      </div>

      <p className="mx-auto mt-4 max-w-sm font-body text-xs italic text-ink-faint text-center">
        Built to help you trade with clarity, structure and confidence - no
        guessing, no noise.
      </p>

      <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2">
        {TILES.map((tile) => (
          <div
            key={tile.label}
            className="flex flex-col items-center gap-2 rounded-lg border border-border bg-background/60 px-2 py-4"
          >
            <Icon name={tile.icon} className="h-5 w-5 text-gold" />
            <span className="text-center font-mono text-[10px] uppercase tracking-wide text-ink-faint">
              {tile.label}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <a
          href="/apply"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full btn-gold-glow px-8 font-heading text-sm normal-case tracking-normal text-background transition-shadow"
        >
          Enquire Now
        </a>
      </div>
    </div>
  );
}
