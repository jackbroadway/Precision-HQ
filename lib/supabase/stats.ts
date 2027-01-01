import type { ResultUnit, Trade } from "./types";

export type GroupStats = {
  count: number;
  winRate: number;
  avgResult: number;
  totalResult: number;
  /** "mixed" when the group has both R-multiple and currency results —
   * summing/averaging across units isn't meaningful, so callers should
   * show a neutral label rather than claiming "R" or "$". */
  unit: ResultUnit | "mixed";
};

export function computeGroupStats(trades: Trade[]): GroupStats {
  const count = trades.length;
  if (count === 0) {
    return { count: 0, winRate: 0, avgResult: 0, totalResult: 0, unit: "r" };
  }
  const wins = trades.filter((t) => t.result_value > 0).length;
  const totalResult = trades.reduce((sum, t) => sum + t.result_value, 0);
  const firstUnit = trades[0].result_unit;
  const unit: ResultUnit | "mixed" = trades.every(
    (t) => t.result_unit === firstUnit
  )
    ? firstUnit
    : "mixed";

  return {
    count,
    winRate: (wins / count) * 100,
    avgResult: totalResult / count,
    totalResult,
    unit,
  };
}
