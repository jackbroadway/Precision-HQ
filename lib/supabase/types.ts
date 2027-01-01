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

export type Trade = {
  id: string;
  user_id: string;
  pair: string;
  direction: Direction;
  session: Session;
  risk_percent: number;
  result_r: number;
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
