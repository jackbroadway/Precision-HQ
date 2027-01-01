"use client";

import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";

// Reminds anyone who's scrolled past the application form (into the mentor
// bio, FAQ, etc.) that it's still there to fill in, without covering the
// form itself the whole time. Hidden again once the footer comes into
// view, so it doesn't clutter the very bottom of the page.
export function StickyApplyBar() {
  const [visible, setVisible] = useState(false);
  const formInView = useRef(true);
  const footerInView = useRef(false);

  useEffect(() => {
    const form = document.getElementById("apply-form");
    const footer = document.querySelector("footer");
    if (!form) return;

    const update = () => setVisible(!formInView.current && !footerInView.current);

    const formObserver = new IntersectionObserver(
      ([entry]) => {
        formInView.current = entry.isIntersecting;
        update();
      },
      { threshold: 0 }
    );
    formObserver.observe(form);

    let footerObserver: IntersectionObserver | undefined;
    if (footer) {
      footerObserver = new IntersectionObserver(
        ([entry]) => {
          footerInView.current = entry.isIntersecting;
          update();
        },
        { threshold: 0 }
      );
      footerObserver.observe(footer);
    }

    return () => {
      formObserver.disconnect();
      footerObserver?.disconnect();
    };
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 px-4 pb-4 transition-all duration-300 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <button
        type="button"
        onClick={() => {
          trackEvent("sticky_apply_bar_click");
          document.getElementById("apply-form")?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }}
        className="mx-auto flex min-h-[52px] w-full max-w-sm items-center justify-center gap-2 rounded-full btn-gold-glow px-6 font-heading text-sm normal-case tracking-normal text-background transition-shadow"
      >
        Continue Your Application →
      </button>
    </div>
  );
}
