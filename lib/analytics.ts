// Thin wrapper around GoatCounter's client API (see app/layout.tsx), so
// calling this before the script has finished loading is just a no-op
// instead of throwing, same as if GoatCounter is blocked entirely.
export function trackEvent(name: string, props?: Record<string, string>) {
  if (typeof window === "undefined") return;
  const goatcounter = (
    window as typeof window & {
      goatcounter?: {
        count?: (opts: { path: string; title?: string; event?: boolean }) => void;
      };
    }
  ).goatcounter;

  const extra =
    props && Object.keys(props).length > 0
      ? ` (${Object.entries(props)
          .map(([key, value]) => `${key}=${value}`)
          .join(", ")})`
      : "";

  goatcounter?.count?.({ path: `${name}${extra}`, event: true });
}
