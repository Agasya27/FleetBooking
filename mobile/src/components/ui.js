import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radii, shadows, spacing } from '../theme.js';

export function Screen({ children, style, padded = true }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.screen,
        { paddingTop: Math.max(insets.top, spacing.md) },
        padded && styles.screenPadded,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Title({ children, style }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}

export function Subtitle({ children, style }) {
  return <Text style={[styles.subtitle, style]}>{children}</Text>;
}

export function Label({ children }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Field({ label, error, ...props }) {
  return (
    <View style={styles.field}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        placeholderTextColor={colors.mutedSoft}
        style={[styles.input, error && styles.inputError]}
        {...props}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

export function Button({ title, onPress, loading, disabled, variant = 'primary' }) {
  const isSecondary = variant === 'secondary';
  const isDanger = variant === 'danger';
  const isGhost = variant === 'ghost';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        isSecondary && styles.buttonSecondary,
        isDanger && styles.buttonDanger,
        isGhost && styles.buttonGhost,
        (disabled || loading) && styles.buttonDisabled,
        pressed && !disabled && !loading && styles.buttonPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={isSecondary || isGhost ? colors.accent : colors.white}
        />
      ) : (
        <Text
          style={[
            styles.buttonText,
            isSecondary && styles.buttonTextSecondary,
            isGhost && styles.buttonTextGhost,
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Card({ children, onPress, style }) {
  const content = <View style={[styles.card, style]}>{children}</View>;
  if (!onPress) return content;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.cardPressed]}
    >
      {content}
    </Pressable>
  );
}

export function EmptyState({ title, message }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyMark} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
    </View>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <View style={styles.errorBanner}>
      <Text style={styles.errorBannerText}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text style={styles.retry}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function StatusChip({ status }) {
  const map = {
    COMPLETED: { bg: colors.successSoft, fg: colors.success },
    CANCELLED: { bg: colors.dangerSoft, fg: colors.danger },
    REQUESTED: { bg: colors.accentWash, fg: colors.accentDeep },
    ACCEPTED: { bg: colors.accentSoft, fg: colors.accentDeep },
    DRIVER_ARRIVING: { bg: '#FFF4E5', fg: colors.warning },
    STARTED: { bg: '#E8F0FF', fg: '#2F5AA8' },
  };
  const tone = map[status] || map.REQUESTED;
  return (
    <View style={[styles.chip, { backgroundColor: tone.bg }]}>
      <Text style={[styles.chipText, { color: tone.fg }]}>
        {String(status || '').replace(/_/g, ' ')}
      </Text>
    </View>
  );
}

export function Skeleton({ height = 88 }) {
  const opacity = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return <Animated.View style={[styles.skeleton, { height, opacity }]} />;
}

export function ScreenHeader({ title, subtitle, right }) {
  return (
    <View style={styles.headerRow}>
      <View style={{ flex: 1, paddingRight: spacing.md }}>
        <Text style={styles.brandTiny}>FleetBook</Text>
        <Title>{title}</Title>
        {subtitle ? <Subtitle>{subtitle}</Subtitle> : null}
      </View>
      {right}
    </View>
  );
}

export function LogoutLink({ onPress }) {
  const router = useRouter();

  function handlePress() {
    Alert.alert('Log out?', 'You will need to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          await onPress?.();
          router.replace('/login');
        },
      },
    ]);
  }

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel="Log out"
      style={({ pressed }) => [styles.logoutBtn, pressed && styles.logoutBtnPressed]}
    >
      <Ionicons name="log-out-outline" size={18} color={colors.accentDeep} />
      <Text style={styles.logoutText}>Log out</Text>
    </Pressable>
  );
}

export function RideRow({ item, onPress, meta }) {
  return (
    <Card onPress={onPress}>
      <View style={styles.rideTop}>
        <StatusChip status={item.status} />
        <Text style={styles.rideFare}>₹{item.estimatedFare}</Text>
      </View>
      <Text style={styles.rideRoute}>
        {item.pickup}
        <Text style={styles.rideArrow}>  →  </Text>
        {item.destination}
      </Text>
      {meta ? <Text style={styles.rideMeta}>{meta}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  screenPadded: {
    paddingHorizontal: spacing.lg,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: colors.ink,
    letterSpacing: -0.8,
    lineHeight: 36,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.muted,
    marginTop: 6,
    lineHeight: 22,
  },
  brandTiny: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.accent,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.inkSoft,
    marginBottom: 8,
  },
  field: { marginBottom: spacing.md },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 15,
    fontSize: 16,
    fontFamily: fonts.body,
    color: colors.ink,
  },
  inputError: { borderColor: colors.danger },
  errorText: {
    color: colors.danger,
    marginTop: 6,
    fontSize: 12,
    fontFamily: fonts.bodyMedium,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  buttonSecondary: { backgroundColor: colors.accentSoft },
  buttonDanger: { backgroundColor: colors.danger },
  buttonGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  buttonText: {
    color: colors.white,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    letterSpacing: 0.2,
  },
  buttonTextSecondary: { color: colors.accentDeep },
  buttonTextGhost: { color: colors.ink },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm + 2,
    ...shadows.soft,
  },
  cardPressed: { opacity: 0.94, transform: [{ scale: 0.99 }] },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyMark: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accentSoft,
    marginBottom: spacing.md,
    borderWidth: 8,
    borderColor: colors.accentWash,
  },
  emptyTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 20,
    color: colors.ink,
  },
  emptyMessage: {
    marginTop: spacing.sm,
    textAlign: 'center',
    color: colors.muted,
    lineHeight: 21,
    fontFamily: fonts.body,
    maxWidth: 280,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorBannerText: {
    color: colors.danger,
    flex: 1,
    fontFamily: fonts.bodyMedium,
    lineHeight: 20,
  },
  retry: { color: colors.danger, fontFamily: fonts.bodyBold },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.sm,
  },
  chipText: {
    fontSize: 11,
    fontFamily: fonts.bodyBold,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  skeleton: {
    backgroundColor: colors.canvasDeep,
    borderRadius: radii.lg,
    marginBottom: spacing.sm,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    marginTop: 2,
    minHeight: 42,
  },
  logoutBtnPressed: {
    backgroundColor: colors.accentWash,
    borderColor: colors.accent,
    opacity: 0.92,
  },
  logoutText: {
    color: colors.accentDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  rideTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  rideFare: {
    fontFamily: fonts.bodyBold,
    color: colors.ink,
    fontSize: 15,
  },
  rideRoute: {
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    color: colors.ink,
    lineHeight: 24,
  },
  rideArrow: {
    fontFamily: fonts.body,
    color: colors.mutedSoft,
  },
  rideMeta: {
    marginTop: 8,
    fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
  },
});
