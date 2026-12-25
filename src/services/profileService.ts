import type { ProfileRole } from '../types/auth';
import { supabase } from './supabase';

export async function fetchProfileRole(userId: string): Promise<ProfileRole> {
  if (!supabase) return 'warga';

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data || data.role !== 'petugas') {
      return 'warga';
    }

    return 'petugas';
  } catch {
    return 'warga';
  }
}
