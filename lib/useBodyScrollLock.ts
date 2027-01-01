import { useEffect } from "react";

/**
 * Locks background scroll while a fixed-position modal is open. Without
 * this, iOS Safari has a long-standing bug where a `position: fixed`
 * overlay opened while the page is already scrolled can render pinned to
 * the document's coordinates instead of the current visual viewport -
 * showing up in the wrong place, or with its backdrop not actually
 * covering what's visible on screen. Pinning the body itself at the
 * current scroll offset avoids the whole class of bug, and restores the
 * scroll position on close.
 */
export function useBodyScrollLock() {
  useEffect(() => {
    const scrollY = window.scrollY;
    const { body } = document;
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";

    return () => {
      body.style.position = "";
      body.style.top = "";
      body.style.left = "";
      body.style.right = "";
      window.scrollTo({ top: scrollY, left: 0, behavior: "instant" });
    };
  }, []);
}
