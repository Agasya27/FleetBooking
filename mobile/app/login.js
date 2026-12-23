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
import { Button, ErrorBanner, Field, Screen, Subtitle } from '../src/components/ui.js';
import { useAuth } from '../src/features/auth/AuthContext.js';
import { formatApiErrorMessage } from '../src/shared/ApiError.js';
import { colors, fonts, spacing } from '../src/theme.js';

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
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LinearishBrand />

          <Text style={styles.heading}>Welcome back</Text>
          <Subtitle>
            Sign in once — FleetBook opens the right workspace for your role.
          </Subtitle>

          <View style={{ height: spacing.lg }} />
          <ErrorBanner message={error} />

          <Field
            label="Email"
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
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            error={fieldErrors.password}
            placeholder="Your password"
          />

          <Button title="Continue" onPress={onSubmit} loading={loading} disabled={loading} />

          <View style={styles.hintBox}>
            <Text style={styles.hintTitle}>Demo accounts</Text>
            <Text style={styles.hint}>
              customer@ · driver@ · admin@fleetbook.test{'\n'}
              Password123!
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {},
  content: { paddingBottom: spacing.xxl },
  heading: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: colors.ink,
    letterSpacing: -0.6,
  },
  hintBox: {
    marginTop: spacing.xl,
    padding: spacing.md,
    borderRadius: 14,
    backgroundColor: colors.accentWash,
    borderWidth: 1,
    borderColor: colors.accentSoft,
  },
  hintTitle: {
    fontFamily: fonts.bodySemi,
    color: colors.accentDeep,
    marginBottom: 4,
    fontSize: 13,
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: fonts.body,
  },
});
