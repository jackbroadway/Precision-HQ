"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function JournalIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/journal/log");
  }, [router]);

  return null;
}
