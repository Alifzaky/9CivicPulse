import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env';
import { secureStorageAdapter } from './secureStorage';

export const supabase: SupabaseClient | null = env.isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        storage: secureStorageAdapter,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Konfigurasi Supabase belum tersedia. Periksa berkas .env atau gunakan Mode Demo/Offline.'
    );
  }
  return supabase;
}
