import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext.js';
import { onSessionExpired } from '../../shared/sessionEvents.js';

/**
 * Keeps navigation + query cache in sync with auth state.
 */
export function AuthEffects() {
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) {
      queryClient.clear();
    }
  }, [user, queryClient]);

  useEffect(() => {
    return onSessionExpired(() => {
      queryClient.clear();
      router.replace('/login');
    });
  }, [queryClient, router]);

  return null;
}
