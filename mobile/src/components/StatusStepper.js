import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { STATUS_FLOW } from '../features/rides/rideRules.js';
import { colors, spacing } from '../theme.js';

export function StatusStepper({ status }) {
  const progress = useSharedValue(0);
  const index = STATUS_FLOW.indexOf(status);
  const activeIndex = status === 'CANCELLED' ? -1 : Math.max(index, 0);

  useEffect(() => {
    const value = status === 'CANCELLED' ? 0 : (activeIndex + 1) / STATUS_FLOW.length;
    progress.value = withTiming(value, { duration: 420 });
  }, [activeIndex, progress, status]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  if (status === 'CANCELLED') {
    return (
      <View style={styles.wrap}>
        <Text style={styles.cancelled}>Ride cancelled</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, barStyle]} />
      </View>
      <View style={styles.row}>
        {STATUS_FLOW.map((step, i) => {
          const done = i <= activeIndex;
          return (
            <View key={step} style={styles.step}>
              <View style={[styles.dot, done && styles.dotActive]} />
              <Text style={[styles.stepLabel, done && styles.stepLabelActive]}>
                {step.replace('_', '\n')}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: spacing.md },
  track: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  fill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 999,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  step: { alignItems: 'center', width: 58 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
    marginBottom: 6,
  },
  dotActive: { backgroundColor: colors.accent },
  stepLabel: {
    fontSize: 9,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 12,
  },
  stepLabelActive: { color: colors.ink, fontWeight: '600' },
  cancelled: {
    color: colors.danger,
    fontWeight: '700',
    textAlign: 'center',
  },
});
