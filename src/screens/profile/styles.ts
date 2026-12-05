// Styles shared by the Profile screen and its panels.
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { useApp } from "../../store/AppContext";
import { radius, shadows, spacing } from "../../theme";

export const useProfileStyles = () => {
  const { palette } = useApp();
  return useMemo(() => createStyles(palette), [palette]);
};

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
    name: {
      color: palette.text,
      fontSize: 30,
      fontWeight: "900"
    },
    modeRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm
    },
    overviewGrid: {
      gap: spacing.sm
    },
    overviewCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 6,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    overviewLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    overviewValue: {
      color: palette.text,
      fontSize: 15,
      lineHeight: 24,
      fontWeight: "600"
    },
    copy: {
      color: palette.textMuted,
      lineHeight: 24,
      fontSize: 15
    },
    metricRow: {
      flexDirection: "row",
      gap: spacing.sm,
      flexWrap: "wrap"
    },
    noteCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 6,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    noteLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    noteText: {
      color: palette.text,
      fontWeight: "600",
      lineHeight: 24,
      fontSize: 15
    },
    panel: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 6,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    cardTitle: {
      color: palette.text,
      fontWeight: "700",
      fontSize: 15
    },
    groceryWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm
    },
    groceryChip: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: palette.line,
      paddingHorizontal: 14,
      paddingVertical: 10,
      ...shadows.card
    },
    groceryText: {
      color: palette.text
    },
    badgeWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm
    },
    badge: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: palette.line,
      paddingHorizontal: 14,
      paddingVertical: 10,
      ...shadows.card
    },
    badgeText: {
      color: palette.text,
      fontWeight: "700"
    },
    shareCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.lg,
      gap: spacing.sm,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    shareBrand: {
      color: palette.textMuted,
      fontSize: 13,
      textTransform: "uppercase",
      letterSpacing: 2
    },
    shareName: {
      color: palette.text,
      fontSize: 24,
      fontWeight: "800"
    },
    shareStats: {
      color: palette.textMuted,
      lineHeight: 24,
      fontSize: 15
    },
    searchState: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: 6
    },
    historyList: {
      gap: spacing.md
    },
    historyDay: {
      gap: spacing.sm
    },
    historyDate: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    historyRows: {
      gap: spacing.sm
    },
    historyRow: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    historyRowPressed: {
      opacity: 0.9,
      transform: [{ scale: 0.985 }]
    },
    historyRowSelected: {
      borderColor: palette.orange
    },
    historyExpanded: {
      marginTop: -spacing.xs,
      marginHorizontal: spacing.xs,
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
      gap: spacing.sm
    },
    historyRowMain: {
      flex: 1,
      gap: 4
    },
    historyExercise: {
      color: palette.text,
      fontSize: 15,
      fontWeight: "700"
    },
    historyMeta: {
      color: palette.textMuted,
      fontSize: 15,
      lineHeight: 24
    },
    historyChevron: {
      color: palette.orange,
      fontWeight: "700"
    },
    historyDetail: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: spacing.sm,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    historySession: {
      gap: 4,
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: palette.divider
    },
    historySessionTitle: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    historySetRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm
    },
    historyHint: {
      color: palette.textMuted,
      fontSize: 12,
      lineHeight: 18
    },
    historySessionLine: {
      color: palette.text,
      fontSize: 15,
      lineHeight: 24
    },
    actionRow: {
      flexDirection: "row",
      gap: spacing.sm
    },
    actionItem: {
      flex: 1
    },
    modalBackdrop: {
      flex: 1,
      justifyContent: "center",
      backgroundColor: "rgba(4, 10, 18, 0.82)",
      padding: spacing.lg
    },
    modalScroll: {
      flexGrow: 1,
      justifyContent: "center",
      paddingVertical: spacing.lg
    },
    modalCard: {
      backgroundColor: palette.panel,
      borderRadius: radius.lg,
      padding: spacing.lg,
      gap: spacing.md,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    modalTitle: {
      color: palette.text,
      fontSize: 24,
      fontWeight: "800"
    },
    modalGrid: {
      flexDirection: "row",
      gap: spacing.sm
    },
    goalGroup: {
      gap: spacing.sm
    },
    goalLabel: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    backupText: {
      maxHeight: 160
    },
    backupTextContent: {
      color: palette.text,
      fontSize: 12,
      lineHeight: 18,
      fontFamily: "monospace"
    },
    errorText: {
      color: palette.orange,
      lineHeight: 20
    }
  });
