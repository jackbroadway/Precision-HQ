import { LOGIN_ENABLED } from '@/lib/account';

/**
 * Preview mode (sign in switched off). Demo helpers only run here: automatic
 * chat replies, "skip to after the game", couples saying yes, sample reports.
 * They switch off by themselves once real accounts are on.
 */
export const DEMO = !LOGIN_ENABLED;
