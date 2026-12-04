import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { MetricPill, OptionChip, ScreenHero, SectionCard } from "../components/ui";
import { localDateKey } from "../engine/dates";
import { generateProgressBotMessage, getWeeklySummary, getWorkoutPR, normalizeHabitForToday } from "../engine/habits";
import type { ProgressStackParamList } from "../navigation/types";
import { useApp } from "../store/AppContext";
import { HabitsSummaryCard } from "./progress/HabitsSummaryCard";
import { NutritionPanel } from "./progress/NutritionPanel";
import { useProgressStyles } from "./progress/styles";
import { TodayPanel } from "./progress/TodayPanel";

type ProgressMode = "today" | "nutrition" | "habits";
type Props = NativeStackScreenProps<ProgressStackParamList, "ProgressHome">;

const progressModes: Array<{ id: ProgressMode; label: string }> = [
  { id: "today", label: "Today" },
  { id: "nutrition", label: "Nutrition" },
  { id: "habits", label: "Habits" }
];

const EMPTY_TOTALS = { calories: 0, protein: 0, carbs: 0, fats: 0 };

/** Progress tab shell: today's macros and mode switcher; each mode lives in ./progress. */
export const ProgressScreen = ({ navigation }: Props) => {
  const { state, metrics, dietPlan, rank, palette } = useApp();
  const styles = useProgressStyles();
  const [mode, setMode] = useState<ProgressMode>("today");
  const [actionNote, setActionNote] = useState<string | null>(null);

  const habits = state.habits.map((habit) => normalizeHabitForToday(habit));
  const totals = state.dailyTotals[localDateKey()] ?? EMPTY_TOTALS;
  const proteinTarget = dietPlan?.protein;
  const weekly = getWeeklySummary(state.workoutLogs);
  const pr = getWorkoutPR(state.workoutLogs);
  const topHabit = habits.reduce<(typeof habits)[number] | undefined>(
    (best, habit) => (!best || habit.streak > best.streak ? habit : best),
    undefined
  );
  const coachNote =
    state.profile && metrics
      ? generateProgressBotMessage(state.profile, metrics, state.workoutLogs, habits)
      : "Complete onboarding to unlock the daily coach note.";

  const openChallenge = () => {
    setActionNote("Recovery challenge opened.");
    navigation.push("RecoveryChallenge", {});
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ScreenHero
        eyebrow="Daily progress"
        title="Progress"
        subtitle={actionNote ?? "Today's macros, habits and coach note in one place."}
        metric={proteinTarget ? `${Math.round(totals.protein)}/${proteinTarget}` : `${Math.round(totals.protein)}`}
        metricLabel="protein g"
        accent={palette.lime}
        icon="stats-chart-outline"
      />

      <View style={styles.modeRow}>
        {progressModes.map((entry) => (
          <OptionChip key={entry.id} label={entry.label} selected={mode === entry.id} onPress={() => setMode(entry.id)} />
        ))}
      </View>

      <View style={styles.metricRow}>
        <MetricPill
          label="Calories"
          value={dietPlan ? `${Math.round(totals.calories)}/${dietPlan.calories}` : `${Math.round(totals.calories)}`}
          tone={dietPlan && totals.calories > dietPlan.calories * 1.1 ? "warn" : "good"}
        />
        <MetricPill
          label="Protein"
          value={`${Math.round(totals.protein)} g`}
          tone={proteinTarget && totals.protein >= proteinTarget * 0.7 ? "good" : "warn"}
        />
        <MetricPill label="Sets this week" value={`${metrics?.totalSetsWeek ?? 0}`} tone="neutral" />
      </View>

      {mode === "today" ? (
        <>
          <SectionCard title="Today" subtitle="Your coach note, top habit and training week." accent={palette.lime}>
            <View style={styles.overviewGrid}>
              <View style={styles.overviewCard}>
                <Text style={styles.overviewLabel}>Coach note</Text>
                <Text style={styles.overviewValue}>
                  {metrics && metrics.readinessScore < 40 ? "Recovery day" : "Momentum building"}
                </Text>
                <Text style={styles.copy}>{coachNote}</Text>
              </View>
              <View style={styles.overviewCard}>
                <Text style={styles.overviewLabel}>Top habit</Text>
                <Text style={styles.overviewValue}>{topHabit?.name ?? "No habit yet"}</Text>
                <Text style={styles.copy}>
                  {topHabit ? `${topHabit.streak} day streak` : "Add a habit to start a streak."}
                </Text>
              </View>
              <View style={styles.overviewCard}>
                <Text style={styles.overviewLabel}>Weekly lift</Text>
                <Text style={styles.overviewValue}>{weekly.volume} kg</Text>
                <Text style={styles.copy}>PR {pr ?? "not set"} - Rank {rank}</Text>
              </View>
            </View>
          </SectionCard>
          <TodayPanel habits={habits} />
        </>
      ) : null}

      {mode === "nutrition" ? <NutritionPanel onNote={setActionNote} /> : null}

      {mode === "habits" ? (
        <HabitsSummaryCard habits={habits} onOpenDashboard={() => navigation.push("Habits")} onOpenChallenge={openChallenge} />
      ) : null}
    </ScrollView>
  );
};
