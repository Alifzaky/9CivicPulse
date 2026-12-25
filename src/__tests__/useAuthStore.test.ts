import { useAuthStore } from '../store/useAuthStore';

describe('auth profile role', () => {
  beforeEach(() => {
    useAuthStore.getState().signOutState();
  });

  it('defaults authenticated users to warga and preserves loaded role on token refresh', () => {
    const initialSession = {
      access_token: 'access-1',
      refresh_token: 'refresh-1',
      user: {
        id: 'user-1',
        email: 'user@example.id',
        is_demo: false,
      },
    };

    useAuthStore.getState().setSession(initialSession);
    expect(useAuthStore.getState().user?.role).toBe('warga');

    useAuthStore.getState().setUserRole('user-1', 'petugas');
    useAuthStore.getState().setSession({
      ...initialSession,
      access_token: 'access-2',
    });

    expect(useAuthStore.getState().user?.role).toBe('petugas');
    expect(useAuthStore.getState().session?.user.role).toBe('petugas');
  });

  it('keeps demo users as warga and ignores a role result for a different user', () => {
    useAuthStore.getState().enterDemoMode();
    expect(useAuthStore.getState().user?.role).toBe('warga');

    useAuthStore.getState().setSession({
      access_token: 'access-1',
      refresh_token: 'refresh-1',
      user: {
        id: 'user-1',
        email: 'user@example.id',
        is_demo: false,
      },
    });
    useAuthStore.getState().setUserRole('another-user', 'petugas');

    expect(useAuthStore.getState().user?.role).toBe('warga');
  });
});
