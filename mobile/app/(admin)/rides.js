import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ChipSelect,
  EmptyState,
  ErrorBanner,
  Field,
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
import { colors, fonts, radii, spacing } from '../../src/theme.js';

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'REQUESTED', label: 'Requested' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'DRIVER_ARRIVING', label: 'Arriving' },
  { value: 'STARTED', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export default function AdminRidesScreen() {
  const { logout } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState('');
  const [customer, setCustomer] = useState('');
  const [driver, setDriver] = useState('');
  const [date, setDate] = useState('');
  const [showMore, setShowMore] = useState(false);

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
  const activeExtra = [customer, driver, date].filter(Boolean).length;

  return (
    <Screen>
      <ScreenHeader
        title="All rides"
        eyebrow="Admin"
        subtitle="Filter by status, people, or date."
        right={<LogoutLink onPress={logout} />}
      />

      <ChipSelect options={STATUS_OPTIONS} value={status} onChange={setStatus} />

      <Pressable style={styles.moreToggle} onPress={() => setShowMore((v) => !v)}>
        <Ionicons name="options-outline" size={16} color={colors.ink} />
        <Text style={styles.moreText}>
          More filters{activeExtra ? ` · ${activeExtra} active` : ''}
        </Text>
        <Ionicons
          name={showMore ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={colors.muted}
        />
      </Pressable>

      {showMore ? (
        <View style={styles.filterPanel}>
          <Field
            label="Customer"
            icon="person-outline"
            value={customer}
            onChangeText={setCustomer}
            autoCapitalize="none"
            placeholder="Name or email"
          />
          <Field
            label="Driver"
            icon="car-sport-outline"
            value={driver}
            onChangeText={setDriver}
            autoCapitalize="none"
            placeholder="Name or email"
          />
          <Field
            label="Date"
            icon="calendar-outline"
            value={date}
            onChangeText={setDate}
            autoCapitalize="none"
            placeholder="YYYY-MM-DD"
          />
        </View>
      ) : null}

      <ErrorBanner
        message={query.isError ? formatApiErrorMessage(query.error) : ''}
        onRetry={() => query.refetch()}
      />

      {query.isLoading ? (
        <View style={{ marginTop: spacing.md }}>
          <Skeleton height={150} />
          <Skeleton height={150} />
        </View>
      ) : (
        <FlatList
          style={{ marginTop: spacing.md }}
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xxl }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={query.isFetching && !query.isLoading}
              onRefresh={() => {
                setPage(1);
                query.refetch();
              }}
              tintColor={colors.ink}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No rides match"
              message="Try clearing one or more filters."
            />
          }
          ListFooterComponent={<Pagination page={page} totalPages={totalPages} onChange={setPage} />}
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

const styles = StyleSheet.create({
  moreToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.md,
    alignSelf: 'flex-start',
  },
  moreText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink },
  filterPanel: {
    marginTop: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    paddingBottom: spacing.xs,
  },
});
