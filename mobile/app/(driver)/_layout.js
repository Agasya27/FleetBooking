import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/features/auth/AuthContext.js';
import { useTabScreenOptions } from '../../src/components/tabBarOptions.js';
import { colors } from '../../src/theme.js';

export default function DriverLayout() {
  const tabOptions = useTabScreenOptions();
  const { user, booting } = useAuth();

  if (booting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }
  if (!user) return <Redirect href="/login" />;
  if (user.role !== 'DRIVER') return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={tabOptions}
    >
      <Tabs.Screen
        name="available"
        options={{
          title: 'Available',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="radio-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="assigned"
        options={{
          title: 'My rides',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="car-sport-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
