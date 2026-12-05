// "Today" mode: weekly/monthly snapshot and the habit heatmap.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { HabitHeatmap } from "../../components/HabitHeatmap";
import { MiniStat, OptionChip, SectionCard } from "../../components/ui";
import { getMonthlySummary, getWeeklySummary, getWorkoutPR } from "../../engine/habits";
import { useApp } from "../../store/AppContext";
import type { Habit } from "../../types";
import { useProgressStyles } from "./styles";

type Props = { habits: Habit[] };

export const TodayPanel = ({ habits }: Props) => {
  const { state, metrics, rank, palette } = useApp();
  const styles = useProgressStyles();
  const [trackedHabitId, setTrackedHabitId] = useState("");
  const trackedHabit = habits.find((habit) => habit.id === trackedHabitId) ?? habits[0];
  const weekly = getWeeklySummary(state.workoutLogs);
  const monthly = getMonthlySummary(state.workoutLogs);
  const pr = getWorkoutPR(state.workoutLogs);

  return (
    <>
      <SectionCard title="Daily snapshot" subtitle="Key numbers for this week and month." accent={palette.gold}>
        <View style={styles.metricRow}>
          <MiniStat label="PR" value={pr ?? "Not yet"} />
          <MiniStat label="Rank" value={rank} />
          <MiniStat label="Consistency" value={`${metrics?.consistencyRank ?? 0}`} />
        </View>
        <View style={styles.metricRow}>
          <MiniStat label="Weekly sessions" value={`${weekly.sessions}`} />
          <MiniStat label="Monthly volume" value={`${monthly.volume} kg`} />
          <MiniStat
            label="Body fat"
            value={state.profile ? `${state.profile.bodyFatMeasured === false ? "~" : ""}${state.profile.bodyFatPct}%` : "--"}
            detail={state.profile?.bodyFatMeasured === false ? "assumed" : undefined}
          />
        </View>
      </SectionCard>

      <SectionCard title="Habit heatmap" subtitle="Pick a habit to see its streak calendar." accent={palette.teal}>
        {trackedHabit ? (
          <>
            <View style={styles.chips}>
              {habits.map((habit) => (
                <OptionChip
                  key={habit.id}
                  label={habit.name}
                  selected={trackedHabit.id === habit.id}
                  onPress={() => setTrackedHabitId(habit.id)}
                />
              ))}
            </View>
            <HabitHeatmap
              habitName={trackedHabit.name}
              streak={trackedHabit.streak}
              historyDates={trackedHabit.historyDates ?? []}
            />
          </>
        ) : (
          <Text style={styles.copy}>Create your first habit to unlock the calendar-style tracker.</Text>
        )}
      </SectionCard>
    </>
  );
};
