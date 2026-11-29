import { beforeEach, describe, expect, it, vi } from 'vitest';
import { syncActionBadge, syncAllFromStorage } from '../../src/background/index';
import { DEFAULT_SETTINGS, STORAGE_KEY } from '../../src/shared/settings';

describe('background badge sync worker', () => {
  const setBadgeText = vi.fn().mockResolvedValue(undefined);
  const setBadgeBackgroundColor = vi.fn().mockResolvedValue(undefined);
  const setBadgeTextColor = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: {
        sync: {
          get: async (key: string) => ({
            [key]: { ...DEFAULT_SETTINGS, mode: 'per-post' },
          }),
        },
      },
      action: { setBadgeText, setBadgeBackgroundColor, setBadgeTextColor },
    };
  });

  it('updates action badge for full-block, per-post, and off modes', async () => {
    await syncActionBadge({ ...DEFAULT_SETTINGS, mode: 'full-block' });
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'BLK' });

    await syncActionBadge({ ...DEFAULT_SETTINGS, mode: 'per-post' });
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'HIDE' });

    await syncActionBadge({ ...DEFAULT_SETTINGS, mode: 'off' });
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'OFF' });
  });

  it('loads settings from storage and syncs the badge', async () => {
    const loaded = await syncAllFromStorage();
    expect(loaded.mode).toBe('per-post');
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'HIDE' });
    expect(STORAGE_KEY).toBe('sls_settings');
  });
});
