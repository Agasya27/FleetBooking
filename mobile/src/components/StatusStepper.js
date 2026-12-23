import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { STATUS_FLOW } from '../features/rides/rideRules.js';
import { colors, fonts, spacing } from '../theme.js';

export function StatusStepper({ status }) {
  const progress = useRef(new Animated.Value(0)).current;
  const index = STATUS_FLOW.indexOf(status);
  const activeIndex = status === 'CANCELLED' ? -1 : Math.max(index, 0);

  useEffect(() => {
    const value = status === 'CANCELLED' ? 0 : (activeIndex + 1) / STATUS_FLOW.length;
    Animated.timing(progress, {
      toValue: value,
      duration: 420,
      useNativeDriver: false,
    }).start();
  }, [activeIndex, progress, status]);

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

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
        <Animated.View style={[styles.fill, { width }]} />
      </View>
      <View style={styles.row}>
        {STATUS_FLOW.map((step, i) => {
          const done = i <= activeIndex;
          return (
            <View key={step} style={styles.step}>
              <View style={[styles.dot, done && styles.dotActive]} />
              <Text style={[styles.stepLabel, done && styles.stepLabelActive]}>
                {step.replace(/_/g, '\n')}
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
    height: 7,
    backgroundColor: colors.border,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: spacing.sm + 2,
  },
  fill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 999,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  step: { alignItems: 'center', width: 60 },
  dot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.borderStrong,
    marginBottom: 6,
  },
  dotActive: { backgroundColor: colors.accent },
  stepLabel: {
    fontSize: 9,
    color: colors.mutedSoft,
    textAlign: 'center',
    lineHeight: 12,
    fontFamily: fonts.bodyMedium,
  },
  stepLabelActive: { color: colors.ink, fontFamily: fonts.bodySemi },
  cancelled: {
    color: colors.danger,
    fontFamily: fonts.bodyBold,
    textAlign: 'center',
    fontSize: 15,
  },
});
