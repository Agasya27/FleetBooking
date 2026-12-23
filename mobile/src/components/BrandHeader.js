import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, radii, spacing } from '../theme.js';

export function LinearishBrand() {
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(rise, {
      toValue: 1,
      duration: 560,
      useNativeDriver: true,
    }).start();
  }, [rise]);

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          opacity: rise,
          transform: [
            {
              translateY: rise.interpolate({
                inputRange: [0, 1],
                outputRange: [12, 0],
              }),
            },
          ],
        },
      ]}
    >
      <LinearGradient
        colors={['#0B1F1C', '#0D4F47', '#0D7A6F']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.orbLarge} />
        <View style={styles.orbSmall} />
        <Text style={styles.kicker}>Fleet operations</Text>
        <Text style={styles.brand}>FleetBook</Text>
        <Text style={styles.tag}>Book. Assign. Track — in one calm flow.</Text>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.xl,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  gradient: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg + 4,
    minHeight: 188,
    justifyContent: 'flex-end',
  },
  orbLarge: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(216,243,238,0.16)',
    right: -50,
    top: -60,
  },
  orbSmall: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.08)',
    left: -20,
    bottom: 20,
  },
  kicker: {
    fontFamily: fonts.bodySemi,
    color: 'rgba(216,243,238,0.85)',
    fontSize: 12,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  brand: {
    fontFamily: fonts.display,
    fontSize: 40,
    color: colors.white,
    letterSpacing: -1.4,
  },
  tag: {
    marginTop: 8,
    color: 'rgba(232,242,239,0.88)',
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fonts.body,
    maxWidth: 260,
  },
});
