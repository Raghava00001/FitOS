import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../store/AppContext";
import { getBrokenHabits, normalizeHabitForToday } from "../engine/habits";
import { SectionCard, GhostButton, OptionChip, PrimaryButton, ScreenHero } from "../components/ui";
import { HabitHeatmap } from "../components/HabitHeatmap";
import { ConfirmRemoveButton } from "../components/ConfirmRemoveButton";
import { radius, spacing } from "../theme";
import type { Habit, HabitCategory } from "../types";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { ProgressStackParamList } from "../navigation/types";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const categoryIcons: Record<HabitCategory, IconName> = {
  Gym: "barbell-outline",
  Water: "water-outline",
  Tablets: "medkit-outline",
  Sleep: "moon-outline",
  Meals: "restaurant-outline",
  "Assignments/Studies": "school-outline",
  Recovery: "heart-outline",
  Custom: "ellipse-outline",
};

const HABIT_CATEGORIES: HabitCategory[] = [
  "Gym",
  "Water",
  "Tablets",
  "Sleep",
  "Meals",
  "Assignments/Studies",
  "Recovery",
  "Custom",
];

const DEFAULT_SLOTS: Partial<Record<HabitCategory, string>> = {
  Water: "08:00, 11:00, 14:00, 17:00, 20:00",
  Tablets: "09:00, 21:00",
  Sleep: "22:30",
  Meals: "08:30, 13:30, 20:00",
};

/** Parses "7:00, 22:00" into sorted, de-duplicated HH:MM slots. Returns null if any entry is invalid. */
const parseSlots = (raw: string): string[] | null => {
  const parts = raw.split(",").map((item) => item.trim()).filter(Boolean);
  const slots: string[] = [];
  for (const part of parts) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(part);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    slots.push(`${`${hours}`.padStart(2, "0")}:${match[2]}`);
  }
  return [...new Set(slots)].sort();
};

type Props = NativeStackScreenProps<ProgressStackParamList, "Habits">;

