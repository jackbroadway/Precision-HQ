"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { links } from "@/lib/config";
import { signOut } from "@/lib/supabase/auth";

type NavItem = {
  label: string;
  href: string;
  icon: keyof typeof ICONS;
  external?: boolean;
  unlocked?: boolean;
  comingSoon?: boolean;
};

export function Sidebar({
  hasIndicator,
  hasVip,
  hasJournal,
  isAdmin,
}: {
  hasIndicator: boolean;
  hasVip: boolean;
  hasJournal: boolean;
  isAdmin: boolean;
}) {
  const pathname = usePathname();

  const membership: NavItem[] = [
    { label: "Free Channel", href: links.joinFree, icon: "channel", external: true, unlocked: true },
    { label: "1-to-1 Mentorship", href: "/apply", icon: "mentorship", unlocked: true },
    { label: "VIP Access", href: "/dashboard#vip", icon: "vip", unlocked: hasVip },
    { label: "Precision Sniper", href: "/dashboard#indicator", icon: "indicator", unlocked: hasIndicator },
    { label: "Trading Course", href: "/dashboard#course", icon: "course", comingSoon: true },
  ];

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-surface md:flex">
      <div className="flex items-center px-5 pt-6">
        <Image
          src="/brand/logo.png"
          alt="Precision HQ"
          width={1013}
          height={251}
          className="h-7 w-auto"
        />
      </div>

      <nav className="mt-8 flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        <NavSection label="Dashboard">
          <NavLink
            item={{ label: "Dashboard", href: "/dashboard", icon: "dashboard", unlocked: true }}
            active={pathname === "/dashboard"}
          />
        </NavSection>

        <NavSection label="Membership">
          {membership.map((item) => (
            <NavLink key={item.label} item={item} active={false} />
          ))}
        </NavSection>

        <NavSection label="Tools">
          <NavLink
            item={{ label: "Trading Journal", href: "/journal", icon: "journal", unlocked: hasJournal }}
            active={pathname?.startsWith("/journal") ?? false}
          />
        </NavSection>

        {isAdmin && (
          <NavSection label="Admin">
            <NavLink
              item={{ label: "Admin Dashboard", href: "/admin/stats", icon: "admin", unlocked: true }}
              active={pathname?.startsWith("/admin") ?? false}
            />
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
    </aside>
  );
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

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const locked = item.comingSoon || item.unlocked === false;

  const content = (
    <>
      <Icon name={item.icon} />
      <span className="flex-1 truncate">{item.label}</span>
      {locked && <Icon name="lock" className="h-3.5 w-3.5 shrink-0" />}
    </>
  );

  const className = `flex items-center gap-2.5 rounded-lg px-3 py-2 font-body text-sm transition-colors ${
    active
      ? "border-l-2 border-gold bg-gold/10 pl-[10px] text-gold"
      : locked
        ? "text-ink-faint"
        : "text-ink-muted hover:bg-surface-raised hover:text-ink"
  }`;

  if (item.comingSoon) {
    return <div className={`${className} cursor-default opacity-60`}>{content}</div>;
  }

  if (item.external) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={item.href} className={className}>
      {content}
    </Link>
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
