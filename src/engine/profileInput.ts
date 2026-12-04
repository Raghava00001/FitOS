// Shared parsing and realistic ranges for body and lifestyle numbers typed by the user.
// Used by onboarding and the edit-profile sheet so both accept the same values.

export type NumericField = "weightKg" | "heightCm" | "ageYears" | "bodyFatPct" | "sleepHours" | "workHoursPerDay" | "workDaysPerWeek";

export const PROFILE_RANGES: Record<NumericField, { min: number; max: number; message: string }> = {
  weightKg: { min: 25, max: 350, message: "Enter a body weight between 25 and 350 kg." },
  heightCm: { min: 100, max: 250, message: "Enter a height between 100 and 250 cm." },
  ageYears: { min: 14, max: 90, message: "Enter an age between 14 and 90." },
  bodyFatPct: { min: 3, max: 60, message: "Enter body fat between 3 and 60%, or leave it blank." },
  sleepHours: { min: 1, max: 16, message: "Enter sleep between 1 and 16 hours." },
  // 0 is valid: students, retired people and anyone not working.
  workHoursPerDay: { min: 0, max: 20, message: "Enter work hours between 0 and 20." },
  workDaysPerWeek: { min: 0, max: 7, message: "Enter work days between 0 and 7." }
};

/** Parses a typed number, accepting a comma as the decimal mark. Blank or junk gives NaN. */
export const readNumber = (raw: string) => {
  const trimmed = raw.trim().replace(",", ".");
  return trimmed === "" ? NaN : Number(trimmed);
};

/** Returns the parsed value rounded to one decimal, or the field's error message. */
export const parseProfileNumber = (field: NumericField, raw: string): { ok: true; value: number } | { ok: false; error: string } => {
  const range = PROFILE_RANGES[field];
  const value = readNumber(raw);
  if (!Number.isFinite(value) || value < range.min || value > range.max) return { ok: false, error: range.message };
  return { ok: true, value: Math.round(value * 10) / 10 };
};

/** Validates several fields in order and returns the first error, or null. */
export const firstProfileError = (fields: Partial<Record<NumericField, string>>) => {
  for (const [field, raw] of Object.entries(fields) as Array<[NumericField, string]>) {
    const result = parseProfileNumber(field, raw);
    if (!result.ok) return result.error;
  }
  return null;
};