export const HabitScreen = ({ navigation }: Props) => {
  const { state, palette, completeHabitSlot, undoHabitSlot, addHabit, removeHabit, drawChallenge } = useApp();
  const styles = useMemo(() => createStyles(palette), [palette]);

  const habits = state.habits.map((habit) => normalizeHabitForToday(habit));

  const totalSlots = habits.reduce((sum, h) => sum + h.timeSlots.length, 0);
  const doneSlots = habits.reduce((sum, h) => sum + h.completedSlotsToday.length, 0);
  const completionPct = totalSlots > 0 ? Math.round((doneSlots / totalSlots) * 100) : 0;

  const longestStreak = habits.reduce((best, h) => Math.max(best, h.streak), 0);

  const brokenHabits = getBrokenHabits(habits);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {/* Coach-style daily habit overview. */}
      <GhostButton label="Back to progress" onPress={() => navigation.goBack()} />

      <ScreenHero
        eyebrow="Daily habits"
        title="Build the rhythm."
        subtitle={
          totalSlots === 0
            ? "Add your first habit below to start a streak."
            : completionPct === 100
              ? "Every slot is done today. Protect the streak."
              : `${doneSlots} / ${totalSlots} slots completed today.`
        }
        metric={`${completionPct}%`}
        metricLabel="today"
        accent={completionPct === 100 ? palette.lime : palette.orange}
        icon="flame-outline"
      />

      <View style={styles.statsRow}>
        <View style={styles.statPill}>
          <Text style={styles.statValue}>{longestStreak}</Text>
          <Text style={styles.statLabel}>Top streak</Text>
        </View>
        <View style={styles.statPill}>
          <Text style={styles.statValue}>{habits.length}</Text>
          <Text style={styles.statLabel}>Habits</Text>
        </View>
        <View style={styles.statPill}>
          <Text style={[styles.statValue, completionPct === 100 ? styles.statComplete : null]}>
            {doneSlots}/{totalSlots}
          </Text>
          <Text style={styles.statLabel}>Slots</Text>
        </View>
      </View>

      {/* Streak warning */}
      {brokenHabits.length > 0 && !state.activeChallenge ? (
        <SectionCard
          title="Broken streak"
          subtitle={`${brokenHabits.length} habit${brokenHabits.length > 1 ? "s" : ""} missed a day. Draw a recovery challenge to restore them.`}
          accent={palette.red}
        >
          <PrimaryButton
            label="Draw recovery challenge"
            onPress={() => {
              drawChallenge();
              navigation.push("RecoveryChallenge", {});
            }}
            tone={palette.red}
          />
        </SectionCard>
      ) : null}

      {/* Active challenge */}
      {state.activeChallenge ? (
        <SectionCard
          title="Recovery challenge"
          subtitle={state.activeChallenge.description}
          accent={palette.gold}
        >
          <Text style={styles.challengeTitle}>{state.activeChallenge.title}</Text>
          <Text style={styles.copy}>
            Complete this challenge to restore all broken streaks and earn the{" "}
            {state.activeChallenge.rewardBadge} badge.
          </Text>
          <PrimaryButton
            label="Start challenge"
            onPress={() => navigation.push("RecoveryChallenge", {})}
            tone={palette.gold}
          />
        </SectionCard>
      ) : null}

      {/* Habit cards */}
      {habits.map((habit) => {
        const allDone = habit.completedSlotsToday.length === habit.timeSlots.length;
        const iconName = categoryIcons[habit.category] ?? "ellipse-outline";

        return (
          <SectionCard
            key={habit.id}
            title={habit.name}
            subtitle={
              allDone
                ? `All ${habit.timeSlots.length} slots done today. Streak: ${habit.streak}.`
                : `${habit.completedSlotsToday.length} / ${habit.timeSlots.length} slots done.`
            }
            accent={allDone ? palette.lime : palette.orange}
          >
            <View style={styles.habitHeader}>
              <View style={[styles.habitIcon, allDone ? styles.habitIconDone : null]}>
                <Ionicons
                  name={iconName}
                  size={20}
                  color={allDone ? palette.lime : palette.orange}
                />
              </View>
              <View style={styles.habitMeta}>
                <View style={styles.streakLine}>
                  <Ionicons name="flame" size={16} color={habit.streak > 0 ? palette.orange : palette.textMuted} />
                  <Text style={styles.habitStreak}>
                    {habit.streak > 0 ? `${habit.streak} day streak` : "No streak yet"}
                  </Text>
                </View>
              </View>
              <ConfirmRemoveButton itemLabel={`the ${habit.name} habit`} onConfirm={() => removeHabit(habit.id)} />
            </View>

            <View style={styles.slotGrid}>
              {habit.timeSlots.map((slot) => {
                const done = habit.completedSlotsToday.includes(slot);
                return (
                  <Pressable
                    key={`${habit.id}-${slot}`}
                    onPress={() => (done ? undoHabitSlot(habit.id, slot) : completeHabitSlot(habit.id, slot))}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done }}
                    accessibilityLabel={`${habit.name} at ${slot}`}
                    accessibilityHint={done ? "Tap to undo" : "Tap to mark done"}
                    style={({ pressed }) => [
                      styles.slotChip,
                      done ? styles.slotDone : null,
                      pressed ? styles.slotPressed : null,
                    ]}
                  >
                    <Ionicons
                      name={done ? "checkmark-circle" : "ellipse-outline"}
                      size={16}
                      color={done ? palette.lime : palette.textMuted}
                    />
                    <Text style={[styles.slotText, done ? styles.slotTextDone : null]}>
                      {slot}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {habit.completedSlotsToday.length > 0 ? (
              <Text style={styles.undoHint}>Tap a ticked slot to undo it.</Text>
            ) : null}

            {habit.historyDates && habit.historyDates.length > 0 ? (
              <HabitHeatmap habitName={habit.name} streak={habit.streak} historyDates={habit.historyDates} />
            ) : null}
          </SectionCard>
        );
      })}

      {/* Add a repeating habit without leaving the dashboard. */}
      <SectionCard
        title="New habit"
        subtitle="Add a simple repeating habit to your daily list."
        accent={palette.teal}
      >
        <QuickAddHabit onAdd={addHabit} palette={palette} existingNames={habits.map((habit) => habit.name.trim().toLowerCase())} />
      </SectionCard>
    </ScrollView>
  );
};

// Compact creator used at the bottom of the habit dashboard.
const QuickAddHabit = ({
  onAdd,
  palette,
  existingNames,
}: {
  onAdd: (h: Pick<Habit, "name" | "category" | "timeSlots">) => void;
  palette: ReturnType<typeof useApp>["palette"];
  existingNames: string[];
}) => {
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState<HabitCategory>("Custom");
  const [slotText, setSlotText] = React.useState("09:00");
  const [feedback, setFeedback] = React.useState<{ tone: "error" | "ok"; text: string } | null>(null);

  const styles = useMemo(() => createStyles(palette), [palette]);

  const selectCategory = (next: HabitCategory) => {
    setCategory(next);
    if (DEFAULT_SLOTS[next]) setSlotText(DEFAULT_SLOTS[next]!);
  };

  const handleAdd = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setFeedback({ tone: "error", text: "Give the habit a name first." });
      return;
    }
    if (trimmed.length > 40) {
      setFeedback({ tone: "error", text: "Keep the name under 40 characters." });
      return;
    }
    if (existingNames.includes(trimmed.toLowerCase())) {
      setFeedback({ tone: "error", text: `You already track ${trimmed}.` });
      return;
    }
    const timeSlots = parseSlots(slotText);
    if (!timeSlots || timeSlots.length === 0) {
      setFeedback({ tone: "error", text: "Use 24h times separated by commas, like 07:00, 22:00." });
      return;
    }
    onAdd({ name: trimmed, category, timeSlots });
    setName("");
    setFeedback({
      tone: "ok",
      text: `Added ${trimmed} with ${timeSlots.length} slot${timeSlots.length === 1 ? "" : "s"}.`,
    });
  };

  return (
    <View style={styles.addWrap}>
      <View style={styles.addInput}>
        <Text style={styles.addLabel}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Stretching"
          placeholderTextColor={palette.textMuted}
          style={styles.inputBox}
        />
      </View>
      <View style={styles.addInput}>
        <Text style={styles.addLabel}>Times (24h)</Text>
        <TextInput
          value={slotText}
          onChangeText={setSlotText}
          placeholder="07:00, 22:00"
          placeholderTextColor={palette.textMuted}
          style={styles.inputBox}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      <View style={{ gap: 8 }}>
        <Text style={styles.addLabel}>Category</Text>
        <View style={styles.chipRow}>
          {HABIT_CATEGORIES.map((cat) => (
            <OptionChip
              key={cat}
              label={cat}
              selected={category === cat}
              onPress={() => selectCategory(cat)}
            />
          ))}
        </View>
      </View>
      {feedback ? (
        <Text style={[styles.copy, { color: feedback.tone === "error" ? palette.red : palette.lime }]}>
          {feedback.text}
        </Text>
      ) : null}
      <PrimaryButton label="Add habit" onPress={handleAdd} />
    </View>
  );
};

