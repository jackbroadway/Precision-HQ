import type { Trade } from "./types";

export type GroupStats = {
  count: number;
  winRate: number;
  avgR: number;
  totalR: number;
};

export function computeGroupStats(trades: Trade[]): GroupStats {
  const count = trades.length;
  if (count === 0) return { count: 0, winRate: 0, avgR: 0, totalR: 0 };
  const wins = trades.filter((t) => t.result_r > 0).length;
  const totalR = trades.reduce((sum, t) => sum + t.result_r, 0);
  return {
    count,
    winRate: (wins / count) * 100,
    avgR: totalR / count,
    totalR,
  };
}
