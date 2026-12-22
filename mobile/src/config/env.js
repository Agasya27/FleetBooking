import { Platform } from 'react-native';

/**
 * Single place that reads environment values.
 * On a physical device, replace localhost with your PC LAN IP.
 */
function resolveApiUrl() {
  const raw = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

  if (Platform.OS === 'android' && (raw.includes('localhost') || raw.includes('127.0.0.1'))) {
    return raw.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2');
  }

  return raw.replace(/\/$/, '');
}

export const env = {
  apiUrl: resolveApiUrl(),
};
