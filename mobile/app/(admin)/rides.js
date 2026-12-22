import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Screen,
  Skeleton,
  StatusChip,
  Subtitle,
  Title,
} from '../../src/components/ui.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, spacing } from '../../src/theme.js';

export default function AdminRidesScreen() {
  const router = useRouter();
  const [status, setStatus] = useState('');
  const [customer, setCustomer] = useState('');
  const [driver, setDriver] = useState('');
  const [date, setDate] = useState('');

  const params = useMemo(
    () => ({ status, customer, driver, date }),
    [status, customer, driver, date]
  );

  const query = useQuery({
    queryKey: ['rides', 'admin', params],
    queryFn: () => ridesApi.list(params),
  });

  return (
    <Screen>
      <Title>All rides</Title>
      <Subtitle>Filter by status, customer, driver, or date.</Subtitle>

      <Field
        label="Status (REQUESTED, ACCEPTED, …)"
        value={status}
        onChangeText={setStatus}
        autoCapitalize="characters"
        placeholder="Leave blank for all"
      />
      <Field label="Customer name/email" value={customer} onChangeText={setCustomer} />
      <Field label="Driver name/email" value={driver} onChangeText={setDriver} />
      <Field
        label="Date (YYYY-MM-DD)"
        value={date}
        onChangeText={setDate}
        autoCapitalize="none"
        placeholder="2026-12-22"
      />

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
          data={query.data || []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xl }}
          refreshControl={
            <RefreshControl refreshing={query.isFetching} onRefresh={query.refetch} tintColor={colors.accent} />
          }
          ListEmptyComponent={<EmptyState title="No rides match" message="Try clearing filters." />}
          renderItem={({ item }) => (
            <Card onPress={() => router.push(`/ride/${item.id}`)}>
              <StatusChip status={item.status} />
              <Text style={{ marginTop: 8, fontWeight: '700', color: colors.ink }}>
                {item.pickup} → {item.destination}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 4 }}>
                {item.customer?.name || '—'} · {item.driver?.name || 'Unassigned'} · ₹{item.estimatedFare}
              </Text>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
