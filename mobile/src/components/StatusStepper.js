import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { STATUS_FLOW } from '../features/rides/rideRules.js';
import { colors, fonts, spacing, statusTone } from '../theme.js';

/** Horizontal progress stepper. `dark` renders for use on the dark hero card. */
export function StatusStepper({ status, dark }) {
  const index = STATUS_FLOW.indexOf(status);
  const activeIndex = status === 'CANCELLED' ? -1 : Math.max(index, 0);

  if (status === 'CANCELLED') {
    return (
      <View style={[styles.cancelled, dark && { backgroundColor: colors.onDarkFaint }]}>
        <Ionicons name="close-circle" size={18} color={dark ? colors.white : colors.danger} />
        <Text style={[styles.cancelledText, dark && { color: colors.white }]}>
          This ride was cancelled
        </Text>
      </View>
    );
  }

  const base = dark ? colors.onDarkFaint : colors.border;
  const doneColor = dark ? colors.lime : colors.ink;
  const mutedText = dark ? colors.onDarkMuted : colors.mutedSoft;
  const activeText = dark ? colors.white : colors.ink;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {STATUS_FLOW.map((step, i) => {
          const done = i < activeIndex;
          const current = i === activeIndex;
          const reached = done || current;
          return (
            <View key={step} style={styles.step}>
              <View style={styles.dotRow}>
                <View
                  style={[
                    styles.line,
                    { backgroundColor: i === 0 ? 'transparent' : i <= activeIndex ? doneColor : base },
                  ]}
                />
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: reached ? doneColor : base },
                    current && { borderWidth: 4, borderColor: dark ? 'rgba(200,245,96,0.3)' : 'rgba(12,13,18,0.15)' },
                  ]}
                >
                  {done ? (
                    <Ionicons name="checkmark" size={11} color={dark ? colors.ink : colors.white} />
                  ) : null}
                </View>
                <View
                  style={[
                    styles.line,
                    {
                      backgroundColor:
                        i === STATUS_FLOW.length - 1 ? 'transparent' : i < activeIndex ? doneColor : base,
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.label,
                  { color: reached ? activeText : mutedText },
                  current && { fontFamily: fonts.bodyBold },
                ]}
                numberOfLines={2}
              >
                {statusTone[step].label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: spacing.sm },
  row: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center' },
  dotRow: { flexDirection: 'row', alignItems: 'center', width: '100%', height: 22 },
  line: { flex: 1, height: 3, borderRadius: 2 },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: 8,
    fontSize: 10.5,
    textAlign: 'center',
    fontFamily: fonts.bodyMedium,
    paddingHorizontal: 2,
  },
  cancelled: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    padding: spacing.md,
    borderRadius: 14,
  },
  cancelledText: { color: colors.danger, fontFamily: fonts.bodySemi, fontSize: 14 },
});
