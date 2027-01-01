import { forwardRef } from "react";
import { formatRisk, formatResult } from "@/lib/supabase/format";
import type { Trade } from "@/lib/supabase/types";

type Props = {
  trade: Trade;
  screenshotUrl?: string | null;
  screenshotOrientation?: "portrait" | "landscape" | null;
};

export const ShareTradeCard = forwardRef<HTMLDivElement, Props>(
  function ShareTradeCard(
    { trade, screenshotUrl, screenshotOrientation },
    ref,
  ) {
    const isWin = trade.result_value > 0;
    const isFlat = trade.result_value === 0;
    const resultColor = isFlat
      ? "#B9AE9A"
      : isWin
        ? "#3FAE6B"
        : "#D6584F";
    const hasScreenshot = Boolean(screenshotUrl);
    const isPortrait = hasScreenshot && screenshotOrientation === "portrait";

    const screenshotBox = isPortrait
      ? { width: 460, height: 818 }
      : { width: 700, height: 320 };
    const cardHeight = isPortrait ? 1250 : 900;

    return (
      <div
        ref={ref}
        style={{
          width: 900,
          height: cardHeight,
          background:
            "radial-gradient(ellipse 1000px 900px at 85% -10%, rgba(201,160,106,0.25) 0%, rgba(10,8,0,0) 60%), linear-gradient(160deg, #0A0800 0%, #17110a 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 48,
          fontFamily: "var(--font-body, sans-serif)",
        }}
      >
        <img
          src="/brand/logo.png"
          alt="Precision HQ"
          width={360}
          height={89}
          style={{ width: 180, height: "auto" }}
        />

        <div
          style={{
            marginTop: 28,
            fontFamily: "var(--font-heading, sans-serif)",
            fontSize: 34,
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
            marginTop: 6,
            fontFamily: "var(--font-mono, monospace)",
            fontSize: 16,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: trade.direction === "Long" ? "#3FAE6B" : "#D6584F",
          }}
        >
          {trade.direction} &middot; {trade.session}
        </div>

        {hasScreenshot && (
          <img
            src={screenshotUrl ?? undefined}
            alt=""
            style={{
              marginTop: 24,
              width: screenshotBox.width,
              height: screenshotBox.height,
              borderRadius: 12,
              border: "1px solid rgba(201,160,106,0.35)",
              objectFit: "cover",
            }}
          />
        )}

        <div
          style={{
            marginTop: hasScreenshot ? 24 : 36,
            fontFamily: "var(--font-heading, sans-serif)",
            fontSize: hasScreenshot ? (isPortrait ? 56 : 64) : 88,
            fontWeight: 700,
            color: resultColor,
            lineHeight: 1,
          }}
        >
          {formatResult(trade)}
        </div>
        <div
          style={{
            marginTop: 8,
            fontFamily: "var(--font-mono, monospace)",
            fontSize: 14,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: "#8A8070",
          }}
        >
          Risked {formatRisk(trade)}
        </div>

        {!hasScreenshot && trade.setup_tag && (
          <div
            style={{
              marginTop: 24,
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid rgba(201,160,106,0.4)",
              background: "rgba(201,160,106,0.08)",
              fontFamily: "var(--font-mono, monospace)",
              fontSize: 13,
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
            marginTop: hasScreenshot ? 20 : 32,
            fontFamily: "var(--font-mono, monospace)",
            fontSize: 13,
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
        <div
          style={{
            marginTop: 10,
            fontFamily: "var(--font-mono, monospace)",
            fontSize: 10,
            letterSpacing: 1,
            textTransform: "uppercase",
            color: "#423E34",
          }}
        >
          Educational only, not financial advice
        </div>
      </div>
    );
  },
);