const createStyles = (palette: ReturnType<typeof useApp>["palette"]) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: palette.background },
    // Matches ProgressScreen; bottom padding clears the floating tab bar.
    content: { paddingHorizontal: spacing.lg, gap: spacing.lg, paddingBottom: 120 },

    statsRow: {
      flexDirection: "row",
      gap: spacing.sm,
      marginTop: spacing.xs,
    },
    statPill: {
      flex: 1,
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      alignItems: "center",
      gap: 4,
      borderWidth: 1,
      borderColor: palette.line,
    },
    statValue: {
      color: palette.text,
      fontSize: 22,
      fontWeight: "800",
    },
    statComplete: {
      color: palette.lime,
    },
    statLabel: {
      color: palette.textMuted,
      fontSize: 11,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 1.5,
    },

    challengeTitle: {
      color: palette.text,
      fontSize: 18,
      fontWeight: "800",
    },
    copy: {
      color: palette.textMuted,
      fontSize: 14,
      lineHeight: 22,
    },

    habitHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    habitIcon: {
      width: 40,
      height: 40,
      borderRadius: radius.lg,
      backgroundColor: palette.surfaceGlow,
      alignItems: "center",
      justifyContent: "center",
    },
    habitIconDone: {
      backgroundColor: palette.successSoft,
    },
    habitMeta: { flex: 1 },
    undoHint: {
      color: palette.textMuted,
      fontSize: 12,
    },
    streakLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    habitStreak: {
      color: palette.text,
      fontSize: 14,
      fontWeight: "700",
    },

    slotGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.xs,
    },
    slotChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: palette.line,
      backgroundColor: palette.panelAlt,
    },
    slotDone: {
      borderColor: `${palette.lime}44`,
      backgroundColor: palette.successSoft,
    },
    slotPressed: {
      opacity: 0.85,
      transform: [{ scale: 0.97 }],
    },
    slotText: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "600",
    },
    slotTextDone: {
      color: palette.lime,
    },

    addWrap: { gap: spacing.md },
    addInput: { gap: 8 },
    addLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      letterSpacing: 2,
      textTransform: "uppercase",
    },
    inputBox: {
      backgroundColor: palette.inputSurface,
      color: palette.text,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: palette.line,
      paddingHorizontal: 14,
      paddingVertical: 14,
      fontSize: 15,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.xs,
    },
  });
