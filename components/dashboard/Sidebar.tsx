"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { links } from "@/lib/config";
import { signOut } from "@/lib/supabase/auth";

export type TopicKey =
  | "overview"
  | "freeChannel"
  | "mentorship"
  | "vip"
  | "indicator"
  | "course";

type TopicNavItem = {
  kind: "topic";
  key: TopicKey;
  label: string;
  icon: keyof typeof ICONS;
  unlocked?: boolean;
  comingSoon?: boolean;
};

type LinkNavItem = {
  kind: "link";
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  unlocked?: boolean;
  matchPrefix?: string;
};

type NavItem = TopicNavItem | LinkNavItem;

export function Sidebar({
  selectedTopic,
  onSelectTopic,
  hasIndicator,
  hasVip,
  hasJournal,
  isAdmin,
}: {
  selectedTopic: TopicKey;
  onSelectTopic: (topic: TopicKey) => void;
  hasIndicator: boolean;
  hasVip: boolean;
  hasJournal: boolean;
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const membership: NavItem[] = [
    { kind: "topic", key: "freeChannel", label: "Free Channel", icon: "channel", unlocked: true },
    { kind: "topic", key: "mentorship", label: "1-to-1 Mentorship", icon: "mentorship", unlocked: true },
    { kind: "topic", key: "vip", label: "VIP Access", icon: "vip", unlocked: hasVip },
    { kind: "topic", key: "indicator", label: "Precision Sniper", icon: "indicator", unlocked: hasIndicator },
    { kind: "topic", key: "course", label: "Trading Course", icon: "course", comingSoon: true },
  ];

  const select = (topic: TopicKey) => {
    onSelectTopic(topic);
    setOpen(false);
  };

  const body = (
    <>
      <div className="flex items-center justify-between px-5 pt-6 md:justify-start">
        <Image
          src="/brand/logo.png"
          alt="Precision HQ"
          width={1013}
          height={251}
          className="h-7 w-auto"
        />
        <button
          onClick={() => setOpen(false)}
          className="text-ink-faint md:hidden"
          aria-label="Close menu"
        >
          <Icon name="close" className="h-5 w-5" />
        </button>
      </div>

      <nav className="mt-8 flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        <NavSection label="Dashboard">
          <button
            onClick={() => select("overview")}
            className={navItemClass(selectedTopic === "overview")}
          >
            <Icon name="dashboard" />
            <span className="flex-1 truncate text-left">Client Dashboard</span>
          </button>
        </NavSection>

        <NavSection label="Membership">
          {membership.map((item) => {
            if (item.kind !== "topic") return null;
            const locked = item.unlocked === false && !item.comingSoon;
            return (
              <button
                key={item.key}
                onClick={() => select(item.key)}
                className={navItemClass(selectedTopic === item.key, locked)}
              >
                <Icon name={item.icon} />
                <span className="flex-1 truncate text-left">{item.label}</span>
                {item.comingSoon && (
                  <span className="shrink-0 rounded-full bg-gold/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-gold">
                    Soon
                  </span>
                )}
                {locked && <Icon name="lock" className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </NavSection>

        <NavSection label="Tools">
          <Link
            href="/journal"
            onClick={() => setOpen(false)}
            className={navItemClass(pathname?.startsWith("/journal") ?? false, !hasJournal)}
          >
            <Icon name="journal" />
            <span className="flex-1 truncate">Trading Journal</span>
            {!hasJournal && <Icon name="lock" className="h-3.5 w-3.5 shrink-0" />}
          </Link>
        </NavSection>

        {isAdmin && (
          <NavSection label="Admin">
            <Link
              href="/admin/stats"
              onClick={() => setOpen(false)}
              className={navItemClass(pathname?.startsWith("/admin") ?? false)}
            >
              <Icon name="admin" />
              <span className="flex-1 truncate">Admin Dashboard</span>
            </Link>
          </NavSection>
        )}
      </nav>

      <div className="border-t border-border px-3 py-4">
        <div className="flex items-center justify-center gap-3 pb-3">
          <a
            href={links.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink-faint transition-colors hover:text-gold"
            aria-label="Instagram"
          >
            <Icon name="instagram" />
          </a>
          <a
            href={links.tiktok}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink-faint transition-colors hover:text-gold"
            aria-label="TikTok"
          >
            <Icon name="tiktok" />
          </a>
        </div>
        <button
          onClick={() => signOut()}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 font-body text-sm text-danger/80 transition-colors hover:bg-danger/10 hover:text-danger"
        >
          <Icon name="logout" />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 grid min-h-[56px] grid-cols-3 items-center border-b border-border bg-background/95 px-5 backdrop-blur-md md:hidden">
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 justify-self-start text-ink-muted"
          aria-label="Open menu"
        >
          <Icon name="menu" className="h-5 w-5" />
        </button>
        <Image
          src="/brand/logo.png"
          alt="Precision HQ"
          width={1013}
          height={251}
          className="h-6 w-auto justify-self-center"
        />
        <button
          onClick={() => signOut()}
          className="font-mono text-[10px] uppercase tracking-wide text-ink-faint justify-self-end transition-colors hover:text-gold"
        >
          Sign Out
        </button>
      </header>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-200 md:sticky md:top-0 md:z-auto md:h-screen md:w-60 md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {body}
      </aside>
    </>
  );
}

function navItemClass(active: boolean, locked = false) {
  return `flex items-center gap-2.5 rounded-lg px-3 py-2 font-body text-sm transition-colors ${
    active
      ? "border-l-2 border-gold bg-gold/10 pl-[10px] text-gold"
      : locked
        ? "cursor-default text-ink-faint"
        : "text-ink-muted hover:bg-surface-raised hover:text-ink"
  }`;
}

function NavSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="px-3 font-mono text-[10px] uppercase tracking-wide text-ink-faint">
        {label}
      </p>
      <div className="mt-2 space-y-0.5">{children}</div>
    </div>
  );
}

const ICONS = {
  dashboard: (
    <path d="M3 3h7v9H3V3Zm0 12h7v6H3v-6Zm11-6h7v9h-7V9Zm0-6h7v3h-7V3Z" />
  ),
  channel: <path d="M22 2 11 13 M22 2 15 22l-4-9-9-4 20-7Z" />,
  mentorship: (
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75" />
  ),
  indicator: <path d="M3 17l6-6 4 4 8-8 M21 3h-6v6" />,
  vip: <path d="M12 2l2.6 6.6 7.1.3-5.6 4.4 2 6.9L12 16.3 5.9 20.2l2-6.9L2.3 8.9l7.1-.3L12 2Z" />,
  course: <path d="M2 4h13a2 2 0 0 1 2 2v14l-8.5-4L2 20V4Z M22 8v12" />,
  journal: (
    <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z M14 2v5h5 M8 13h8 M8 17h5" />
  ),
  admin: <path d="M12 2 4 6v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V6l-8-4Z" />,
  lock: <path d="M5 11V7a7 7 0 0 1 14 0v4 M5 11h14v10H5V11Z" />,
  menu: <path d="M3 12h18 M3 6h18 M3 18h18" />,
  close: <path d="M18 6 6 18 M6 6l12 12" />,
  instagram: (
    <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M17.5 6.5h.01" />
  ),
  tiktok: (
    <path d="M16 3v11.5a3.5 3.5 0 1 1-3.5-3.5 M16 3a5 5 0 0 0 5 5 M16 3h0" />
  ),
  logout: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9" />,
} as const;

function Icon({ name, className = "h-4 w-4" }: { name: keyof typeof ICONS; className?: string }) {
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
