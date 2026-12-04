// Shared styles for the Exercise tab and its panels.
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { useApp } from "../../store/AppContext";
import { radius, shadows, spacing } from "../../theme";

const createStyles = (palette: ReturnType<typeof useApp>["palette"]) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: palette.background
    },
    content: {
      paddingHorizontal: spacing.lg,
      paddingBottom: 120,
      gap: spacing.lg
    },
    metricRow: {
      flexDirection: "row",
      gap: spacing.sm,
      flexWrap: "wrap"
    },
    dashboardGrid: {
      flexDirection: "row",
      gap: spacing.sm
    },
    dashboardCard: {
      flex: 1,
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 8,
      ...shadows.card
    },
    dashboardLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    dashboardValue: {
      color: palette.text,
      fontSize: 15,
      lineHeight: 24,
      fontWeight: "600"
    },
    modeRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm
    },
    pageHeader: {
      paddingTop: spacing.sm,
      paddingBottom: spacing.sm,
      gap: 8
    },
    pageEyebrow: {
      color: palette.textMuted,
      fontSize: 12,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 2.2
    },
    pageTitle: {
      color: palette.text,
      fontSize: 34,
      fontWeight: "800"
    },
    pageMetaRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm
    },
    pageMetaPill: {
      minWidth: 118,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      paddingVertical: 10,
      backgroundColor: palette.panelAlt,
      borderWidth: 1,
      borderColor: palette.line,
      gap: 2,
      ...shadows.card
    },
    pageMetaPillButton: {
      minWidth: 164,
    },
    pageMetaPillPressed: {
      opacity: 0.9,
      transform: [{ scale: 0.985 }]
    },
    pageMetaLabel: {
      color: palette.textMuted,
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 2,
      textTransform: "uppercase"
    },
    pageMetaActionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4
    },
    pageMetaAction: {
      color: palette.orange,
      fontSize: 12,
      fontWeight: "700"
    },
    pageMetaValue: {
      color: palette.text,
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "700"
    },
    pageMetaValueAccent: {
      color: palette.orange
    },
    pageNote: {
      color: palette.textMuted,
      fontSize: 15,
      lineHeight: 24
    },
    streakCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.lg,
      gap: spacing.md,
      ...shadows.card
    },
    streakRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: spacing.sm
    },
    streakGlyphWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm
    },
    streakIconWrap: {
      width: 48,
      height: 48,
      borderRadius: radius.pill,
      backgroundColor: palette.panel,
      alignItems: "center",
      justifyContent: "center"
    },
    streakIconWrapBroken: {
      backgroundColor: palette.panelMuted
    },
    streakLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    streakValue: {
      color: palette.orange,
      fontSize: 48,
      lineHeight: 52,
      fontWeight: "800"
    },
    streakHeadline: {
      color: palette.text,
      fontSize: 15,
      lineHeight: 24,
      fontWeight: "600"
    },
    streakPill: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.pill,
      backgroundColor: palette.panel,
      borderWidth: 1,
      borderColor: palette.line
    },
    streakPillLabel: {
      color: palette.text,
      fontWeight: "700",
      fontSize: 12
    },
    streakPillBroken: {
      backgroundColor: palette.panelMuted
    },
    statusCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 6,
      ...shadows.card
    },
    statusLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    statusText: {
      color: palette.text,
      lineHeight: 24,
      fontWeight: "600",
      fontSize: 15
    },
    chartCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 8,
      ...shadows.card
    },
    chartTitle: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    chartSubtitle: {
      color: palette.text,
      fontSize: 15,
      lineHeight: 24
    },
    chartCanvas: {
      borderRadius: radius.md,
      marginLeft: -12
    },
    memoryLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    copy: {
      color: palette.textMuted,
      lineHeight: 24,
      fontSize: 15
    },
    warningCopy: {
      color: palette.orange
    },
    coachPanel: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 8,
      ...shadows.card
    },
    quickGrid: {
      flexDirection: "row",
      gap: spacing.sm
    },
    recentWrap: {
      gap: spacing.sm
    },
    adviceCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 6,
      ...shadows.card
    },
    recentRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: spacing.sm,
      paddingVertical: 10,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      backgroundColor: palette.panelAlt
    },
    recentValue: {
      color: palette.text,
      fontWeight: "700"
    },
    recentMeta: {
      color: palette.textMuted
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm
    },
    exerciseHeader: {
      gap: spacing.md
    },
    exerciseMeta: {
      gap: 6
    },
    exerciseTitle: {
      color: palette.text,
      fontWeight: "800",
      fontSize: 26
    },
    exerciseText: {
      color: palette.textMuted,
      lineHeight: 20
    },
    recommendCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 6,
      ...shadows.card
    },
    recommendLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    recommendValue: {
      color: palette.orange,
      fontSize: 48,
      lineHeight: 52,
      fontWeight: "800"
    },
    instructions: {
      gap: 8
    },
    instructionText: {
      color: palette.text,
      lineHeight: 20
    },
    setTable: {
      gap: spacing.sm
    },
    timerPanel: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.lg,
      gap: spacing.md,
      ...shadows.card
    },
    timerHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: spacing.md
    },
    timerMeta: {
      flex: 1,
      gap: 6
    },
    timerLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    timerValue: {
      color: palette.orange,
      fontSize: 48,
      lineHeight: 52,
      fontWeight: "800"
    },
    timerValueReady: {
      color: palette.text
    },
    actionRow: {
      flexDirection: "row",
      gap: spacing.sm
    },
    actionItem: {
      flex: 1
    },
    setRow: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: spacing.sm,
      ...shadows.card
    },
    setLabel: {
      color: palette.textMuted,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2,
      fontSize: 13
    },
    setInputs: {
      flexDirection: "row",
      gap: spacing.sm
    },
    setField: {
      flex: 1
    },
    setFieldLabel: {
      color: palette.textMuted,
      marginBottom: 6,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    grid: {
      flexDirection: "row",
      gap: spacing.sm
    },
    jumpCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 8,
      ...shadows.card
    },
    jumpHeadline: {
      color: palette.text,
      fontWeight: "700",
      lineHeight: 22
    },
    activePlanCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 6,
      ...shadows.card
    },
    planCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: spacing.sm,
      ...shadows.card
    },
    planActive: {
      backgroundColor: palette.panel,
      opacity: 0.95
    },
    planTitle: {
      color: palette.text,
      fontWeight: "700",
      fontSize: 18
    },
    generatorCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 6,
      ...shadows.card
    },
    timelineRow: {
      flexDirection: "row",
      gap: spacing.sm,
      alignItems: "stretch"
    },
    timelineDate: {
      width: 72,
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      alignItems: "center",
      justifyContent: "center",
      padding: spacing.sm,
      ...shadows.card
    },
    timelineDateText: {
      color: palette.text,
      fontWeight: "700"
    },
    timelineBody: {
      flex: 1,
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: spacing.sm,
      ...shadows.card
    }
  });

export type ExerciseStyles = ReturnType<typeof createStyles>;

/** Memoized per palette so every panel shares the same look without prop drilling. */
export const useExerciseStyles = () => {
  const { palette } = useApp();
  return useMemo(() => createStyles(palette), [palette]);
};
