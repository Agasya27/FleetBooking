import React, { useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LogoutLink,
  RouteLine,
  Screen,
  ScreenHeader,
  Skeleton,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, fonts, radii, spacing } from '../../src/theme.js';

export default function AvailableRidesScreen() {
  const { logout, user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [acceptingId, setAcceptingId] = useState(null);
  const [error, setError] = useState('');

  const query = useQuery({
    queryKey: ['rides', 'available'],
    queryFn: () => ridesApi.list({ scope: 'available', page: 1, limit: 20 }),
    refetchInterval: 5000,
  });
  const items = query.data?.items || [];

  const acceptMutation = useMutation({
    mutationFn: (id) => ridesApi.accept(id),
    onMutate: (id) => {
      setAcceptingId(id);
      setError('');
    },
    onSuccess: async (ride) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ['rides'] });
      router.push(`/ride/${ride.id}`);
    },
    onError: (err) => {
      setError(formatApiErrorMessage(err));
      Alert.alert('Could not accept', formatApiErrorMessage(err));
    },
    onSettled: () => setAcceptingId(null),
  });

  return (
    <Screen>
      <ScreenHeader
        title="Available"
        subtitle={`Hi ${user?.name?.split(' ')[0] || 'driver'} — pick an open request.`}
        right={<LogoutLink onPress={logout} />}
      />

      <View style={styles.liveRow}>
        <View style={styles.liveDot} />
        <Text style={styles.liveText}>
          Live · {items.length} open {items.length === 1 ? 'request' : 'requests'} · refreshes every 5s
        </Text>
      </View>

      <ErrorBanner
        message={error || (query.isError ? formatApiErrorMessage(query.error) : '')}
        onRetry={() => query.refetch()}
      />

      {query.isLoading ? (
        <>
          <Skeleton height={220} />
          <Skeleton height={220} />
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
              icon="radio-outline"
              title="No open requests"
              message="New customer requests will appear here automatically."
            />
          }
          renderItem={({ item }) => (
            <Card>
              <View style={styles.cardTop}>
                <View style={styles.idPill}>
                  <Text style={styles.idText}>#{item.id.slice(-8)}</Text>
                </View>
                <Text style={styles.fare}>₹{item.estimatedFare}</Text>
              </View>
              <RouteLine pickup={item.pickup} destination={item.destination} />
              <Text style={styles.meta}>
                {item.customer?.name || 'Customer'} ·{' '}
                {new Date(item.requestedAt).toLocaleString()}
              </Text>
              <Button
                title="Accept ride"
                icon="checkmark"
                onPress={() => acceptMutation.mutate(item.id)}
                loading={acceptingId === item.id}
                disabled={!!acceptingId}
              />
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  liveText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  idPill: {
    backgroundColor: colors.canvas,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  idText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.muted },
  fare: { fontFamily: fonts.display, fontSize: 22, color: colors.ink, letterSpacing: -0.6 },
  meta: {
    fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 13,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
});
