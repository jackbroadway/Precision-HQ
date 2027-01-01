"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";

type ButtonProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
};

const base =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-7 py-3.5 font-heading text-base normal-case tracking-normal transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-gradient-to-r from-gold to-gold-bright text-background shadow-[0_0_30px_-8px_rgba(201,160,106,0.65)] hover:shadow-[0_0_40px_-6px_rgba(201,160,106,0.85)]",
  secondary:
    "border border-border-strong text-ink hover:border-gold hover:text-gold",
};

export function Button({
  href,
  children,
  variant = "primary",
  className = "",
}: ButtonProps) {
  const isExternal = href.startsWith("http");
  const label = typeof children === "string" ? children : href;

  return (
    <Link
      href={href}
      onClick={() => trackEvent("Button Click", { label, href })}
      className={`${base} ${variants[variant]} ${className}`}
      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </Link>
  );
}
