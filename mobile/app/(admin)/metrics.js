import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import {
  ErrorBanner,
  LogoutLink,
  Screen,
  ScreenHeader,
  SectionTitle,
  Skeleton,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { adminApi } from '../../src/features/admin/api/adminApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, fonts, radii, spacing } from '../../src/theme.js';

function MetricTile({ label, value, icon, tint, tintBg }) {
  return (
    <View style={styles.tile}>
      <View style={[styles.tileIcon, { backgroundColor: tintBg }]}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <Text style={styles.tileValue}>{value ?? 0}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

export default function AdminMetricsScreen() {
  const { logout, user } = useAuth();
  const query = useQuery({
    queryKey: ['admin', 'metrics'],
    queryFn: () => adminApi.getMetrics(),
    refetchInterval: 10000,
  });

  const m = query.data;
  const total = m?.totalRides || 0;
  const segments = m
    ? [
        { key: 'req', count: m.requestedRides, color: colors.info },
        { key: 'act', count: m.activeRides, color: colors.lime },
        { key: 'done', count: m.completedRides, color: colors.accent },
        { key: 'can', count: m.cancelledRides, color: colors.danger },
      ]
    : [];

  return (
    <Screen>
      <ScreenHeader
        title="Operations"
        eyebrow="Admin"
        subtitle={`Welcome, ${user?.name || 'Admin'}`}
        right={<LogoutLink onPress={logout} />}
      />

      <ErrorBanner
        message={query.isError ? formatApiErrorMessage(query.error) : ''}
        onRetry={() => query.refetch()}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={query.isFetching && !query.isLoading}
            onRefresh={query.refetch}
            tintColor={colors.ink}
          />
        }
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
      >
        {query.isLoading || !m ? (
          <>
            <Skeleton height={150} />
            <Skeleton height={110} />
            <Skeleton height={110} />
          </>
        ) : (
          <>
            <View style={styles.hero}>
              <View style={styles.heroRing} />
              <Text style={styles.heroLabel}>Completed-ride revenue</Text>
              <Text style={styles.heroValue}>₹{m.totalCompletedRevenue ?? 0}</Text>
              <View style={styles.heroFoot}>
                <Ionicons name="checkmark-done" size={16} color={colors.lime} />
                <Text style={styles.heroFootText}>
                  {m.completedRides} completed of {total} total rides
                </Text>
              </View>
            </View>

            <SectionTitle>Ride mix</SectionTitle>
            <View style={styles.mixCard}>
              <View style={styles.mixBar}>
                {total === 0 ? (
                  <View style={{ flex: 1, backgroundColor: colors.canvasDeep }} />
                ) : (
                  segments.map(({ key, count, color }) =>
                    count > 0 ? (
                      <View key={key} style={{ flex: count, backgroundColor: color }} />
                    ) : null
                  )
                )}
              </View>
              <View style={styles.legend}>
                {[
                  ['Requested', colors.info],
                  ['Active', colors.lime],
                  ['Completed', colors.accent],
                  ['Cancelled', colors.danger],
                ].map(([name, color]) => (
                  <View key={name} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: color }]} />
                    <Text style={styles.legendText}>{name}</Text>
                  </View>
                ))}
              </View>
            </View>

            <SectionTitle>Breakdown</SectionTitle>
            <View style={styles.grid}>
              <MetricTile label="Total rides" value={m.totalRides} icon="layers-outline" tint={colors.ink} tintBg={colors.canvasDeep} />
              <MetricTile label="Requested" value={m.requestedRides} icon="time-outline" tint={colors.info} tintBg={colors.infoSoft} />
              <MetricTile label="Active" value={m.activeRides} icon="navigate-outline" tint="#4B6A0A" tintBg={colors.limeSoft} />
              <MetricTile label="Completed" value={m.completedRides} icon="flag-outline" tint={colors.success} tintBg={colors.successSoft} />
              <MetricTile label="Cancelled" value={m.cancelledRides} icon="close-circle-outline" tint={colors.danger} tintBg={colors.dangerSoft} />
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.ink,
    borderRadius: radii.xl,
    padding: spacing.lg,
    overflow: 'hidden',
  },
  heroRing: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
    borderColor: 'rgba(200,245,96,0.22)',
    right: -60,
    top: -70,
  },
  heroLabel: {
    fontFamily: fonts.bodySemi,
    color: colors.onDarkMuted,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  heroValue: {
    marginTop: 6,
    fontFamily: fonts.display,
    fontSize: 48,
    color: colors.white,
    letterSpacing: -2,
  },
  heroFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.sm },
  heroFootText: { fontFamily: fonts.bodyMedium, color: colors.onDarkMuted, fontSize: 13 },

  mixCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  mixBar: {
    flexDirection: 'row',
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
    gap: 2,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.muted },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '48.5%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  tileIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  tileValue: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.ink,
    letterSpacing: -1,
  },
  tileLabel: { marginTop: 2, color: colors.muted, fontFamily: fonts.bodyMedium, fontSize: 13 },
});
