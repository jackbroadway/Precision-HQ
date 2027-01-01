"use client";

import { useState } from "react";
import Image from "next/image";
import { SettingsSheet } from "./SettingsSheet";

export function TopBar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 flex min-h-[56px] items-center justify-between border-b border-border bg-background/95 px-5 backdrop-blur-md">
      <Image
        src="/brand/logo.png"
        alt="Precision HQ"
        width={1013}
        height={251}
        className="h-7 w-auto"
      />
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Settings"
        className="font-mono text-xs uppercase tracking-wide text-ink-faint transition-colors hover:text-gold"
      >
        Settings
      </button>
      {open && <SettingsSheet onClose={() => setOpen(false)} />}
    </header>
  );
}
