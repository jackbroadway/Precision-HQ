import type { ResultUnit, Trade } from "./types";

export type UnitStats = {
  unit: ResultUnit;
  count: number;
  avgResult: number;
  totalResult: number;
};

export type GroupStats = {
  count: number;
  /** Win rate works across units, so it covers every trade in the group. */
  winRate: number;
  /** One entry per unit actually logged (R first, then currency). R and
   * currency results are never added together. */
  results: UnitStats[];
};

const UNITS: ResultUnit[] = ["r", "gbp", "usd"];

export function computeGroupStats(trades: Trade[]): GroupStats {
  const count = trades.length;
  const wins = trades.filter((t) => t.result_value > 0).length;

  const results = UNITS.flatMap((unit) => {
    const group = trades.filter((t) => t.result_unit === unit);
    if (group.length === 0) return [];
    const totalResult = group.reduce((sum, t) => sum + t.result_value, 0);
    return [
      {
        unit,
        count: group.length,
        avgResult: totalResult / group.length,
        totalResult,
      },
    ];
  });

  return { count, winRate: count ? (wins / count) * 100 : 0, results };
}
