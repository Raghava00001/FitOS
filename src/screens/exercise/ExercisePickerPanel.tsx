// "Train" mode: pick a lift (filtered by muscle) and open its detail screen to train it.
import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { OptionChip, SectionCard } from "../../components/ui";
import { EXERCISES } from "../../data/exercises";
import { formatShortDate } from "../../engine/fitness";
import { useApp } from "../../store/AppContext";
import type { MuscleGroup, WorkoutLog } from "../../types";
import { useExerciseStyles } from "./styles";

type Props = { onOpenExercise: (exerciseId: string) => void };

type Filter = MuscleGroup | "all";

/** Latest log per exercise, for the "last trained" line on each card. */
const latestLogByExercise = (logs: WorkoutLog[]) => {
  const latest = new Map<string, WorkoutLog>();
  logs.forEach((log) => {
    const current = latest.get(log.exerciseId);
    if (!current || new Date(log.date).getTime() > new Date(current.date).getTime()) {
      latest.set(log.exerciseId, log);
    }
  });
  return latest;
};

export const ExercisePickerPanel = ({ onOpenExercise }: Props) => {
  const { state, palette } = useApp();
  const styles = useExerciseStyles();
  const [filter, setFilter] = useState<Filter>("all");

  const muscles = useMemo(() => [...new Set(EXERCISES.map((item) => item.targetMuscle))], []);
  const latest = useMemo(() => latestLogByExercise(state.workoutLogs), [state.workoutLogs]);
  const visible = filter === "all" ? EXERCISES : EXERCISES.filter((item) => item.targetMuscle === filter);

  return (
    <SectionCard
      title="Pick a lift"
      subtitle="Open an exercise to see its memory, form cues, trend and the full session logger."
      accent={palette.orange}
    >
      <View style={styles.chips}>
        <OptionChip label="all" selected={filter === "all"} onPress={() => setFilter("all")} />
        {muscles.map((muscle) => (
          <OptionChip key={muscle} label={muscle} selected={filter === muscle} onPress={() => setFilter(muscle)} />
        ))}
      </View>
      {visible.map((item) => {
        const last = latest.get(item.id);
        const topWeight = last && last.sets.length > 0 ? Math.max(...last.sets.map((set) => set.weightKg)) : null;
        return (
          <Pressable
            key={item.id}
            onPress={() => onOpenExercise(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`Train ${item.name}`}
            style={({ pressed }) => [styles.generatorCard, styles.pickerRow, pressed ? styles.pageMetaPillPressed : null]}
          >
            <View style={styles.pickerBody}>
              <Text style={styles.planTitle}>{item.name}</Text>
              <Text style={styles.exerciseText}>
                {item.targetMuscle} - {item.defaultRepRange} reps - rest {item.restSeconds}s
              </Text>
              <Text style={styles.copy}>
                {last
                  ? `Last trained ${formatShortDate(last.date)}${topWeight !== null ? ` - top set ${topWeight} kg` : ""}`
                  : "Not trained yet"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={palette.orange} />
          </Pressable>
        );
      })}
    </SectionCard>
  );
};
