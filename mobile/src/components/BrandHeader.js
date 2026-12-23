import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, radii, spacing } from '../theme.js';

export function LinearishBrand() {
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(rise, { toValue: 1, duration: 560, useNativeDriver: true }).start();
  }, [rise]);

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          opacity: rise,
          transform: [
            { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
          ],
        },
      ]}
    >
      <LinearGradient
        colors={['#0C0D12', '#171922', '#23252F']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.ringLarge} />
        <View style={styles.ringSmall} />
        <View style={styles.logo}>
          <Ionicons name="navigate" size={22} color={colors.ink} />
        </View>
        <View>
          <Text style={styles.kicker}>Fleet operations</Text>
          <Text style={styles.brand}>
            Fleet<Text style={{ color: colors.lime }}>Book</Text>
          </Text>
          <Text style={styles.tag}>Book. Assign. Track — one calm flow.</Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg, borderRadius: radii.xl, overflow: 'hidden' },
  gradient: {
    padding: spacing.lg,
    minHeight: 210,
    justifyContent: 'space-between',
  },
  ringLarge: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 1,
    borderColor: 'rgba(200,245,96,0.22)',
    right: -70,
    top: -80,
  },
  ringSmall: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1,
    borderColor: 'rgba(200,245,96,0.14)',
    right: -20,
    top: -30,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    fontFamily: fonts.bodySemi,
    color: colors.onDarkMuted,
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  brand: { fontFamily: fonts.display, fontSize: 40, color: colors.white, letterSpacing: -1.6 },
  tag: {
    marginTop: 6,
    color: colors.onDarkMuted,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fonts.body,
  },
});
