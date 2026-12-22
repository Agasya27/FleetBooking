import React from 'react';
import { FlatList, RefreshControl, Text } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Card,
  EmptyState,
  ErrorBanner,
  Screen,
  Skeleton,
  StatusChip,
  Subtitle,
  Title,
} from '../../src/components/ui.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, spacing } from '../../src/theme.js';

export default function CustomerRidesScreen() {
  const router = useRouter();
  const query = useQuery({
    queryKey: ['rides', 'mine'],
    queryFn: () => ridesApi.list(),
  });

  return (
    <Screen>
      <Title>My rides</Title>
      <Subtitle>Track status and open any booking.</Subtitle>

      <ErrorBanner
        message={query.isError ? formatApiErrorMessage(query.error) : ''}
        onRetry={() => query.refetch()}
      />

      {query.isLoading ? (
        <>
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </>
      ) : (
        <FlatList
          data={query.data || []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: spacing.xl }}
          refreshControl={
            <RefreshControl refreshing={query.isFetching} onRefresh={query.refetch} tintColor={colors.accent} />
          }
          ListEmptyComponent={
            <EmptyState title="No bookings yet" message="Create a ride from the Book tab." />
          }
          renderItem={({ item }) => (
            <Card onPress={() => router.push(`/ride/${item.id}`)}>
              <StatusChip status={item.status} />
              <Text style={{ marginTop: 8, fontWeight: '700', color: colors.ink, fontSize: 16 }}>
                {item.pickup} → {item.destination}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 4 }}>
                ₹{item.estimatedFare} · {new Date(item.requestedAt).toLocaleString()}
              </Text>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
