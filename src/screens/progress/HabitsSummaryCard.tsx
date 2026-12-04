// "Habits" mode: a short summary with the way into the habit dashboard.
import React from "react";
import { Text, View } from "react-native";
import { GhostButton, MiniStat, PrimaryButton, SectionCard } from "../../components/ui";
import { getAtRiskHabits, getBrokenHabits } from "../../engine/habits";
import { useApp } from "../../store/AppContext";
import type { Habit } from "../../types";
import { useProgressStyles } from "./styles";

type Props = {
  habits: Habit[];
  onOpenDashboard: () => void;
  onOpenChallenge: () => void;
};

export const HabitsSummaryCard = ({ habits, onOpenDashboard, onOpenChallenge }: Props) => {
  const { state, palette } = useApp();
  const styles = useProgressStyles();
  const brokenHabits = getBrokenHabits(habits);
  const atRiskHabits = getAtRiskHabits(habits);
  const topStreak = habits.reduce((best, habit) => Math.max(best, habit.streak), 0);

  return (
    <SectionCard title="Habits" subtitle="Tick off slots, add habits or recover a broken streak." accent={palette.blue}>
      <View style={styles.metricRow}>
        <MiniStat label="Habits" value={`${habits.length}`} />
        <MiniStat label="Top streak" value={`${topStreak} days`} />
        <MiniStat label="At risk today" value={`${atRiskHabits.length}`} />
      </View>
      {brokenHabits.length > 0 ? (
        <Text style={styles.copy}>
          {brokenHabits.length} streak{brokenHabits.length === 1 ? "" : "s"} broke after a missed day. Recover{" "}
          {brokenHabits.length === 1 ? "it" : "them"} from the dashboard.
        </Text>
      ) : null}
      <PrimaryButton label="Open habit dashboard" onPress={onOpenDashboard} />
      {state.activeChallenge ? <GhostButton label="Open active recovery challenge" onPress={onOpenChallenge} /> : null}
    </SectionCard>
  );
};
