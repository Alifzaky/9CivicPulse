export type ProfileRole = 'warga' | 'petugas';

export interface AuthUser {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  is_demo: boolean;
  role: ProfileRole;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  user: Omit<AuthUser, 'role'> & { role?: ProfileRole };
}

export type AuthMode = 'masuk' | 'daftar';
