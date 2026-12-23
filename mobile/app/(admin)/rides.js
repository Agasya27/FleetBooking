import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Button,
  EmptyState,
  ErrorBanner,
  Field,
  LogoutLink,
  RideRow,
  Screen,
  ScreenHeader,
  Skeleton,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, radii, spacing } from '../../src/theme.js';

export default function AdminRidesScreen() {
  const { logout } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState('');
  const [customer, setCustomer] = useState('');
  const [driver, setDriver] = useState('');
  const [date, setDate] = useState('');

  const params = useMemo(
    () => ({ status, customer, driver, date }),
    [status, customer, driver, date]
  );

  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [status, customer, driver, date]);

  const query = useQuery({
    queryKey: ['rides', 'admin', params, page],
    queryFn: () => ridesApi.list({ ...params, page, limit: 10 }),
  });
  const items = query.data?.items || [];
  const totalPages = query.data?.totalPages || 1;

  return (
    <Screen>
      <ScreenHeader
        title="All rides"
        subtitle="Filter by status, people, or date."
        right={<LogoutLink onPress={logout} />}
      />

      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.border,
          padding: spacing.md,
          marginBottom: spacing.md,
        }}
      >
        <Field
          label="Status"
          value={status}
          onChangeText={setStatus}
          autoCapitalize="characters"
          placeholder="REQUESTED, ACCEPTED…"
        />
        <Field label="Customer" value={customer} onChangeText={setCustomer} placeholder="Name or email" />
        <Field label="Driver" value={driver} onChangeText={setDriver} placeholder="Name or email" />
        <Field
          label="Date"
          value={date}
          onChangeText={setDate}
          autoCapitalize="none"
          placeholder="YYYY-MM-DD"
        />
      </View>

      <ErrorBanner
        message={query.isError ? formatApiErrorMessage(query.error) : ''}
        onRetry={() => query.refetch()}
      />

      {query.isLoading ? (
        <>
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
              onRefresh={() => {
                setPage(1);
                query.refetch();
              }}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            <EmptyState title="No rides match" message="Try clearing one or more filters." />
          }
          ListFooterComponent={
            totalPages > 1 ? (
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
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
            ) : null
          }
          renderItem={({ item }) => (
            <RideRow
              item={item}
              onPress={() => router.push(`/ride/${item.id}`)}
              meta={`#${item.id.slice(-6)} · ${item.customer?.name || '—'} · ${item.driver?.name || 'Unassigned'}`}
            />
          )}
        />
      )}
    </Screen>
  );
}
