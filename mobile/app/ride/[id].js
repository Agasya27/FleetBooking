import React, { useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { DriverMap } from '../../src/components/DriverMap.js';
import { StatusStepper } from '../../src/components/StatusStepper.js';
import {
  Button,
  ErrorBanner,
  RouteLine,
  Screen,
  SectionTitle,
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
import { colors, fonts, radii, spacing, statusTone } from '../../src/theme.js';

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
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <StatusChip status={ride.status} dark />
            <Text style={styles.heroId}>#{ride.id.slice(-8)}</Text>
          </View>
          <RouteLine pickup={ride.pickup} destination={ride.destination} dark large />
          <View style={styles.heroDivider} />
          <StatusStepper status={ride.status} dark />
          <View style={styles.heroStats}>
            <HeroStat label="Fare" value={`₹${ride.estimatedFare}`} />
            <HeroStat label="Distance" value={`${ride.estimatedDistanceKm} km`} />
          </View>
        </View>

        <ErrorBanner message={error} />

        <View style={styles.peopleRow}>
          <PersonCard icon="person" role="Customer" name={ride.customer?.name || '—'} />
          <PersonCard
            icon="car-sport"
            role="Driver"
            name={ride.driver?.name || 'Unassigned'}
            muted={!ride.driver}
          />
        </View>

        <View style={styles.panel}>
          <MetaRow label="Requested" value={new Date(ride.requestedAt).toLocaleString()} />
          {ride.notes ? <MetaRow label="Notes" value={ride.notes} /> : null}
          {ride.driverLocation?.lat != null ? (
            <MetaRow
              label="Driver GPS (mock)"
              value={`${ride.driverLocation.lat}, ${ride.driverLocation.lng}`}
              last
            />
          ) : (
            <MetaRow label="Booked" value={new Date(ride.createdAt || ride.requestedAt).toLocaleString()} last />
          )}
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
                icon="open-outline"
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
            icon="checkmark"
            variant="lime"
            onPress={() => acceptMutation.mutate()}
            loading={acceptMutation.isPending}
            disabled={busy}
          />
        ) : null}

        {user?.role === 'DRIVER' && next ? (
          <View style={{ marginTop: spacing.sm }}>
            <Button
              title={`Mark ${statusLabel(next)}`}
              icon="arrow-forward"
              variant="lime"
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

        <SectionTitle>Status history</SectionTitle>
        {(ride.history || []).length === 0 ? (
          <Text style={styles.meta}>No history yet.</Text>
        ) : (
          <View style={styles.timeline}>
            {(ride.history || []).map((h, i, arr) => {
              const tone = statusTone[h.newStatus] || statusTone.REQUESTED;
              return (
                <View key={h.id} style={styles.tlRow}>
                  <View style={styles.tlRail}>
                    <View style={[styles.tlDot, { backgroundColor: tone.bg }]}>
                      <Ionicons name={tone.icon} size={14} color={tone.fg} />
                    </View>
                    {i < arr.length - 1 ? <View style={styles.tlLine} /> : null}
                  </View>
                  <View style={styles.tlBody}>
                    <Text style={styles.historyText}>{tone.label}</Text>
                    <Text style={styles.historyTime}>
                      {h.previousStatus ? `from ${statusLabel(h.previousStatus)} · ` : ''}
                      {new Date(h.timestamp).toLocaleString()}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function HeroStat({ label, value }) {
  return (
    <View style={styles.heroStat}>
      <Text style={styles.heroStatLabel}>{label}</Text>
      <Text style={styles.heroStatValue}>{value}</Text>
    </View>
  );
}

function PersonCard({ icon, role, name, muted }) {
  return (
    <View style={styles.person}>
      <View style={styles.personIcon}>
        <Ionicons name={icon} size={16} color={colors.ink} />
      </View>
      <Text style={styles.personRole}>{role}</Text>
      <Text style={[styles.personName, muted && { color: colors.mutedSoft }]} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

function MetaRow({ label, value, last }) {
  return (
    <View style={[styles.metaRow, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.ink,
    borderRadius: radii.xl,
    padding: spacing.lg - 4,
    marginBottom: spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  heroId: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.onDarkMuted },
  heroDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.onDarkFaint,
    marginVertical: spacing.md,
  },
  heroStats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  heroStat: {
    flex: 1,
    backgroundColor: colors.onDarkFaint,
    borderRadius: radii.md,
    padding: spacing.md - 2,
  },
  heroStatLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    color: colors.onDarkMuted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  heroStatValue: {
    marginTop: 2,
    fontFamily: fonts.display,
    fontSize: 22,
    color: colors.white,
    letterSpacing: -0.5,
  },
  peopleRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  person: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  personIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  personRole: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    color: colors.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  personName: { marginTop: 2, fontFamily: fonts.displaySemi, fontSize: 16, color: colors.ink },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  metaLabel: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 13 },
  metaValue: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.bodySemi,
    color: colors.ink,
    fontSize: 14,
  },
  meta: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  timeline: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  tlRow: { flexDirection: 'row', gap: 14 },
  tlRail: { alignItems: 'center', width: 28 },
  tlDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2 },
  tlBody: { flex: 1, paddingBottom: spacing.md },
  historyText: { color: colors.ink, fontFamily: fonts.bodyBold, fontSize: 15 },
  historyTime: { color: colors.muted, fontSize: 12, marginTop: 2, fontFamily: fonts.body },
});
