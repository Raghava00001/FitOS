// Styles for the Readiness screen.
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { useApp } from "../../store/AppContext";
import { radius, shadows, spacing } from "../../theme";

export const useReadinessStyles = () => {
  const { palette } = useApp();
  return useMemo(() => createStyles(palette), [palette]);
};

const createStyles = (palette: ReturnType<typeof useApp>["palette"]) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: palette.background,
    },
    content: {
      paddingHorizontal: spacing.lg,
      paddingBottom: 120,
      gap: spacing.lg,
    },
    heroIntro: {
      gap: 8,
    },
    eyebrow: {
      color: palette.textMuted,
      fontSize: 12,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 2,
    },
    headline: {
      color: palette.text,
      fontSize: 38,
      fontWeight: "800",
    },
    heroCopy: {
      color: palette.textMuted,
      fontSize: 15,
      lineHeight: 24,
    },
    copy: {
      color: palette.textMuted,
      fontSize: 15,
      lineHeight: 24,
    },
    heroCard: {
      backgroundColor: palette.panel,
      borderRadius: radius.lg,
      padding: spacing.lg,
      gap: spacing.lg,
      ...shadows.card,
    },
    heroHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: spacing.md,
    },
    heroTitleWrap: {
      flex: 1,
      gap: 6,
    },
    heroLabel: {
      color: palette.textMuted,
      fontSize: 12,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 2,
    },
    heroTitle: {
      color: palette.text,
      fontSize: 28,
      fontWeight: "800",
    },
    heroSummary: {
      color: palette.textMuted,
      fontSize: 15,
      lineHeight: 24,
    },
    zoneBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: radius.pill,
      borderWidth: 1,
    },
    zoneBadgeText: {
      fontSize: 13,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 1.5,
    },
    heroMainRow: {
      gap: spacing.lg,
      alignItems: "center",
    },
    heroCoachCard: {
      width: "100%",
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.lg,
      gap: spacing.md,
      ...shadows.card,
    },
    heroCoachLabel: {
      color: palette.textMuted,
      fontSize: 12,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 2,
    },
    heroCoachTitle: {
      color: palette.text,
      fontSize: 24,
      fontWeight: "800",
      textTransform: "capitalize",
    },
    heroCoachCopy: {
      color: palette.textMuted,
      fontSize: 15,
      lineHeight: 24,
    },
    heroCoachMeta: {
      flexDirection: "row",
      gap: spacing.sm,
    },
    heroMiniCard: {
      flex: 1,
      backgroundColor: palette.panel,
      borderRadius: radius.md,
      padding: spacing.md,
      gap: 4,
    },
    heroMiniLabel: {
      color: palette.textMuted,
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 1.4,
      textTransform: "uppercase",
    },
    heroMiniValue: {
      color: palette.orange,
      fontSize: 24,
      fontWeight: "800",
    },
    signalRow: {
      flexDirection: "row",
      gap: spacing.sm,
      flexWrap: "wrap",
    },
    signalCard: {
      flex: 1,
      minWidth: 96,
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 4,
      ...shadows.card,
    },
    signalLabel: {
      color: palette.textMuted,
      fontSize: 11,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 1.5,
    },
    signalValue: {
      color: palette.text,
      fontSize: 28,
      lineHeight: 32,
      fontWeight: "800",
    },
    signalNote: {
      color: palette.textMuted,
      fontSize: 13,
      lineHeight: 18,
    },
    planList: {
      gap: spacing.sm,
    },
    planRow: {
      flexDirection: "row",
      gap: spacing.sm,
      alignItems: "flex-start",
    },
    planDot: {
      width: 10,
      height: 10,
      borderRadius: 999,
      marginTop: 7,
    },
    planText: {
      flex: 1,
      color: palette.text,
      fontSize: 15,
      lineHeight: 24,
      fontWeight: "600",
    },
    cautionCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 6,
      ...shadows.card,
    },
    cautionLabel: {
      color: palette.textMuted,
      fontSize: 12,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 2,
    },
    cautionText: {
      color: palette.textMuted,
      fontSize: 15,
      lineHeight: 24,
    },
    contextGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
    },
    contextCard: {
      flexBasis: "48%",
      flexGrow: 1,
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 4,
      ...shadows.card,
    },
    contextLabel: {
      color: palette.textMuted,
      fontSize: 11,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 1.4,
    },
    contextValue: {
      color: palette.text,
      fontSize: 26,
      lineHeight: 30,
      fontWeight: "800",
    },
    checkInGroup: {
      gap: spacing.sm,
    },
    checkInLabel: {
      color: palette.textMuted,
      fontSize: 12,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 1.6,
    },
    checkInChips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
    },
    checkInSummary: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.lg,
      padding: spacing.md,
    },
    checkInSummaryText: {
      color: palette.text,
      fontSize: 15,
      lineHeight: 24,
    },
    checkInActions: {
      flexDirection: "row",
      gap: spacing.sm,
    },
    checkInAction: {
      flex: 1,
    },
    errorText: {
      color: palette.orange,
      fontSize: 14,
      lineHeight: 20,
    },
    contextNote: {
      color: palette.textMuted,
      fontSize: 13,
      lineHeight: 18,
    },
  });
