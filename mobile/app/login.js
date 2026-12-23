import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { LinearishBrand } from '../src/components/BrandHeader.js';
import { Button, ErrorBanner, Field, Screen } from '../src/components/ui.js';
import { useAuth } from '../src/features/auth/AuthContext.js';
import { formatApiErrorMessage } from '../src/shared/ApiError.js';
import { colors, fonts, radii, spacing } from '../src/theme.js';

const DEMO_ACCOUNTS = [
  { role: 'Customer', icon: 'person-outline', email: 'customer@fleetbook.test' },
  { role: 'Driver', icon: 'car-sport-outline', email: 'driver@fleetbook.test' },
  { role: 'Admin', icon: 'shield-checkmark-outline', email: 'admin@fleetbook.test' },
];

export default function LoginScreen() {
  const { login, user, booting } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('customer@fleetbook.test');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  if (!booting && user) {
    return <Redirect href="/" />;
  }

  async function onSubmit() {
    const next = {};
    if (!email.trim()) next.email = 'Email is required';
    if (!password) next.password = 'Password is required';
    setFieldErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    setError('');
    try {
      const loggedIn = await login(email.trim(), password);
      if (loggedIn.role === 'DRIVER') router.replace('/(driver)/available');
      else if (loggedIn.role === 'ADMIN') router.replace('/(admin)/metrics');
      else router.replace('/(customer)/book');
    } catch (err) {
      setError(formatApiErrorMessage(err, 'Login failed'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LinearishBrand />

          <Text style={styles.heading}>Welcome back</Text>
          <Text style={styles.sub}>Sign in — we'll open the right workspace for your role.</Text>

          <View style={{ height: spacing.lg }} />
          <ErrorBanner message={error} />

          <Field
            label="Email"
            icon="mail-outline"
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            error={fieldErrors.email}
            placeholder="you@company.com"
          />
          <Field
            label="Password"
            icon="lock-closed-outline"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            error={fieldErrors.password}
            placeholder="Your password"
          />

          <Button
            title="Sign in"
            icon="arrow-forward"
            onPress={onSubmit}
            loading={loading}
            disabled={loading}
          />

          <Text style={styles.demoTitle}>Quick demo accounts</Text>
          <View style={styles.demoRow}>
            {DEMO_ACCOUNTS.map((acc) => {
              const active = email === acc.email;
              return (
                <Pressable
                  key={acc.role}
                  onPress={() => {
                    setEmail(acc.email);
                    setPassword('Password123!');
                    setError('');
                  }}
                  style={[styles.demoCard, active && styles.demoCardActive]}
                >
                  <Ionicons
                    name={acc.icon}
                    size={20}
                    color={active ? colors.lime : colors.ink}
                  />
                  <Text style={[styles.demoRole, active && { color: colors.white }]}>
                    {acc.role}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xxl },
  heading: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: colors.ink,
    letterSpacing: -0.8,
  },
  sub: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.muted,
    marginTop: 4,
    lineHeight: 22,
  },
  demoTitle: {
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  demoRow: { flexDirection: 'row', gap: spacing.sm },
  demoCard: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  demoCardActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  demoRole: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink },
});
