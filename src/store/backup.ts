// Backup format: the whole app state as versioned JSON the user can share and paste back.
// Pure (no React or storage) so it is unit tested.
import type { AppState } from "../types";
import { normalizeHydratedState } from "./persistence";

export const BACKUP_APP_ID = "fitos";
export const BACKUP_VERSION = 1;
/** Storage key prefix for the automatic copy taken before a restore replaces the data. */
export const PRE_RESTORE_PREFIX = "fitos-state-before-restore-";

type BackupFile = {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  state: Omit<AppState, "hydrated" | "tab">;
};

export const buildBackup = (state: AppState, now = new Date().toISOString()): string => {
  const { hydrated: _hydrated, tab: _tab, ...data } = state;
  const file: BackupFile = { app: BACKUP_APP_ID, version: BACKUP_VERSION, exportedAt: now, state: data };
  return JSON.stringify(file);
};

export type BackupSummary = { exportedAt: string; workouts: number; sets: number; foods: number; habits: number; checkIns: number };

export const summarizeState = (state: Pick<AppState, "workoutLogs" | "foodLogs" | "habits" | "checkIns">) => ({
  workouts: state.workoutLogs.length,
  sets: state.workoutLogs.reduce((total, log) => total + log.sets.length, 0),
  foods: state.foodLogs.length,
  habits: state.habits.length,
  checkIns: state.checkIns.length
});

export type ParsedBackup = { ok: true; state: AppState; summary: BackupSummary } | { ok: false; error: string };

/** Validates pasted backup text. Never throws; the restored state goes through the normal loader. */
export const parseBackup = (text: string): ParsedBackup => {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: "Paste the backup text first." };
  let raw: unknown;
  try {
    raw = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: "That isn't a FitOS backup: the text is incomplete or changed. Copy the whole backup." };
  }
  if (!raw || typeof raw !== "object" || (raw as { app?: unknown }).app !== BACKUP_APP_ID) {
    return { ok: false, error: "That text isn't a FitOS backup." };
  }
  const file = raw as Partial<BackupFile>;
  if (typeof file.version !== "number" || file.version > BACKUP_VERSION) {
    return { ok: false, error: "This backup was made by a newer FitOS. Update the app, then restore." };
  }
  const state = normalizeHydratedState(file.state);
  if (!state.profile) return { ok: false, error: "This backup has no profile in it, so there is nothing to restore." };
  return {
    ok: true,
    state,
    summary: { exportedAt: typeof file.exportedAt === "string" ? file.exportedAt : "", ...summarizeState(state) }
  };
};
