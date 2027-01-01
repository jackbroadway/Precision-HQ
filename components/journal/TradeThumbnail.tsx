"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export function TradeThumbnail({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase.storage
      .from("trade-screenshots")
      .createSignedUrl(path, 60 * 10)
      .then(({ data }) => {
        if (!cancelled && data) setUrl(data.signedUrl);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (!url) {
    return <div className="h-14 w-14 shrink-0 rounded-lg bg-surface-raised" />;
  }

  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={url}
      alt="Trade screenshot"
      className="h-14 w-14 shrink-0 rounded-lg object-cover"
    />
  );
}
