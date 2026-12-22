import React, { useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Screen,
  Skeleton,
  Subtitle,
  Title,
} from '../../src/components/ui.js';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { ridesApi } from '../../src/features/rides/api/ridesApi.js';
import { formatApiErrorMessage } from '../../src/shared/ApiError.js';
import { colors, spacing } from '../../src/theme.js';

export default function AvailableRidesScreen() {
  const { logout, user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [acceptingId, setAcceptingId] = useState(null);
  const [error, setError] = useState('');

  const query = useQuery({
    queryKey: ['rides', 'available'],
    queryFn: () => ridesApi.list({ scope: 'available' }),
    refetchInterval: 5000,
  });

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
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Title>Available</Title>
          <Subtitle>Hi {user?.name?.split(' ')[0]} — tap Accept on an open request.</Subtitle>
        </View>
        <Text style={{ color: colors.accent, fontWeight: '700', marginTop: 8 }} onPress={logout}>
          Log out
        </Text>
      </View>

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
          data={query.data || []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: spacing.xl }}
          refreshControl={
            <RefreshControl refreshing={query.isFetching} onRefresh={query.refetch} tintColor={colors.accent} />
          }
          ListEmptyComponent={
            <EmptyState title="No open requests" message="New customer requests will show up here." />
          }
          renderItem={({ item }) => (
            <Card>
              <Text style={{ fontWeight: '700', fontSize: 16, color: colors.ink }}>
                {item.pickup} → {item.destination}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 4 }}>
                {item.customer?.name || 'Customer'} · ₹{item.estimatedFare}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 2, marginBottom: spacing.md }}>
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
