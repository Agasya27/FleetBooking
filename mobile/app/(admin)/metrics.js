import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  ErrorBanner,
  LogoutLink,
  Screen,
  ScreenHeader,
  Skeleton,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { adminApi } from '../../src/features/admin/api/adminApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, fonts, radii, spacing } from '../../src/theme.js';

function MetricTile({ label, value, emphasize }) {
  return (
    <View style={[styles.tile, emphasize && styles.tileEmphasize]}>
      <Text style={[styles.tileValue, emphasize && styles.tileValueLight]}>{value}</Text>
      <Text style={[styles.tileLabel, emphasize && styles.tileLabelLight]}>{label}</Text>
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

  return (
    <Screen>
      <ScreenHeader
        title="Operations"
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
            tintColor={colors.accent}
          />
        }
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
      >
        {query.isLoading || !m ? (
          <>
            <Skeleton height={100} />
            <Skeleton height={100} />
          </>
        ) : (
          <View style={styles.grid}>
            <MetricTile label="Total rides" value={m.totalRides} />
            <MetricTile label="Requested" value={m.requestedRides} />
            <MetricTile label="Active" value={m.activeRides} />
            <MetricTile label="Completed" value={m.completedRides} />
            <MetricTile label="Cancelled" value={m.cancelledRides} />
            <MetricTile label="Revenue (₹)" value={m.totalCompletedRevenue} emphasize />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    minHeight: 108,
    justifyContent: 'flex-end',
  },
  tileEmphasize: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  tileValue: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: colors.ink,
    letterSpacing: -0.8,
  },
  tileValueLight: { color: colors.white },
  tileLabel: {
    marginTop: 6,
    color: colors.muted,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  tileLabelLight: { color: 'rgba(232,242,239,0.75)' },
});
