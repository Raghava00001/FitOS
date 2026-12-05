// Shared styles for the Progress tab and its panels.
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
    modeRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm
    },
    metricRow: {
      flexDirection: "row",
      gap: spacing.sm,
      flexWrap: "wrap"
    },
    overviewGrid: {
      gap: spacing.sm
    },
    overviewCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.md,
      padding: spacing.md,
      gap: 6,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    overviewLabel: {
      color: palette.textMuted,
      fontSize: 12,
      textTransform: "uppercase",
      letterSpacing: 2
    },
    overviewValue: {
      color: palette.text,
      fontSize: 20,
      fontWeight: "800"
    },
    copy: {
      color: palette.textMuted,
      lineHeight: 20
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm
    },
    searchState: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: 6
    },
    scannerShell: {
      height: 320,
      overflow: "hidden",
      borderRadius: radius.md,
      backgroundColor: "#000",
      borderWidth: 1,
      borderColor: palette.line
    },
    scannerCamera: {
      ...StyleSheet.absoluteFillObject
    },
    scannerOverlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: "center",
      justifyContent: "center",
      padding: spacing.md
    },
    scannerFrame: {
      width: "78%",
      aspectRatio: 1.55,
      borderWidth: 2,
      borderRadius: radius.md,
      borderColor: palette.orange,
      backgroundColor: "transparent"
    },
    scannerHint: {
      position: "absolute",
      bottom: spacing.md,
      left: spacing.md,
      right: spacing.md,
      color: "#fff",
      textAlign: "center",
      fontWeight: "700",
      backgroundColor: "rgba(0, 0, 0, 0.58)",
      borderRadius: radius.sm,
      padding: spacing.sm
    },
    foodList: {
      gap: spacing.sm
    },
    searchRow: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.md,
      padding: spacing.md,
      gap: spacing.sm,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    searchRowPressed: {
      opacity: 0.88,
      transform: [{ scale: 0.985 }]
    },
    foodMeta: {
      flex: 1,
      gap: 4
    },
    cardTitle: {
      color: palette.text,
      fontWeight: "700",
      fontSize: 17
    },
    rowAction: {
      color: palette.orange,
      fontWeight: "700"
    },
    errorText: {
      color: palette.orange,
      lineHeight: 20
    },
    mealWrap: {
      gap: spacing.sm
    },
    mealCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.md,
      padding: spacing.md,
      gap: 4,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadows.card
    },
    portionCard: {
      backgroundColor: palette.panelAlt,
      borderRadius: radius.md,
      padding: spacing.md,
      gap: spacing.sm,
      borderWidth: 1,
      borderColor: palette.orange
    },
    portionHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: spacing.sm
    },
    logRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: spacing.xs,
      borderBottomWidth: 1,
      borderBottomColor: palette.divider
    },
    actionRow: {
      flexDirection: "row",
      gap: spacing.sm
    },
    actionItem: {
      flex: 1
    }
  });

/** Memoized per palette so every panel shares the same look without prop drilling. */
export const useProgressStyles = () => {
  const { palette } = useApp();
  return useMemo(() => createStyles(palette), [palette]);
};
