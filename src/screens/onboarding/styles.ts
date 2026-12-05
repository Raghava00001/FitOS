// Styles shared by the onboarding screen and its steps.
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { useApp } from "../../store/AppContext";
import { radius, shadows, spacing } from "../../theme";

export const useOnboardingStyles = () => {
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
      padding: spacing.lg,
      gap: spacing.lg,
      paddingBottom: 48,
    },
    hero: {
      backgroundColor: palette.panel,
      borderRadius: radius.lg,
      padding: spacing.lg,
      gap: spacing.sm,
      ...shadows.card,
    },
    heroTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    brand: {
      color: palette.orange,
      fontWeight: "800",
      fontSize: 18,
      letterSpacing: 1.2,
      textTransform: "uppercase",
    },
    stepBadge: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.pill,
      backgroundColor: palette.panelAlt,
    },
    stepBadgeText: {
      color: palette.textMuted,
      fontSize: 12,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 1.2,
    },
    headline: {
      color: palette.text,
      fontSize: 28,
      lineHeight: 34,
      fontWeight: "800",
    },
    subhead: {
      color: palette.textMuted,
      lineHeight: 24,
      fontSize: 15,
    },
    dotRow: {
      flexDirection: "row",
      gap: 6,
      marginTop: spacing.xs,
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: radius.pill,
      backgroundColor: palette.divider,
    },
    dotActive: {
      width: 22,
      backgroundColor: palette.orange,
    },
    grid: {
      flexDirection: "row",
      gap: spacing.sm,
    },
    gridSpacer: {
      flex: 1,
    },
    row: {
      flexDirection: "row",
      gap: spacing.sm,
    },
    actionItem: {
      flex: 1,
    },
    label: {
      color: palette.textMuted,
      fontSize: 13,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 2,
      marginBottom: 6,
    },
    hint: {
      color: palette.textMuted,
      fontSize: 14,
      lineHeight: 22,
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
    },
    inlineChips: {
      flexDirection: "row",
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    injuryList: {
      gap: spacing.sm,
    },
    injuryRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      backgroundColor: palette.panelAlt,
      borderRadius: radius.md,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: palette.line,
    },
    injuryMeta: {
      flex: 1,
      gap: 4,
    },
    injuryArea: {
      color: palette.orange,
      fontWeight: "700",
      fontSize: 14,
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    injuryNote: {
      color: palette.text,
      fontSize: 14,
      lineHeight: 20,
    },
    errorText: {
      color: palette.orange,
      fontSize: 14,
      lineHeight: 20,
    },
  });
