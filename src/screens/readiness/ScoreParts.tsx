// The animated score ring and the factor bars used on the Readiness screen.
import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useApp } from "../../store/AppContext";
import { clamp, ReadinessFactor, ringDashOffset, Tone } from "./model";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const useToneColor = () => {
  const { palette } = useApp();
  return (tone: Tone) =>
    ({
      good: palette.lime,
      caution: palette.gold,
      bad: palette.red,
      info: palette.teal,
      load: palette.orange
    })[tone];
};

const SIZE = 220;
const STROKE = 16;
const RING_RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const ScoreDial = ({ value, color }: { value: number; color: string }) => {
  const { palette } = useApp();
  const safeValue = clamp(value, 0, 100);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: safeValue,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false
    }).start();
  }, [progress, safeValue]);

  // Progress runs 0 -> score; the ring fills the same share of its circumference.
  const strokeDashoffset = progress.interpolate({
    inputRange: [0, 100],
    outputRange: [ringDashOffset(0, CIRCUMFERENCE), ringDashOffset(100, CIRCUMFERENCE)]
  });

  return (
    <View
      style={dialStyles.wrap}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Readiness score"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(safeValue) }}
    >
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={RING_RADIUS} stroke={palette.divider} strokeWidth={STROKE} fill="none" />
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={RING_RADIUS} stroke={`${color}26`} strokeWidth={STROKE + 8} fill="none" />
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RING_RADIUS}
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          strokeDashoffset={strokeDashoffset}
          fill="none"
          rotation="-90"
          origin={`${SIZE / 2}, ${SIZE / 2}`}
        />
      </Svg>
      <View style={dialStyles.center}>
        <Text style={[dialStyles.scoreValue, { color }]}>{Math.round(safeValue)}</Text>
        <Text style={[dialStyles.scoreLabel, { color: palette.textMuted }]}>out of 100</Text>
      </View>
    </View>
  );
};

export const FactorBar = ({ factor }: { factor: ReadinessFactor }) => {
  const { palette } = useApp();
  const toneColor = useToneColor();
  const color = toneColor(factor.tone);

  return (
    <View style={[factorStyles.row, { borderBottomColor: palette.divider }]}>
      <View style={factorStyles.topRow}>
        <View style={factorStyles.labelWrap}>
          <Text style={[factorStyles.label, { color: palette.text }]}>{factor.label}</Text>
          <Text style={[factorStyles.hint, { color: palette.textMuted }]}>{factor.hint}</Text>
        </View>
        <Text style={[factorStyles.value, { color }]}>{factor.value}</Text>
      </View>
      <View style={[factorStyles.track, { backgroundColor: palette.panelAlt }]}>
        <View style={[factorStyles.fill, { width: `${factor.value}%`, backgroundColor: color }]} />
      </View>
      <Text style={[factorStyles.note, { color: palette.textMuted }]}>{factor.note}</Text>
    </View>
  );
};

const dialStyles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
  center: { position: "absolute", alignItems: "center", gap: 4 },
  scoreValue: { fontSize: 56, lineHeight: 60, fontWeight: "800" },
  scoreLabel: { fontSize: 12, fontWeight: "700", letterSpacing: 1.6, textTransform: "uppercase" }
});

const factorStyles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 10, borderBottomWidth: 1 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 12 },
  labelWrap: { flexDirection: "row", alignItems: "baseline", gap: 8, flexShrink: 1, flexWrap: "wrap" },
  label: { fontSize: 14, fontWeight: "700" },
  hint: { fontSize: 11, fontWeight: "600" },
  value: { fontSize: 14, fontWeight: "800" },
  track: { height: 8, borderRadius: 999, overflow: "hidden" },
  fill: { height: 8, borderRadius: 999 },
  note: { fontSize: 13, lineHeight: 20 }
});
