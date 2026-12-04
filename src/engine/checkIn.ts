// Daily check-in: last night's sleep plus how the body feels, applied to today's readiness.
import type { DailyCheckIn, UserProfile } from "../types";

export const MAX_CHECK_INS = 90;

type Scale = 1 | 2 | 3 | 4 | 5;
const SCALE: Scale[] = [1, 2, 3, 4, 5];
const isScale = (value: unknown): value is Scale => SCALE.includes(value as Scale);

export const SORENESS_LABELS: Record<Scale, string> = { 1: "None", 2: "Light", 3: "Moderate", 4: "Sore", 5: "Very sore" };
export const ENERGY_LABELS: Record<Scale, string> = { 1: "Drained", 2: "Low", 3: "Okay", 4: "Good", 5: "Great" };

/** Returns a valid check-in or null (used when loading saved data and backups). */
export const normalizeCheckIn = (value: unknown): DailyCheckIn | null => {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) return null;
  if (typeof raw.sleepHours !== "number" || !Number.isFinite(raw.sleepHours) || raw.sleepHours < 0 || raw.sleepHours > 16) {
    return null;
  }
  if (!isScale(raw.sleepQuality) || !isScale(raw.soreness) || !isScale(raw.energy)) return null;
  return {
    date: raw.date,
    sleepHours: raw.sleepHours,
    sleepQuality: raw.sleepQuality,
    soreness: raw.soreness,
    energy: raw.energy
  };
};

/** Adds or replaces the check-in for its day; keeps the newest MAX_CHECK_INS days, oldest first. */
export const upsertCheckIn = (checkIns: DailyCheckIn[], next: DailyCheckIn): DailyCheckIn[] =>
  [...checkIns.filter((entry) => entry.date !== next.date), next]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-MAX_CHECK_INS);

export const findCheckIn = (checkIns: DailyCheckIn[], dayKey: string) =>
  checkIns.find((entry) => entry.date === dayKey) ?? null;

/** The profile as seen by today's scoring: last night's sleep replaces the usual values. */
export const applyCheckInToProfile = (profile: UserProfile, checkIn: DailyCheckIn | null): UserProfile =>
  checkIn ? { ...profile, sleepHours: checkIn.sleepHours, sleepQuality: checkIn.sleepQuality } : profile;

/**
 * Readiness points from how the body feels: no soreness +5 down to very sore -15,
 * energy from drained -8 to great +8.
 */
export const checkInReadinessAdjustment = (checkIn: DailyCheckIn | null) => {
  if (!checkIn) return 0;
  const soreness = { 1: 5, 2: 0, 3: -5, 4: -10, 5: -15 }[checkIn.soreness];
  const energy = (checkIn.energy - 3) * 4;
  return soreness + energy;
};
