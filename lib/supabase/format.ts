import { CURRENCIES, isCurrencyUnit, type Trade } from "./types";

export function formatRisk(trade: Pick<Trade, "risk_value" | "risk_unit">) {
  return isCurrencyUnit(trade.risk_unit)
    ? `${CURRENCIES[trade.risk_unit]}${trade.risk_value}`
    : `${trade.risk_value}%`;
}

export function formatResult(trade: Pick<Trade, "result_value" | "result_unit">) {
  const { result_value: value, result_unit: unit } = trade;
  // Sign goes before the currency symbol ("-$50"), never after it ("$-50").
  const sign = value < 0 ? "-" : value > 0 ? "+" : "";
  const magnitude = Math.abs(value);
  return isCurrencyUnit(unit)
    ? `${sign}${CURRENCIES[unit]}${magnitude}`
    : `${sign}${magnitude}R`;
}
