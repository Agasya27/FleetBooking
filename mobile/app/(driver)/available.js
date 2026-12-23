import React, { useState } from 'react';
import { Alert, FlatList, RefreshControl, Text } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LogoutLink,
  Screen,
  ScreenHeader,
  Skeleton,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, fonts, spacing } from '../../src/theme.js';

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

      <ErrorBanner
        message={error || (query.isError ? formatApiErrorMessage(query.error) : '')}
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
              onRefresh={query.refetch}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No open requests"
              message="New customer requests will appear here automatically."
            />
          }
          renderItem={({ item }) => (
            <Card>
              <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted, marginBottom: 6, fontSize: 12 }}>
                Booking #{item.id.slice(-8)}
              </Text>
              <Text style={{ fontFamily: fonts.displaySemi, fontSize: 17, color: colors.ink, lineHeight: 24 }}>
                {item.pickup}
                <Text style={{ color: colors.mutedSoft, fontFamily: fonts.body }}>  →  </Text>
                {item.destination}
              </Text>
              <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 8, marginBottom: spacing.md }}>
                {item.customer?.name || 'Customer'} · ₹{item.estimatedFare} ·{' '}
                {new Date(item.requestedAt).toLocaleString()}
              </Text>
              <Button
                title="Accept ride"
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
