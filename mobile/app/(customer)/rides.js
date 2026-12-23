import React, { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Button,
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
        subtitle="Open a booking to follow live status."
        right={<LogoutLink onPress={logout} />}
      />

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
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xxl }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={query.isFetching && !query.isLoading}
              onRefresh={query.refetch}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No bookings yet"
              message="Create your first trip from the Book tab."
            />
          }
          ListFooterComponent={
            totalPages > 1 ? (
              <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Previous"
                      variant="secondary"
                      disabled={page <= 1}
                      onPress={() => setPage((p) => Math.max(1, p - 1))}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      title={`Next (${page}/${totalPages})`}
                      variant="secondary"
                      disabled={page >= totalPages}
                      onPress={() => setPage((p) => p + 1)}
                    />
                  </View>
                </View>
              </View>
            ) : null
          }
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
