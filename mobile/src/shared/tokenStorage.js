import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'fleetbook_access_token';
const USER_KEY = 'fleetbook_user';

const memory = { token: null, user: null };

async function setItem(key, value) {
  if (Platform.OS === 'web') {
    memory[key === TOKEN_KEY ? 'token' : 'user'] = value;
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      /* ignore */
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key) {
  if (Platform.OS === 'web') {
    try {
      return globalThis.localStorage?.getItem(key) ?? memory[key === TOKEN_KEY ? 'token' : 'user'];
    } catch {
      return memory[key === TOKEN_KEY ? 'token' : 'user'];
    }
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key) {
  if (Platform.OS === 'web') {
    memory[key === TOKEN_KEY ? 'token' : 'user'] = null;
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      /* ignore */
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveSession(token, user) {
  await setItem(TOKEN_KEY, token);
  await setItem(USER_KEY, JSON.stringify(user));
}

export async function getAccessToken() {
  return getItem(TOKEN_KEY);
}

export async function getStoredUser() {
  const raw = await getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function clearSession() {
  await deleteItem(TOKEN_KEY);
  await deleteItem(USER_KEY);
}
