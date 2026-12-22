import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/features/auth/AuthContext.js';
import { colors } from '../src/theme.js';

export default function Index() {
  const { user, booting } = useAuth();

  if (booting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (!user) return <Redirect href="/login" />;
  if (user.role === 'DRIVER') return <Redirect href="/(driver)/available" />;
  if (user.role === 'ADMIN') return <Redirect href="/(admin)/metrics" />;
  return <Redirect href="/(customer)/book" />;
}
