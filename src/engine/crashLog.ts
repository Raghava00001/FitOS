// Local crash log: the last few errors, kept on the phone so they can be shared when reporting a bug.

export const CRASH_LOG_KEY = "fitos-crash-log";
export const MAX_CRASHES = 10;

export type CrashEntry = {
  at: string;
  message: string;
  /** First lines of the stack, enough to locate the problem. */
  stack: string;
  fatal: boolean;
};

const trimLines = (text: string | undefined, lines: number) =>
  (text ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, lines)
    .join("\n");

export const describeError = (error: unknown, fatal: boolean, componentStack?: string, now = new Date().toISOString()): CrashEntry => {
  const err = error instanceof Error ? error : new Error(typeof error === "string" ? error : "Unknown error");
  return {
    at: now,
    message: err.message.slice(0, 300) || err.name,
    stack: trimLines(componentStack ? `${err.stack ?? ""}\n${componentStack}` : err.stack, 12),
    fatal
  };
};

/** Parses the stored log (tolerating junk) and appends an entry, keeping the newest MAX_CRASHES. */
export const appendCrash = (stored: string | null, entry: CrashEntry): CrashEntry[] => {
  let existing: CrashEntry[] = [];
  try {
    const parsed = stored ? JSON.parse(stored) : [];
    if (Array.isArray(parsed)) existing = parsed.filter((item) => item && typeof item.message === "string");
  } catch {
    existing = [];
  }
  return [...existing, entry].slice(-MAX_CRASHES);
};
