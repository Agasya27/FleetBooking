import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { LinearishBrand } from '../src/components/BrandHeader.js';
import { Button, ErrorBanner, Field, Screen, Subtitle, Title } from '../src/components/ui.js';
import { useAuth } from '../src/features/auth/AuthContext.js';
import { formatApiErrorMessage } from '../src/shared/ApiError.js';
import { colors, spacing } from '../src/theme.js';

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
    <Screen style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <LinearishBrand />
          <Title>Sign in</Title>
          <Subtitle>Customer, driver, or admin — one app, role-aware screens.</Subtitle>

          <View style={{ height: spacing.lg }} />
          <ErrorBanner message={error} />

          <Field
            label="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            error={fieldErrors.email}
          />
          <Field
            label="Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            error={fieldErrors.password}
          />

          <Button title="Continue" onPress={onSubmit} loading={loading} disabled={loading} />

          <Text style={styles.hint}>
            Demo: customer@ / driver@ / admin@fleetbook.test — Password123!
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.xl },
  content: { paddingBottom: spacing.xl },
  hint: {
    marginTop: spacing.lg,
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
});
