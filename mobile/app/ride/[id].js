import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { StatusStepper } from '../../src/components/StatusStepper.js';
import {
  Button,
  ErrorBanner,
  Screen,
  Skeleton,
  StatusChip,
  Subtitle,
  Title,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import {
  ACTIVE_RIDE_STATUSES,
} from '../../src/api/constants.js';
import {
  canCancelStatus,
  nextDriverStatus,
  statusLabel,
} from '../../src/features/rides/rideRules.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, spacing } from '../../src/theme.js';

export default function RideDetailScreen() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [error, setError] = useState('');

  const query = useQuery({
    queryKey: ['ride', id],
    queryFn: () => ridesApi.getById(id),
    enabled: !!id,
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      return status && ACTIVE_RIDE_STATUSES.includes(status) ? 5000 : false;
    },
  });

  const ride = query.data;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['ride', id] });
    queryClient.invalidateQueries({ queryKey: ['rides'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'metrics'] });
  };

  const statusMutation = useMutation({
    mutationFn: (status) => ridesApi.updateStatus(id, status),
    onSuccess: async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setError('');
      invalidate();
    },
    onError: (err) => setError(formatApiErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: () => ridesApi.cancel(id),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setError('');
      invalidate();
    },
    onError: (err) => setError(formatApiErrorMessage(err)),
  });

  const acceptMutation = useMutation({
    mutationFn: () => ridesApi.accept(id),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setError('');
      invalidate();
    },
    onError: (err) => {
      setError(formatApiErrorMessage(err));
      Alert.alert('Accept failed', formatApiErrorMessage(err));
    },
  });

  if (query.isLoading) {
    return (
      <Screen>
        <Skeleton height={120} />
        <Skeleton />
        <Skeleton />
      </Screen>
    );
  }

  if (query.isError || !ride) {
    return (
      <Screen>
        <ErrorBanner
          message={formatApiErrorMessage(query.error, 'Ride not found')}
          onRetry={() => query.refetch()}
        />
      </Screen>
    );
  }

  const next = nextDriverStatus(ride.status);
  const busy =
    statusMutation.isPending || cancelMutation.isPending || acceptMutation.isPending;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
        <Title>{ride.pickup}</Title>
        <Subtitle>to {ride.destination}</Subtitle>

        <View style={{ marginTop: spacing.md }}>
          <StatusChip status={ride.status} />
        </View>

        <StatusStepper status={ride.status} />

        <ErrorBanner message={error} />

        <View style={styles.block}>
          <Text style={styles.meta}>Fare · ₹{ride.estimatedFare}</Text>
          <Text style={styles.meta}>Distance · {ride.estimatedDistanceKm} km</Text>
          <Text style={styles.meta}>
            Requested · {new Date(ride.requestedAt).toLocaleString()}
          </Text>
          {ride.customer?.name ? (
            <Text style={styles.meta}>Customer · {ride.customer.name}</Text>
          ) : null}
          {ride.driver?.name ? (
            <Text style={styles.meta}>Driver · {ride.driver.name}</Text>
          ) : (
            <Text style={styles.meta}>Driver · Unassigned</Text>
          )}
          {ride.notes ? <Text style={styles.meta}>Notes · {ride.notes}</Text> : null}
        </View>

        {user?.role === 'DRIVER' && ride.status === 'REQUESTED' ? (
          <Button
            title="Accept ride"
            onPress={() => acceptMutation.mutate()}
            loading={acceptMutation.isPending}
            disabled={busy}
          />
        ) : null}

        {user?.role === 'DRIVER' && next ? (
          <View style={{ marginTop: spacing.sm }}>
            <Button
              title={`Mark ${statusLabel(next)}`}
              onPress={() => statusMutation.mutate(next)}
              loading={statusMutation.isPending}
              disabled={busy}
            />
          </View>
        ) : null}

        {user?.role === 'CUSTOMER' && canCancelStatus(ride.status) ? (
          <View style={{ marginTop: spacing.sm }}>
            <Button
              title="Cancel booking"
              variant="danger"
              onPress={() =>
                Alert.alert('Cancel ride?', 'This cannot be undone.', [
                  { text: 'Keep', style: 'cancel' },
                  { text: 'Cancel ride', style: 'destructive', onPress: () => cancelMutation.mutate() },
                ])
              }
              loading={cancelMutation.isPending}
              disabled={busy}
            />
          </View>
        ) : null}

        <Text style={styles.historyTitle}>Status history</Text>
        {(ride.history || []).length === 0 ? (
          <Text style={styles.meta}>No history yet.</Text>
        ) : (
          (ride.history || []).map((h) => (
            <View key={h.id} style={styles.historyRow}>
              <Text style={styles.historyText}>
                {h.previousStatus || '—'} → {h.newStatus}
              </Text>
              <Text style={styles.historyTime}>
                {new Date(h.timestamp).toLocaleString()}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    marginBottom: spacing.lg,
    gap: 4,
  },
  meta: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  historyTitle: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontWeight: '700',
    fontSize: 16,
    color: colors.ink,
  },
  historyRow: {
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  historyText: { color: colors.ink, fontWeight: '600' },
  historyTime: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
