import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radii, shadows, spacing, statusTone } from '../theme.js';

/* ───────── Layout ───────── */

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

export function SectionTitle({ children, right }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

export function ScreenHeader({ title, subtitle, right, eyebrow = 'FleetBook' }) {
  return (
    <View style={styles.headerRow}>
      <View style={{ flex: 1, paddingRight: spacing.md }}>
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrowDot} />
          <Text style={styles.eyebrow}>{eyebrow}</Text>
        </View>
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
      hitSlop={6}
      style={({ pressed }) => [styles.logoutBtn, pressed && styles.logoutBtnPressed]}
    >
      <Ionicons name="log-out-outline" size={20} color={colors.ink} />
    </Pressable>
  );
}

/* ───────── Inputs ───────── */

export function Label({ children }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Field({ label, error, icon, style, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      {label ? <Label>{label}</Label> : null}
      <View
        style={[
          styles.inputWrap,
          focused && styles.inputWrapFocused,
          error && styles.inputWrapError,
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={focused ? colors.ink : colors.mutedSoft}
            style={{ marginRight: 10 }}
          />
        ) : null}
        <TextInput
          placeholderTextColor={colors.mutedSoft}
          selectionColor={colors.ink}
          style={[styles.input, style]}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

/** Horizontal selectable pills. options: [{ value, label }] */
export function ChipSelect({ options, value, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipSelectScroll}
      contentContainerStyle={styles.chipSelectRow}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value || 'all'}
            onPress={() => onChange(opt.value)}
            style={[styles.pill, active && styles.pillActive]}
          >
            <Text style={[styles.pillText, active && styles.pillTextActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Button({ title, onPress, loading, disabled, variant = 'primary', icon }) {
  const isSecondary = variant === 'secondary';
  const isDanger = variant === 'danger';
  const isGhost = variant === 'ghost';
  const isLime = variant === 'lime';
  const darkText = isSecondary || isGhost || isLime;
  const fg = isLime ? colors.ink : darkText ? colors.ink : colors.white;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        isSecondary && styles.buttonSecondary,
        isDanger && styles.buttonDanger,
        isGhost && styles.buttonGhost,
        isLime && styles.buttonLime,
        (disabled || loading) && styles.buttonDisabled,
        pressed && !disabled && !loading && styles.buttonPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <View style={styles.pager}>
      <Pressable
        disabled={page <= 1}
        onPress={() => onChange(Math.max(1, page - 1))}
        style={[styles.pagerBtn, page <= 1 && styles.buttonDisabled]}
        accessibilityLabel="Previous page"
      >
        <Ionicons name="chevron-back" size={18} color={colors.ink} />
      </Pressable>
      <Text style={styles.pagerText}>
        Page {page} of {totalPages}
      </Text>
      <Pressable
        disabled={page >= totalPages}
        onPress={() => onChange(page + 1)}
        style={[styles.pagerBtn, page >= totalPages && styles.buttonDisabled]}
        accessibilityLabel="Next page"
      >
        <Ionicons name="chevron-forward" size={18} color={colors.ink} />
      </Pressable>
    </View>
  );
}

/* ───────── Surfaces ───────── */

export function Card({ children, onPress, style }) {
  const content = <View style={[styles.card, style]}>{children}</View>;
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.cardPressed]}>
      {content}
    </Pressable>
  );
}

export function EmptyState({ title, message, icon = 'file-tray-outline' }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyMark}>
        <Ionicons name={icon} size={28} color={colors.ink} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
    </View>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <View style={styles.errorBanner}>
      <Ionicons name="alert-circle" size={20} color={colors.danger} />
      <Text style={styles.errorBannerText}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text style={styles.retry}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function StatusChip({ status, dark }) {
  const tone = statusTone[status] || statusTone.REQUESTED;
  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: dark ? colors.onDarkFaint : tone.bg },
      ]}
    >
      <View style={[styles.chipDot, { backgroundColor: dark ? colors.lime : tone.fg }]} />
      <Text style={[styles.chipText, { color: dark ? colors.onDark : tone.fg }]}>
        {tone.label}
      </Text>
    </View>
  );
}

