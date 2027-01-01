"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { SettingsSheet } from "./SettingsSheet";

export function TopBar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 grid min-h-[56px] grid-cols-3 items-center border-b border-border bg-background/95 px-5 backdrop-blur-md">
        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 justify-self-start font-mono text-xs uppercase tracking-wide text-ink-faint transition-colors hover:text-gold"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
          <span className="hidden sm:inline">Dashboard</span>
        </Link>

        <Image
          src="/brand/logo.png"
          alt="Precision HQ"
          width={1013}
          height={251}
          className="h-7 w-auto justify-self-center"
        />

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Settings"
          className="font-mono text-xs uppercase tracking-wide text-ink-faint justify-self-end transition-colors hover:text-gold"
        >
          Settings
        </button>
      </header>
      {open && <SettingsSheet onClose={() => setOpen(false)} />}
    </>
  );
}
