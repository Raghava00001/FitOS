// Small "Remove" button that needs a second tap within a few seconds, so one stray tap deletes nothing.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useApp } from "../store/AppContext";
import { radius } from "../theme";

type Props = {
  onConfirm: () => void;
  /** What is being removed, for screen readers, e.g. "60 kg x 8". */
  itemLabel: string;
};

export const ConfirmRemoveButton = ({ onConfirm, itemLabel }: Props) => {
  const { palette } = useApp();
  const styles = useMemo(() => createStyles(palette), [palette]);
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const press = () => {
    if (timer.current) clearTimeout(timer.current);
    if (armed) {
      setArmed(false);
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), 3000);
  };

  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={armed ? `Confirm removing ${itemLabel}` : `Remove ${itemLabel}`}
      hitSlop={6}
      style={({ pressed }) => [styles.button, armed ? styles.armed : null, pressed ? styles.pressed : null]}
    >
      <Text style={[styles.text, armed ? styles.armedText : null]}>{armed ? "Tap again" : "Remove"}</Text>
    </Pressable>
  );
};

const createStyles = (palette: ReturnType<typeof useApp>["palette"]) =>
  StyleSheet.create({
    button: {
      minHeight: 36,
      paddingHorizontal: 12,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: palette.divider,
      backgroundColor: palette.panelMuted,
      alignItems: "center",
      justifyContent: "center"
    },
    armed: { borderColor: palette.red, backgroundColor: `${palette.red}22` },
    pressed: { opacity: 0.8 },
    text: { color: palette.textMuted, fontSize: 13, fontWeight: "700" },
    armedText: { color: palette.red }
  });
