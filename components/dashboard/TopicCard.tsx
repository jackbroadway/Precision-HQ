import type { ReactNode } from "react";

export type TopicIconName =
  | "people"
  | "channel"
  | "vip"
  | "indicator"
  | "course"
  | "journal"
  | "chat"
  | "target"
  | "call"
  | "chart"
  | "calendar";

const ICONS: Record<TopicIconName | "check", ReactNode> = {
  people: (
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75" />
  ),
  channel: <path d="M22 2 11 13 M22 2 15 22l-4-9-9-4 20-7Z" />,
  vip: <path d="M12 2l2.6 6.6 7.1.3-5.6 4.4 2 6.9L12 16.3 5.9 20.2l2-6.9L2.3 8.9l7.1-.3L12 2Z" />,
  indicator: <path d="M3 17l6-6 4 4 8-8 M21 3h-6v6" />,
  course: <path d="M2 4h13a2 2 0 0 1 2 2v14l-8.5-4L2 20V4Z M22 8v12" />,
  journal: (
    <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z M14 2v5h5 M8 13h8 M8 17h5" />
  ),
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-8.9 8.4 8.6 8.6 0 0 1-3.8-.9L3 20l1.3-4A8.4 8.4 0 1 1 21 11.5Z" />,
  target: (
    <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
  ),
  call: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .3 2 .7 3a2 2 0 0 1-.4 2.1L8 10.1a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2-.5c1 .3 2 .5 3 .7a2 2 0 0 1 1.7 2Z" />,
  chart: <path d="M3 3v18h18 M7 16l4-6 3 3 5-8" />,
  calendar: (
    <path d="M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
  ),
  check: <path d="M20 6 9 17l-5-5" />,
};

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: TopicIconName | "check";
  className?: string;
}) {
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

export function TopicCard({
  icon,
  badge,
  title,
  description,
  included,
  tiles,
  footnote,
  status,
  cta,
}: {
  icon: TopicIconName;
  badge: string;
  title: string;
  description: string;
  included: string[];
  tiles?: { icon: TopicIconName; label: string }[];
  footnote?: string;
  status?: "active" | "inactive" | "coming-soon";
  cta: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-xl rounded-2xl border border-gold-dim/40 bg-surface p-6 shadow-[0_0_60px_-20px_rgba(201,160,106,0.4)] sm:p-8">
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl btn-gold-glow text-background">
          <Icon name={icon} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full border border-gold-dim/40 bg-gold/5 px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-gold">
            {badge}
          </span>
          {status && status !== "coming-soon" && (
            <span
              className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wide ${
                status === "active"
                  ? "bg-emerald-400/10 text-emerald-400"
                  : "bg-ink-faint/10 text-ink-faint"
              }`}
            >
              {status === "active" ? "Active" : "Not Active"}
            </span>
          )}
          {status === "coming-soon" && (
            <span className="rounded-full bg-ink-faint/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-ink-faint">
              Coming Soon
            </span>
          )}
        </div>
        <h2 className="mt-3 font-heading text-xl text-ink sm:text-2xl">{title}</h2>
        <p className="mt-2 max-w-sm font-body text-sm text-ink-muted">
          {description}
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-md space-y-2">
        {included.map((item) => (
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

      {footnote && (
        <p className="mx-auto mt-4 max-w-sm text-center font-body text-xs italic text-ink-faint">
          {footnote}
        </p>
      )}

      {tiles && tiles.length > 0 && (
        <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2">
          {tiles.map((tile) => (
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
      )}

      <div className="mt-6 flex justify-center">{cta}</div>

      <p className="mx-auto mt-5 max-w-sm text-center font-mono text-[10px] uppercase tracking-wide text-ink-faint/70">
        Educational only, not financial advice.
        <br />
        Trading involves risk.
      </p>
    </div>
  );
}
