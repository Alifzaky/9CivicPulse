import * as SecureStore from 'expo-secure-store';

/**
 * Adapter SecureStore untuk persistensi sesi Supabase Auth.
 * Tidak pernah menyimpan token di AsyncStorage biasa.
 */
export const secureStorageAdapter = {
  async getItem(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // Abaikan kegagalan penulisan keystore pada lingkungan non-native
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Abaikan kegagalan penghapusan keystore
    }
  },
};
