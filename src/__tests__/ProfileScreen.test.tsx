import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ProfileScreen } from '../screens/ProfileScreen';
import { useThemeStore } from '../store/useThemeStore';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../services/supabase', () => ({
  supabase: null,
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) =>
      ReactActual.createElement(View, props, children),
  };
});

describe('ProfileScreen theme selector', () => {
  beforeEach(() => {
    useThemeStore.setState({ mode: 'dark', isHydrated: true });
  });

  it(
    'menampilkan pilihan tema Gelap dan Terang serta mengganti ke Light Mode saat dipilih',
    async () => {
      const { getByText, getByLabelText } = await render(<ProfileScreen />);

      expect(getByText('Tema Tampilan')).toBeTruthy();
      expect(
        getByText('Mode Gelap aktif untuk kenyamanan malam')
      ).toBeTruthy();

      fireEvent.press(getByLabelText('Tema Terang'));

      await waitFor(() => {
        expect(useThemeStore.getState().mode).toBe('light');
        expect(
          getByText('Mode Terang aktif untuk keterbacaan luar ruang')
        ).toBeTruthy();
      });

      fireEvent.press(getByLabelText('Tema Gelap'));

      await waitFor(() => {
        expect(useThemeStore.getState().mode).toBe('dark');
      });
    },
    15000
  );
});