export function Skeleton({ height = 96 }) {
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

/** Pickup → destination drawn as a mini route with a connector line. */
export function RouteLine({ pickup, destination, dark, large }) {
  const textColor = dark ? colors.onDark : colors.ink;
  const sub = dark ? colors.onDarkMuted : colors.muted;
  return (
    <View style={styles.routeWrap}>
      <View style={styles.routeRail}>
        <View style={[styles.routeDot, { backgroundColor: dark ? colors.lime : colors.ink }]} />
        <View style={[styles.routeStem, { backgroundColor: dark ? colors.onDarkFaint : colors.borderStrong }]} />
        <View
          style={[
            styles.routeSquare,
            { backgroundColor: dark ? colors.white : colors.accent },
          ]}
        />
      </View>
      <View style={{ flex: 1, justifyContent: 'space-between' }}>
        <View>
          <Text style={[styles.routeCaption, { color: sub }]}>Pickup</Text>
          <Text
            numberOfLines={2}
            style={[styles.routeText, large && styles.routeTextLarge, { color: textColor }]}
          >
            {pickup}
          </Text>
        </View>
        <View style={{ marginTop: spacing.md }}>
          <Text style={[styles.routeCaption, { color: sub }]}>Destination</Text>
          <Text
            numberOfLines={2}
            style={[styles.routeText, large && styles.routeTextLarge, { color: textColor }]}
          >
            {destination}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function RideRow({ item, onPress, meta }) {
  return (
    <Card onPress={onPress}>
      <View style={styles.rideTop}>
        <StatusChip status={item.status} />
        <Text style={styles.rideFare}>₹{item.estimatedFare}</Text>
      </View>
      <RouteLine pickup={item.pickup} destination={item.destination} />
      {meta ? (
        <View style={styles.rideMetaRow}>
          <Ionicons name="information-circle-outline" size={14} color={colors.mutedSoft} />
          <Text style={styles.rideMeta} numberOfLines={1}>
            {meta}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  screenPadded: { paddingHorizontal: spacing.lg },

  title: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.ink,
    letterSpacing: -1,
    lineHeight: 38,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.muted,
    marginTop: 4,
    lineHeight: 22,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: spacing.sm + 2,
  },
  sectionTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    color: colors.ink,
    letterSpacing: -0.3,
  },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  eyebrowDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.ink },
  eyebrow: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    color: colors.muted,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
    marginTop: spacing.xs,
  },

  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.soft,
  },
  logoutBtnPressed: { backgroundColor: colors.canvasDeep },

  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.muted,
    marginBottom: 8,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  field: { marginBottom: spacing.md },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
  },
  inputWrapFocused: { borderColor: colors.ink },
  inputWrapError: { borderColor: colors.danger },
  input: {
    flex: 1,
    paddingVertical: 15,
    fontSize: 16,
    fontFamily: fonts.bodyMedium,
    color: colors.ink,
  },
  errorText: {
    color: colors.danger,
    marginTop: 6,
    fontSize: 12,
    fontFamily: fonts.bodyMedium,
  },

  // flexGrow: 0 stops the horizontal scroller from stretching to fill the column.
  chipSelectScroll: { flexGrow: 0, flexShrink: 0 },
  chipSelectRow: { gap: spacing.sm, paddingVertical: 2, paddingRight: spacing.lg, alignItems: 'center' },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  pillText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.inkSoft },
  pillTextActive: { color: colors.white },

  button: {
    backgroundColor: colors.ink,
    borderRadius: radii.md,
    paddingVertical: 16,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonSecondary: { backgroundColor: colors.canvasDeep },
  buttonDanger: { backgroundColor: colors.dangerSoft },
  buttonGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  buttonLime: { backgroundColor: colors.lime },
  buttonDisabled: { opacity: 0.45 },
  buttonPressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 16, letterSpacing: 0.1 },

  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  pagerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pagerText: { fontFamily: fonts.bodySemi, color: colors.muted, fontSize: 13 },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm + 4,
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
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: { fontFamily: fonts.displaySemi, fontSize: 20, color: colors.ink },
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
    alignItems: 'center',
    gap: 10,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  chipText: { fontSize: 12, fontFamily: fonts.bodyBold, letterSpacing: 0.2 },

  skeleton: {
    backgroundColor: colors.canvasDeep,
    borderRadius: radii.lg,
    marginBottom: spacing.sm + 2,
  },

  routeWrap: { flexDirection: 'row', gap: 14 },
  routeRail: { alignItems: 'center', paddingTop: 16, paddingBottom: 6, width: 12 },
  routeDot: { width: 10, height: 10, borderRadius: 5 },
  routeStem: { width: 2, flex: 1, marginVertical: 4, borderRadius: 1 },
  routeSquare: { width: 10, height: 10, borderRadius: 2 },
  routeCaption: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  routeText: { fontFamily: fonts.displaySemi, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  routeTextLarge: { fontSize: 20, lineHeight: 26 },

  rideTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  rideFare: { fontFamily: fonts.display, color: colors.ink, fontSize: 20, letterSpacing: -0.5 },
  rideMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rideMeta: { flex: 1, fontFamily: fonts.body, color: colors.muted, fontSize: 13 },
});
