import { supabase } from "./client";
import type { Trade } from "./types";

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function toCsv(trades: Trade[]) {
  const headers = [
    "created_at",
    "pair",
    "direction",
    "session",
    "risk_value",
    "risk_unit",
    "result_value",
    "result_unit",
    "setup_tag",
    "emotion",
    "followed_plan",
    "notes",
  ];
  const rows = trades.map((t) =>
    headers
      .map((h) => {
        const value = t[h as keyof Trade];
        const cell = value === null || value === undefined ? "" : String(value);
        return `"${cell.replace(/"/g, '""')}"`;
      })
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

/** Pulls every trade belonging to the signed-in member (RLS already scopes
 * this to their own rows) and downloads it as a file in the browser. */
export async function exportTrades(format: "json" | "csv") {
  const { data, error } = await supabase
    .from("trades")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw error;
  const trades = (data ?? []) as Trade[];
  const date = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    downloadFile(
      `precision-hq-journal-${date}.json`,
      JSON.stringify(trades, null, 2),
      "application/json"
    );
  } else {
    downloadFile(
      `precision-hq-journal-${date}.csv`,
      toCsv(trades),
      "text/csv"
    );
  }
}

/** Calls the Netlify function that holds the service-role key, since
 * deleting an auth user can't be done with the public anon key. */
export async function deleteAccount() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Not signed in.");

  const res = await fetch("/.netlify/functions/delete-account", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Failed to delete account.");
  }

  await supabase.auth.signOut();
}
