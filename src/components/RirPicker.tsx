// Optional "reps left in reserve" picker: tap a value to select it, tap again to clear.
import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useApp } from "../store/AppContext";
import { radius, spacing } from "../theme";

const OPTIONS = [
  { label: "0", value: 0 },
  { label: "1", value: 1 },
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4+", value: 4 }
];

type Props = {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
};

export const RirPicker = ({ value, onChange }: Props) => {
  const { palette } = useApp();
  const styles = useMemo(() => createStyles(palette), [palette]);
  return (
    <View style={styles.block}>
      <Text style={styles.label}>Reps left in the tank (optional)</Text>
      <View style={styles.row}>
        {OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <Pressable
              key={option.label}
              onPress={() => onChange(selected ? undefined : option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${option.label} reps left in reserve`}
              style={({ pressed }) => [styles.chip, selected ? styles.chipSelected : null, pressed ? styles.pressed : null]}
            >
              <Text style={[styles.text, selected ? styles.textSelected : null]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>0 = couldn't do another rep. Helps FitOS decide when to add weight.</Text>
    </View>
  );
};

const createStyles = (palette: ReturnType<typeof useApp>["palette"]) =>
  StyleSheet.create({
    block: { gap: 6 },
    label: {
      color: palette.textMuted,
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 1.5,
      textTransform: "uppercase"
    },
    row: { flexDirection: "row", gap: spacing.xs },
    chip: {
      flex: 1,
      minHeight: 44,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: palette.line,
      backgroundColor: palette.inputSurface,
      alignItems: "center",
      justifyContent: "center"
    },
    chipSelected: { borderColor: palette.orange, backgroundColor: palette.orange },
    pressed: { opacity: 0.85 },
    text: { color: palette.text, fontWeight: "700", fontSize: 15 },
    textSelected: { color: palette.buttonTextOnAccent },
    hint: { color: palette.textMuted, fontSize: 12, lineHeight: 18 }
  });
