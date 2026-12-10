import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveDefaultHost(): string {
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri && Platform.OS !== 'web') {
    const host = hostUri.split(':')[0]?.trim();
    // Jika Expo Go / dev client terhubung lewat IP LAN komputer, pakai IP yang sama untuk backend
    if (host && /^\d{1,3}(\.\d{1,3}){3}$/.test(host) && host !== '127.0.0.1') {
      return host;
    }
  }
  return Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
}

/**
 * Konfigurasi tunggal Base URL untuk memanggil Backend API FinLife.
 * Otomatis memakai IP host Metro saat dijalankan di perangkat fisik via LAN,
 * atau atur EXPO_PUBLIC_API_BASE_URL jika memakai URL khusus / tunnel.
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') ||
  `http://${resolveDefaultHost()}:3000`;
