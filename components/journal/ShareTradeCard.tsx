import { forwardRef } from "react";
import { formatRisk, formatResult } from "@/lib/supabase/format";
import type { Trade } from "@/lib/supabase/types";

export const ShareTradeCard = forwardRef<HTMLDivElement, { trade: Trade }>(
  function ShareTradeCard({ trade }, ref) {
    const isWin = trade.result_value > 0;
    const isFlat = trade.result_value === 0;
    const resultColor = isFlat
      ? "#B9AE9A"
      : isWin
        ? "#3FAE6B"
        : "#D6584F";

    return (
      <div
        ref={ref}
        style={{
          width: 1080,
          height: 1350,
          background: "linear-gradient(180deg, #0A0800 0%, #140F06 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 80,
          fontFamily: "var(--font-body, sans-serif)",
        }}
      >
        <img
          src="/brand/logo.png"
          alt="Precision HQ"
          width={360}
          height={89}
          style={{ width: 300, height: "auto" }}
        />

        <div
          style={{
            marginTop: 64,
            fontFamily: "var(--font-heading, sans-serif)",
            fontSize: 56,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: "#F2EDE3",
            textAlign: "center",
          }}
        >
          {trade.pair}
        </div>
        <div
          style={{
            marginTop: 12,
            fontFamily: "var(--font-mono, monospace)",
            fontSize: 26,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: trade.direction === "Long" ? "#3FAE6B" : "#D6584F",
          }}
        >
          {trade.direction} &middot; {trade.session}
        </div>

        <div
          style={{
            marginTop: 72,
            fontFamily: "var(--font-heading, sans-serif)",
            fontSize: 140,
            fontWeight: 700,
            color: resultColor,
            lineHeight: 1,
          }}
        >
          {formatResult(trade)}
        </div>
        <div
          style={{
            marginTop: 16,
            fontFamily: "var(--font-mono, monospace)",
            fontSize: 22,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: "#8A8070",
          }}
        >
          Risked {formatRisk(trade)}
        </div>

        {trade.setup_tag && (
          <div
            style={{
              marginTop: 48,
              padding: "12px 28px",
              borderRadius: 999,
              border: "1px solid rgba(201,160,106,0.4)",
              background: "rgba(201,160,106,0.08)",
              fontFamily: "var(--font-mono, monospace)",
              fontSize: 20,
              letterSpacing: 1.5,
              textTransform: "uppercase",
              color: "#C9A06A",
            }}
          >
            {trade.setup_tag}
          </div>
        )}

        <div
          style={{
            marginTop: 96,
            fontFamily: "var(--font-mono, monospace)",
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: "#5C5648",
          }}
        >
          {new Date(trade.created_at).toLocaleDateString(undefined, {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}{" "}
          &middot; precisionhq.io
        </div>
      </div>
    );
  },
);
