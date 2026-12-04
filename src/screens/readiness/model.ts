// Pure logic behind the Readiness screen: zone, coach plan and the factors behind the score.
import { ENERGY_LABELS, SORENESS_LABELS } from "../../engine/checkIn";
import type { DailyCheckIn, UserProfile } from "../../types";

export type Tone = "good" | "caution" | "bad" | "info" | "load";

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Stroke offset for a ring showing `value`% of its circumference. */
export const ringDashOffset = (value: number, circumference: number) =>
  circumference * (1 - clamp(value, 0, 100) / 100);

export type ReadinessZone = {
  tone: Tone;
  icon: "flash" | "pulse" | "shield-checkmark";
  shortLabel: string;
  title: string;
  summary: string;
  actionSteps: string[];
};

export const getReadinessZone = (readiness: number, safeJumpPct: number): ReadinessZone => {
  if (readiness >= 70) {
    return {
      tone: "good",
      icon: "flash",
      shortLabel: "Push",
      title: "Green zone",
      summary: "You're ready for normal loading and steady progress today.",
      actionSteps: [
        "Run your main working sets as planned.",
        `Add weight only within the ${safeJumpPct}% safe jump.`,
        "Build momentum; leave max attempts for another day."
      ]
    };
  }
  if (readiness >= 40) {
    return {
      tone: "caution",
      icon: "pulse",
      shortLabel: "Hold",
      title: "Yellow zone",
      summary: "Train today, but aim for quality work rather than heavy loads.",
      actionSteps: [
        "Keep the session, but cut intensity by around 10-15%.",
        "Choose clean reps over aggressive top sets.",
        "Take full rest periods and stop one rep earlier than usual."
      ]
    };
  }
  return {
    tone: "bad",
    icon: "shield-checkmark",
    shortLabel: "Recover",
    title: "Red zone",
    summary: "Recovery work will move you forward more than heavy lifting right now.",
    actionSteps: [
      "Swap heavy work for mobility, walking or light technique sets.",
      "Skip big jumps and low-rep grinders today.",
      "Protect tonight's sleep; recovering is today's win."
    ]
  };
};

export const LOAD_MODE_COPY: Record<string, string> = {
  rest: "Rest day. Keep the weights off today.",
  recovery: "Recovery mode. Trim working loads and stay well short of failure.",
  moderate: "Moderate load. Train with intent, but don't chase new PRs.",
  high: "Full load. Your recovery supports a normal progression day."
};

export const describeLoadMode = (mode: string) =>
  LOAD_MODE_COPY[mode] ?? "Use the score to guide the session, not to fight it.";

export type ReadinessFactor = {
  label: string;
  /** 0-100, already clamped. */
  value: number;
  /** How to read the bar; stress-type factors are better when low. */
  hint: "higher is better" | "lower is better" | "recent training";
  tone: Tone;
  note: string;
};

type FactorMetrics = {
  stressScore: number;
  recoveryPotential: number;
  totalSetsWeek: number;
  totalWeightLiftedWeek: number;
};

export const buildReadinessFactors = (
  baseProfile: UserProfile,
  metrics: FactorMetrics,
  checkIn: DailyCheckIn | null = null
): ReadinessFactor[] => {
  const profile = checkIn
    ? { ...baseProfile, sleepHours: checkIn.sleepHours, sleepQuality: checkIn.sleepQuality }
    : baseProfile;
  const sleep = clamp(Math.round((Math.min(profile.sleepHours, 8) / 8) * 55 + profile.sleepQuality * 9), 0, 100);
  const stress = clamp(Math.round(metrics.stressScore), 0, 100);
  const recovery = clamp(Math.round(metrics.recoveryPotential), 0, 100);
  const weekly = clamp(metrics.totalSetsWeek * 6, 0, 100);
  // Weekly work hours on a 0-80 h scale: a standard 40 h week sits at 50, the same point where
  // life strain starts adding for long days.
  const weeklyWorkHours = profile.workHoursPerDay * profile.workDaysPerWeek;
  const work = clamp(Math.round((weeklyWorkHours / 80) * 100), 0, 100);

  return [
    {
      label: "Sleep",
      value: sleep,
      hint: "higher is better",
      tone: profile.sleepHours >= 7 ? "good" : "caution",
      note: checkIn
        ? `Last night: ${checkIn.sleepHours}h at quality ${checkIn.sleepQuality}/5 (today's check-in).`
        : `Usual sleep ${profile.sleepHours}h at quality ${profile.sleepQuality}/5. Check in to use last night's sleep.`
    },
    ...(checkIn
      ? [
          {
            label: "How you feel",
            value: clamp(Math.round(((6 - checkIn.soreness) + checkIn.energy - 2) * 12.5), 0, 100),
            hint: "higher is better" as const,
            tone: (checkIn.soreness >= 4 || checkIn.energy <= 2 ? "caution" : "good") as Tone,
            note: `Soreness ${SORENESS_LABELS[checkIn.soreness].toLowerCase()}, energy ${ENERGY_LABELS[checkIn.energy].toLowerCase()}.`
          }
        ]
      : []),
    {
      label: "Life strain",
      value: stress,
      hint: "lower is better",
      tone: stress <= 30 ? "good" : stress <= 60 ? "caution" : "bad",
      note:
        profile.workHoursPerDay > 0
          ? `Lifestyle stress is ${profile.lifestyleStress} with ${profile.workHoursPerDay} work hours a day.`
          : `Lifestyle stress is ${profile.lifestyleStress}.`
    },
    {
      label: "Recovery potential",
      value: recovery,
      hint: "higher is better",
      tone: recovery >= 60 ? "good" : recovery >= 40 ? "caution" : "bad",
      note: `Recovery consistency is ${profile.recoveryConsistency}; daily activity is ${profile.activityLevel}.`
    },
    {
      label: "Training this week",
      value: weekly,
      hint: "recent training",
      tone: "load",
      note: `${metrics.totalSetsWeek} ${metrics.totalSetsWeek === 1 ? "set" : "sets"} and ${metrics.totalWeightLiftedWeek} kg in the last 7 days.`
    },
    {
      label: "Work load",
      value: work,
      hint: "lower is better",
      tone: work >= 75 ? "bad" : work > 55 ? "caution" : "good",
      note:
        profile.workDaysPerWeek === 0 || profile.workHoursPerDay === 0
          ? "No regular work hours, so work adds little to recovery demands."
          : `About ${Math.round(weeklyWorkHours)} work hours a week (${profile.workDaysPerWeek} days of ${profile.workHoursPerDay}h).`
    }
  ];
};

export const describeInjuries = (injuries: UserProfile["injuries"]) =>
  injuries.length > 0
    ? `Flagged: ${injuries.map((injury) => injury.area).join(", ")}. Keep exercise choice and range of motion conservative for these areas.`
    : "No injuries flagged, so nothing is limiting today's exercise choice.";
