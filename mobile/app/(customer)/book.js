import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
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

export default function BookScreen() {
  const { logout, user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [requestedAt, setRequestedAt] = useState(new Date().toISOString().slice(0, 16));
  const [distanceKm, setDistanceKm] = useState('8');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  const estimate = useMemo(() => {
    const d = Number(distanceKm);
    if (Number.isNaN(d) || d < 0) return null;
    return Math.round((50 + d * 12) * 100) / 100;
  }, [distanceKm]);

  const mutation = useMutation({
    mutationFn: (payload) => ridesApi.create(payload),
    onSuccess: async (ride) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ['rides'] });
      Alert.alert('Booking created', `Fare estimate ₹${ride.estimatedFare}`);
      router.push(`/ride/${ride.id}`);
    },
    onError: (err) => setError(formatApiErrorMessage(err)),
  });

  function onSubmit() {
    const next = {};
    if (!pickup.trim()) next.pickup = 'Pickup is required';
    if (!destination.trim()) next.destination = 'Destination is required';
    if (!requestedAt) next.requestedAt = 'Pickup time is required';
    const distance = Number(distanceKm);
    if (Number.isNaN(distance) || distance < 0) next.distanceKm = 'Enter a valid distance';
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
            value={pickup}
            onChangeText={setPickup}
            error={fieldErrors.pickup}
            placeholder="e.g. Airport T1"
          />
          <Field
            label="Destination"
            value={destination}
            onChangeText={setDestination}
            error={fieldErrors.destination}
            placeholder="e.g. Downtown Hotel"
          />
          <Field
            label="Requested pickup"
            value={requestedAt}
            onChangeText={setRequestedAt}
            error={fieldErrors.requestedAt}
            autoCapitalize="none"
            placeholder="YYYY-MM-DDTHH:mm"
          />
          <Field
            label="Distance (km)"
            value={distanceKm}
            onChangeText={setDistanceKm}
            keyboardType="decimal-pad"
            error={fieldErrors.distanceKm}
          />
          <Field
            label="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Gate, luggage…"
          />
        </View>

        <View style={styles.fareBox}>
          <Text style={styles.fareLabel}>Estimated fare</Text>
          <Text style={styles.fareValue}>{estimate == null ? '—' : `₹${estimate}`}</Text>
          <Text style={styles.fareHint}>₹50 base + ₹12 per km</Text>
        </View>

        <Button
          title="Request ride"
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
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  fareBox: {
    backgroundColor: colors.ink,
    borderRadius: radii.lg,
    padding: spacing.md + 2,
    marginBottom: spacing.lg,
  },
  fareLabel: {
    fontFamily: fonts.bodySemi,
    color: 'rgba(232,242,239,0.75)',
    fontSize: 13,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  fareValue: {
    marginTop: 6,
    fontFamily: fonts.display,
    fontSize: 34,
    color: colors.white,
    letterSpacing: -1,
  },
  fareHint: {
    marginTop: 4,
    fontFamily: fonts.body,
    color: 'rgba(232,242,239,0.65)',
    fontSize: 13,
  },
});
