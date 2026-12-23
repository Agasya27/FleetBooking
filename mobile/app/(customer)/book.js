import React, { useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Button,
  ErrorBanner,
  Field,
  LogoutLink,
  Screen,
  ScreenHeader,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, fonts, radii, spacing } from '../../src/theme.js';

// Local time in YYYY-MM-DDTHH:mm (toISOString would show UTC, which is off by the timezone).
// One key per booking attempt: reused on retry, replaced only after a successful booking.
function newIdempotencyKey() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function toInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const TIME_PRESETS = [
  { label: 'Now', minutes: 0 },
  { label: '+30 min', minutes: 30 },
  { label: '+1 hour', minutes: 60 },
  { label: 'Tomorrow', minutes: 24 * 60 },
];

export default function BookScreen() {
  const { logout, user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [requestedAt, setRequestedAt] = useState(toInputValue(new Date()));
  const [distanceKm, setDistanceKm] = useState('8');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const idempotencyKey = useRef(newIdempotencyKey());

  const estimate = useMemo(() => {
    const d = Number(distanceKm);
    if (distanceKm === '' || Number.isNaN(d) || d < 0) return null;
    return Math.round((50 + d * 12) * 100) / 100;
  }, [distanceKm]);

  const mutation = useMutation({
    mutationFn: (payload) => ridesApi.create(payload, idempotencyKey.current),
    onSuccess: async (ride) => {
      idempotencyKey.current = newIdempotencyKey();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ['rides'] });
      Alert.alert('Booking created', `Fare estimate ₹${ride.estimatedFare}`);
      router.push(`/ride/${ride.id}`);
    },
    onError: (err) => setError(formatApiErrorMessage(err)),
  });

  function applyPreset(minutes) {
    setRequestedAt(toInputValue(new Date(Date.now() + minutes * 60000)));
  }

  function onSubmit() {
    const next = {};
    if (!pickup.trim()) next.pickup = 'Pickup is required';
    if (!destination.trim()) next.destination = 'Destination is required';
    if (!requestedAt) next.requestedAt = 'Pickup time is required';
    const distance = Number(distanceKm);
    if (distanceKm === '' || Number.isNaN(distance) || distance < 0) {
      next.distanceKm = 'Enter a valid distance';
    }
    setFieldErrors(next);
    setError('');
    if (Object.keys(next).length) return;

    mutation.mutate({
      pickup: pickup.trim(),
      destination: destination.trim(),
      requestedAt: new Date(requestedAt).toISOString(),
      distanceKm: distance,
      notes: notes.trim() || undefined,
    });
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Book a ride"
          subtitle={`Hi ${user?.name?.split(' ')[0] || 'there'} — where are we headed?`}
          right={<LogoutLink onPress={logout} />}
        />

        <ErrorBanner message={error} />

        <View style={styles.panel}>
          <Field
            label="Pickup"
            icon="ellipse"
            value={pickup}
            onChangeText={setPickup}
            error={fieldErrors.pickup}
            placeholder="e.g. Airport T1"
          />
          <Field
            label="Destination"
            icon="square"
            value={destination}
            onChangeText={setDestination}
            error={fieldErrors.destination}
            placeholder="e.g. Downtown Hotel"
          />
        </View>

        <View style={styles.panel}>
          <Field
            label="Requested pickup time"
            icon="calendar-outline"
            value={requestedAt}
            onChangeText={setRequestedAt}
            error={fieldErrors.requestedAt}
            autoCapitalize="none"
            placeholder="YYYY-MM-DDTHH:mm"
          />
          <View style={styles.presetRow}>
            {TIME_PRESETS.map((p) => (
              <Pressable
                key={p.label}
                onPress={() => applyPreset(p.minutes)}
                style={({ pressed }) => [styles.preset, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.presetText}>{p.label}</Text>
              </Pressable>
            ))}
          </View>
          <Field
            label="Distance (km)"
            icon="speedometer-outline"
            value={distanceKm}
            onChangeText={setDistanceKm}
            keyboardType="decimal-pad"
            error={fieldErrors.distanceKm}
          />
          <Field
            label="Notes (optional)"
            icon="chatbubble-ellipses-outline"
            value={notes}
            onChangeText={setNotes}
            placeholder="Gate, luggage…"
          />
        </View>

        <View style={styles.fareBox}>
          <View>
            <Text style={styles.fareLabel}>Estimated fare</Text>
            <Text style={styles.fareValue}>{estimate == null ? '—' : `₹${estimate}`}</Text>
          </View>
          <View style={styles.fareBadge}>
            <Ionicons name="pricetag" size={14} color={colors.ink} />
            <Text style={styles.fareHint}>₹50 + ₹12/km</Text>
          </View>
        </View>

        <Button
          title="Request ride"
          icon="flash"
          variant="lime"
          onPress={onSubmit}
          loading={mutation.isPending}
          disabled={mutation.isPending}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    paddingBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md, marginTop: -4 },
  preset: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.inkSoft },
  fareBox: {
    backgroundColor: colors.ink,
    borderRadius: radii.lg,
    padding: spacing.lg - 4,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fareLabel: {
    fontFamily: fonts.bodySemi,
    color: colors.onDarkMuted,
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  fareValue: {
    marginTop: 4,
    fontFamily: fonts.display,
    fontSize: 38,
    color: colors.white,
    letterSpacing: -1.2,
  },
  fareBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.lime,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  fareHint: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.ink },
});
