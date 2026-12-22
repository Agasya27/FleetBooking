import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../theme.js';

export function LinearishBrand() {
  return (
    <View style={styles.wrap}>
      <View style={styles.orb} />
      <Text style={styles.brand}>FleetBook</Text>
      <Text style={styles.tag}>Mini fleet booking & tracking</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.xl,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.ink,
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.accent,
    opacity: 0.35,
    right: -40,
    top: -50,
  },
  brand: {
    fontSize: 34,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -1,
  },
  tag: {
    marginTop: spacing.xs,
    color: '#CBD5E1',
    fontSize: 14,
  },
});
