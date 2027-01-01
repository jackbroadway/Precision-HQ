import type { Trade } from "./types";

export function formatRisk(trade: Pick<Trade, "risk_value" | "risk_unit">) {
  return trade.risk_unit === "currency"
    ? `$${trade.risk_value}`
    : `${trade.risk_value}%`;
}

export function formatResult(trade: Pick<Trade, "result_value" | "result_unit">) {
  const sign = trade.result_value > 0 ? "+" : "";
  return trade.result_unit === "currency"
    ? `${sign}$${trade.result_value}`
    : `${sign}${trade.result_value}R`;
}
