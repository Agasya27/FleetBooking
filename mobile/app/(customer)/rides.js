import React, { useState } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  EmptyState,
  ErrorBanner,
  LogoutLink,
  Pagination,
  RideRow,
  Screen,
  ScreenHeader,
  Skeleton,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, spacing } from '../../src/theme.js';

export default function CustomerRidesScreen() {
  const { logout } = useAuth();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['rides', 'mine', page],
    queryFn: () => ridesApi.list({ page, limit: 10 }),
  });
  const items = query.data?.items || [];
  const totalPages = query.data?.totalPages || 1;

  return (
    <Screen>
      <ScreenHeader
        title="My rides"
        subtitle="Open a booking to follow its live status."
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
              icon="car-outline"
              title="No bookings yet"
              message="Create your first trip from the Book tab."
            />
          }
          ListFooterComponent={<Pagination page={page} totalPages={totalPages} onChange={setPage} />}
          renderItem={({ item }) => (
            <RideRow
              item={item}
              onPress={() => router.push(`/ride/${item.id}`)}
              meta={`#${item.id.slice(-6)} · ${new Date(item.requestedAt).toLocaleString()}`}
            />
          )}
        />
      )}
    </Screen>
  );
}
