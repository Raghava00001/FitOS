// "History" mode: every saved session grouped by day; tap a row to expand that lift's full history in place.
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SectionCard } from "../../components/ui";
import { formatShortDate } from "../../engine/fitness";
import { memoryEntriesFor, setsForLiftDay } from "../../engine/workoutLog";
import { ConfirmRemoveButton } from "../../components/ConfirmRemoveButton";
import { useApp } from "../../store/AppContext";
import { buildExerciseHistoryRows, groupHistoryByDay, HistoryRow } from "./helpers";
import { useProfileStyles } from "./styles";

/** One row per lift per day, from the shared workout logs (every lift ever logged, custom ones too). */
const useWorkoutHistory = () => {
  const { state } = useApp();
  const rows = useMemo(() => {
    const lifts = new Map<string, { id: string; name: string }>();
    state.workoutLogs.forEach((log) => {
      const key = log.exerciseName.trim().toLowerCase();
      if (!lifts.has(key)) lifts.set(key, { id: log.exerciseId, name: log.exerciseName });
    });
    return [...lifts.values()].flatMap((lift) =>
      buildExerciseHistoryRows(lift, memoryEntriesFor(state.workoutLogs, lift.name))
    );
  }, [state.workoutLogs]);
  return { rows, loading: !state.hydrated, error: "" };
};

const plural = (count: number) => `${count} ${count === 1 ? "set" : "sets"}`;

export const HistoryPanel = () => {
  const { palette, state, removeSet } = useApp();
  const styles = useProfileStyles();
  const { rows, loading, error } = useWorkoutHistory();
  const [expandedKey, setExpandedKey] = useState("");
  const groups = useMemo(() => groupHistoryByDay(rows), [rows]);
  // Sessions of the expanded lift, newest first (rows from the same lift on other days).
  const expandedRow = rows.find((row) => row.key === expandedKey);
  const expandedSessions = useMemo(
    () =>
      expandedRow
        ? rows
            .filter((row) => row.exerciseId === expandedRow.exerciseId)
            .sort((a, b) => b.day.localeCompare(a.day))
        : [],
    [rows, expandedRow]
  );

  return (
    <SectionCard title="Workout history" subtitle="Saved sets by day. Tap a lift to see all its sessions.">
      {loading && rows.length === 0 ? (
        <View style={styles.searchState}>
          <ActivityIndicator color={palette.orange} />
          <Text style={styles.copy}>Loading workout history...</Text>
        </View>
      ) : null}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {!loading && !error && groups.length === 0 ? (
        <Text style={styles.copy}>No workouts logged yet. Sets you log on the Exercise tab show up here.</Text>
      ) : null}

      <View style={styles.historyList}>
        {groups.map((group) => (
          <View key={group.day} style={styles.historyDay}>
            <Text style={styles.historyDate}>{formatShortDate(group.day)}</Text>
            <View style={styles.historyRows}>
              {group.logs.map((log) => {
                const expanded = log.key === expandedKey;
                return (
                  <View key={log.key}>
                    <Pressable
                      onPress={() => setExpandedKey(expanded ? "" : log.key)}
                      accessibilityRole="button"
                      accessibilityState={{ expanded }}
                      accessibilityLabel={`${log.exerciseName}, ${plural(log.setCount)}`}
                      style={({ pressed }) => [
                        styles.historyRow,
                        expanded ? styles.historyRowSelected : null,
                        pressed ? styles.historyRowPressed : null
                      ]}
                    >
                      <View style={styles.historyRowMain}>
                        <Text style={styles.historyExercise}>{log.exerciseName}</Text>
                        <Text style={styles.historyMeta}>
                          {plural(log.setCount)} - {log.setsText}
                        </Text>
                      </View>
                      <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={18} color={palette.orange} />
                    </Pressable>
                    {expanded ? (
                      <View style={styles.historyExpanded}>
                        <Text style={styles.historySessionTitle}>Sets on {formatShortDate(log.day)}</Text>
                        {setsForLiftDay(state.workoutLogs, log.exerciseName, log.day).map((set, index) => {
                          const text = `${set.weightKg} kg x ${set.reps}${set.rir !== undefined ? `, ${set.rir} left` : ""}`;
                          return (
                            <View key={`${set.ref.logId}-${set.ref.setIndex}`} style={styles.historySetRow}>
                              <Text style={styles.historySessionLine}>
                                {index + 1}. {text}
                              </Text>
                              <ConfirmRemoveButton itemLabel={text} onConfirm={() => removeSet(set.ref)} />
                            </View>
                          );
                        })}
                        <Text style={styles.historyHint}>Remove a set you logged by mistake; your PR and suggestions update.</Text>
                        {expandedSessions.length <= 1 ? null : (
                          <Text style={styles.historySessionTitle}>All sessions</Text>
                        )}
                        {expandedSessions.length <= 1 ? null : (
                          expandedSessions.map((entry) => (
                            <View key={entry.key} style={styles.historySession}>
                              <Text style={styles.historySessionTitle}>{formatShortDate(entry.day)}</Text>
                              <Text style={styles.historySessionLine}>
                                {plural(entry.setCount)} - {entry.setsText}
                              </Text>
                            </View>
                          ))
                        )}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </View>
    </SectionCard>
  );
};
