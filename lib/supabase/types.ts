export const SESSIONS = [
  "London",
  "New York",
  "Asian",
  "London/NY Overlap",
] as const;

export const EMOTIONS = [
  "Calm",
  "Confident",
  "Disciplined",
  "Anxious",
  "FOMO",
  "Greedy",
  "Revenge",
  "Bored",
] as const;

export type Direction = "Long" | "Short";
export type Session = (typeof SESSIONS)[number];
export type Emotion = (typeof EMOTIONS)[number];
export const CURRENCIES = { usd: "$", gbp: "£" } as const;
export type Currency = keyof typeof CURRENCIES;
export type RiskUnit = "percent" | Currency;
export type ResultUnit = "r" | Currency;

export function isCurrencyUnit(unit: string): unit is Currency {
  return unit in CURRENCIES;
}

export type Trade = {
  id: string;
  user_id: string;
  pair: string;
  direction: Direction;
  session: Session;
  risk_value: number;
  risk_unit: RiskUnit;
  result_value: number;
  result_unit: ResultUnit;
  setup_tag: string | null;
  emotion: string | null;
  followed_plan: boolean;
  notes: string | null;
  screenshot_path: string | null;
  created_at: string;
};

export type WeeklyReview = {
  id: string;
  user_id: string;
  week_start: string;
  reflection: string | null;
  updated_at: string;
};
