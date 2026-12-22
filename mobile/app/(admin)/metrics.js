import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  ErrorBanner,
  Screen,
  Skeleton,
  Subtitle,
  Title,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { adminApi } from '../../src/features/admin/api/adminApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, radii, spacing } from '../../src/theme.js';

function MetricTile({ label, value }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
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

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Title>Operations</Title>
          <Subtitle>Welcome, {user?.name}</Subtitle>
        </View>
        <Text style={styles.logout} onPress={logout}>
          Log out
        </Text>
      </View>

      <ErrorBanner
        message={query.isError ? formatApiErrorMessage(query.error) : ''}
        onRetry={() => query.refetch()}
      />

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={query.isFetching} onRefresh={query.refetch} tintColor={colors.accent} />
        }
        contentContainerStyle={{ paddingBottom: spacing.xl }}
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
            <MetricTile label="Revenue (₹)" value={m.totalCompletedRevenue} />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', marginBottom: spacing.lg },
  logout: { color: colors.accent, fontWeight: '700', marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    minHeight: 96,
  },
  tileValue: { fontSize: 28, fontWeight: '800', color: colors.ink },
  tileLabel: { marginTop: 4, color: colors.muted, fontWeight: '500' },
});
