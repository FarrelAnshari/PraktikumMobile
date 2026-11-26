import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const CHUNK_SIZE = 1800;
const CHUNK_PREFIX = '__chunked__:';

function sanitizeKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9._-]/g, '_');
}

/**
 * Custom storage adapter using expo-secure-store on native (with chunking
 * to handle values larger than the 2048-byte SecureStore limit) and
 * localStorage fallback on web.
 */
const ExpoSecureStoreAdapter = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return null;
    }

    const safeKey = sanitizeKey(key);
    const value = await SecureStore.getItemAsync(safeKey);
    if (value === null) {
      return null;
    }

    if (value.startsWith(CHUNK_PREFIX)) {
      const count = Number.parseInt(value.slice(CHUNK_PREFIX.length), 10);
      if (Number.isNaN(count) || count <= 0) {
        return null;
      }

      const chunks: string[] = [];
      for (let i = 0; i < count; i += 1) {
        const chunk = await SecureStore.getItemAsync(`${safeKey}_chunk_${i}`);
        if (chunk === null) {
          return null;
        }
        chunks.push(chunk);
      }
      return chunks.join('');
    }

    return value;
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
      return;
    }

    const safeKey = sanitizeKey(key);
    await this.removeItem(key);

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(safeKey, value);
      return;
    }

    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }

    for (let i = 0; i < chunks.length; i += 1) {
      await SecureStore.setItemAsync(`${safeKey}_chunk_${i}`, chunks[i]);
    }
    await SecureStore.setItemAsync(safeKey, `${CHUNK_PREFIX}${chunks.length}`);
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
      return;
    }

    const safeKey = sanitizeKey(key);
    const existing = await SecureStore.getItemAsync(safeKey);

    if (existing && existing.startsWith(CHUNK_PREFIX)) {
      const count = Number.parseInt(existing.slice(CHUNK_PREFIX.length), 10);
      if (!Number.isNaN(count) && count > 0) {
        for (let i = 0; i < count; i += 1) {
          await SecureStore.deleteItemAsync(`${safeKey}_chunk_${i}`);
        }
      }
    }

    await SecureStore.deleteItemAsync(safeKey);
  },
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase environment variables missing. Please set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in your .env file.'
  );
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: ExpoSecureStoreAdapter,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

if (Platform.OS !== 'web' && supabase) {
  const client = supabase;
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      client.auth.startAutoRefresh();
    } else {
      client.auth.stopAutoRefresh();
    }
  });
}
