import React from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  EmptyState,
  ErrorBanner,
  LogoutLink,
  RideRow,
  Screen,
  ScreenHeader,
  Skeleton,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, spacing } from '../../src/theme.js';

export default function AssignedRidesScreen() {
  const { logout } = useAuth();
  const router = useRouter();
  const query = useQuery({
    queryKey: ['rides', 'assigned'],
    queryFn: () => ridesApi.list({ scope: 'mine', page: 1, limit: 20 }),
  });
  const items = query.data?.items || [];

  return (
    <Screen>
      <ScreenHeader
        title="My rides"
        subtitle="Assigned trips — tap to update status."
        right={<LogoutLink onPress={logout} />}
      />

      <ErrorBanner
        message={query.isError ? formatApiErrorMessage(query.error) : ''}
        onRetry={() => query.refetch()}
      />

      {query.isLoading ? (
        <>
          <Skeleton height={150} />
          <Skeleton height={150} />
        </>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xxl }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={query.isFetching && !query.isLoading}
              onRefresh={query.refetch}
              tintColor={colors.ink}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="car-sport-outline"
              title="Nothing assigned"
              message="Accept a ride from the Available tab to get started."
            />
          }
          renderItem={({ item }) => (
            <RideRow
              item={item}
              onPress={() => router.push(`/ride/${item.id}`)}
              meta={item.customer?.name ? `Customer · ${item.customer.name}` : undefined}
            />
          )}
        />
      )}
    </Screen>
  );
}
