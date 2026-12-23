import { describe, expect, it, vi } from 'vitest';

const { state, check, request } = vi.hoisted(() => ({
  state: { native: true, display: 'prompt' },
  check: vi.fn(),
  request: vi.fn(),
}));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => state.native, isPluginAvailable: () => true } }));
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: check.mockImplementation(async () => ({ display: state.display })),
    requestPermissions: request,
    addListener: async () => ({}),
  },
}));

import { reminderPermissionGranted } from '@/platform/reminder';

describe('reminderPermissionGranted', () => {
  it('consulta sin pedir', async () => {
    expect(await reminderPermissionGranted()).toBe(false);
    state.display = 'granted';
    expect(await reminderPermissionGranted()).toBe(true);
    state.native = false;
    expect(await reminderPermissionGranted()).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
});
