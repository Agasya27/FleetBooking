import React, { useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { DriverMap } from '../../src/components/DriverMap.js';
import { StatusStepper } from '../../src/components/StatusStepper.js';
import {
  Button,
  ErrorBanner,
  Screen,
  Skeleton,
  StatusChip,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { ACTIVE_RIDE_STATUSES } from '../../src/api/constants.js';
import {
  canCancelStatus,
  nextDriverStatus,
  statusLabel,
} from '../../src/features/rides/rideRules.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, fonts, radii, spacing } from '../../src/theme.js';

export default function RideDetailScreen() {
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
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
      <ScrollView
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.from}>{ride.pickup}</Text>
        <Text style={styles.to}>to {ride.destination}</Text>

        <View style={{ marginTop: spacing.md }}>
          <StatusChip status={ride.status} />
        </View>

        <StatusStepper status={ride.status} />

        <ErrorBanner message={error} />

        <View style={styles.panel}>
          <MetaRow label="Booking" value={`#${ride.id.slice(-8)}`} />
          <MetaRow label="Fare" value={`₹${ride.estimatedFare}`} />
          <MetaRow label="Distance" value={`${ride.estimatedDistanceKm} km`} />
          <MetaRow label="Requested" value={new Date(ride.requestedAt).toLocaleString()} />
          <MetaRow label="Customer" value={ride.customer?.name || '—'} />
          <MetaRow label="Driver" value={ride.driver?.name || 'Unassigned'} />
          {ride.notes ? <MetaRow label="Notes" value={ride.notes} /> : null}
          {ride.driverLocation?.lat != null ? (
            <MetaRow
              label="Driver GPS (mock)"
              value={`${ride.driverLocation.lat}, ${ride.driverLocation.lng}`}
            />
          ) : null}
        </View>

        {ride.driverLocation?.lat != null ? (
          <>
            <DriverMap
              lat={ride.driverLocation.lat}
              lng={ride.driverLocation.lng}
              label="Driver (mock GPS)"
            />
            <View style={{ marginBottom: spacing.md }}>
              <Button
                title="Open in OpenStreetMap"
                variant="secondary"
                onPress={() => {
                  const { lat, lng } = ride.driverLocation;
                  Linking.openURL(
                    `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`
                  );
                }}
              />
            </View>
          </>
        ) : null}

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
                  {
                    text: 'Cancel ride',
                    style: 'destructive',
                    onPress: () => cancelMutation.mutate(),
                  },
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

function MetaRow({ label, value }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  from: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: colors.ink,
    letterSpacing: -0.8,
    lineHeight: 36,
  },
  to: {
    marginTop: 4,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.muted,
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  metaLabel: {
    fontFamily: fonts.bodyMedium,
    color: colors.muted,
    fontSize: 13,
  },
  metaValue: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.bodySemi,
    color: colors.ink,
    fontSize: 14,
  },
  meta: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  historyTitle: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    color: colors.ink,
  },
  historyRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  historyText: {
    color: colors.ink,
    fontFamily: fonts.bodySemi,
  },
  historyTime: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
    fontFamily: fonts.body,
  },
});
