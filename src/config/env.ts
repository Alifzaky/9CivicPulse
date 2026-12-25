export interface EnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  isSupabaseConfigured: boolean;
}

const supabaseUrl =
  typeof process.env.EXPO_PUBLIC_SUPABASE_URL === 'string'
    ? process.env.EXPO_PUBLIC_SUPABASE_URL.trim()
    : '';
const supabaseAnonKey =
  typeof process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY === 'string'
    ? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY.trim()
    : '';

const isValidHttpUrl = (value: string): boolean =>
  value.startsWith('https://') || value.startsWith('http://');

export const env: EnvConfig = {
  supabaseUrl,
  supabaseAnonKey,
  isSupabaseConfigured:
    isValidHttpUrl(supabaseUrl) &&
    supabaseAnonKey.length > 0 &&
    !supabaseUrl.includes('your-project-id'),
};
