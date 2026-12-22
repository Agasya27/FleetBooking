import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, ErrorBanner, Field, Screen, Subtitle, Title } from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, spacing } from '../../src/theme.js';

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
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Title>Book a ride</Title>
            <Subtitle>Hi {user?.name?.split(' ')[0]} — enter trip details.</Subtitle>
          </View>
          <Text style={styles.logout} onPress={logout}>
            Log out
          </Text>
        </View>

        <ErrorBanner message={error} />

        <Field label="Pickup" value={pickup} onChangeText={setPickup} error={fieldErrors.pickup} placeholder="e.g. Airport T1" />
        <Field label="Destination" value={destination} onChangeText={setDestination} error={fieldErrors.destination} placeholder="e.g. Downtown Hotel" />
        <Field
          label="Requested pickup (YYYY-MM-DDTHH:mm)"
          value={requestedAt}
          onChangeText={setRequestedAt}
          error={fieldErrors.requestedAt}
          autoCapitalize="none"
        />
        <Field
          label="Distance (km)"
          value={distanceKm}
          onChangeText={setDistanceKm}
          keyboardType="decimal-pad"
          error={fieldErrors.distanceKm}
        />
        <Field label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Gate, luggage…" />

        <Text style={styles.fareHint}>Fare = ₹50 base + ₹12 × km</Text>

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
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  logout: { color: colors.accent, fontWeight: '700', marginTop: 8 },
  fareHint: { color: colors.muted, marginBottom: spacing.md, fontSize: 13 },
});
