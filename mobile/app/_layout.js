import 'react-native-gesture-handler';
import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/features/auth/AuthContext.js';
import { AuthEffects } from '../src/features/auth/AuthEffects.js';
import { FontProvider } from '../src/components/FontProvider.js';
import { colors, fonts } from '../src/theme.js';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5000,
    },
  },
});

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <FontProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <AuthEffects />
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.canvas },
                headerShadowVisible: false,
                headerTintColor: colors.ink,
                headerTitleStyle: { fontFamily: fonts.displaySemi, fontSize: 18 },
                contentStyle: { backgroundColor: colors.canvas },
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="login" options={{ headerShown: false }} />
              <Stack.Screen name="(customer)" options={{ headerShown: false }} />
              <Stack.Screen name="(driver)" options={{ headerShown: false }} />
              <Stack.Screen name="(admin)" options={{ headerShown: false }} />
              <Stack.Screen name="ride/[id]" options={{ title: 'Ride details', headerBackTitle: 'Back' }} />
            </Stack>
          </AuthProvider>
        </QueryClientProvider>
      </FontProvider>
    </SafeAreaProvider>
  );
}
