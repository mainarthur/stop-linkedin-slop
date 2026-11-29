import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  loadSettings,
  normalizeSettings,
  saveSettings,
  shouldHideNotifications,
} from '../../src/shared/settings';

describe('settings normalization and notification hiding helper', () => {
  it('returns safe defaults for invalid or empty storage objects', () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(
      normalizeSettings({
        mode: 'invalid-mode',
        hideNews: 'yes',
        hidePuzzles: 123,
      })
    ).toEqual(DEFAULT_SETTINGS);
  });

  it('migrates whitelist-only mode cleanly to per-post and preserves boolean toggles', () => {
    const migrated = normalizeSettings({
      mode: 'whitelist-only',
      language: 'zh_CN',
      hideNotificationsInPerPost: false,
      hideNotificationsInFullBlock: true,
      hideAuthorNames: true,
      hideNews: false,
      hidePuzzles: true,
      hideSidebarRecommendations: false,
      whitelist: [{ id: 'in/alice', label: 'in/alice', kind: 'slug' }],
    });
    expect(migrated).toEqual({
      mode: 'per-post',
      language: 'zh-CN',
      hideNotificationsInPerPost: false,
      hideNotificationsInFullBlock: true,
      hideAuthorNames: true,
      hideNews: false,
      hidePuzzles: true,
      hideSidebarRecommendations: false,
      whitelist: [{ id: 'in/alice', label: 'in/alice', kind: 'slug' }],
    });

    expect(normalizeSettings({ language: 'invalid-lang' }).language).toBe('auto');
  });

  it('computes notification hiding per mode', () => {
    expect(
      shouldHideNotifications({
        ...DEFAULT_SETTINGS,
        mode: 'per-post',
        hideNotificationsInPerPost: true,
      })
    ).toBe(true);
    expect(
      shouldHideNotifications({
        ...DEFAULT_SETTINGS,
        mode: 'full-block',
        hideNotificationsInFullBlock: false,
      })
    ).toBe(false);
    expect(
      shouldHideNotifications({
        ...DEFAULT_SETTINGS,
        mode: 'full-block',
        hideNotificationsInFullBlock: true,
      })
    ).toBe(true);
    expect(shouldHideNotifications({ ...DEFAULT_SETTINGS, mode: 'off' })).toBe(false);
  });

  it('falls back cleanly to storage.local without split-brain when storage.sync quota fails and serializes concurrent writes', async () => {
    const localStore: Record<string, unknown> = {
      [STORAGE_KEY]: { ...DEFAULT_SETTINGS, mode: 'full-block', _updatedAt: 100 },
    };
    const syncStore: Record<string, unknown> = {
      [STORAGE_KEY]: { ...DEFAULT_SETTINGS, mode: 'full-block', _updatedAt: 100 },
    };

    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: {
        local: {
          get: async (key: string) => ({ [key]: localStore[key] }),
          set: async (payload: Record<string, unknown>) => {
            Object.assign(localStore, payload);
          },
        },
        sync: {
          get: async (key: string) => ({ [key]: syncStore[key] }),
          set: async () => {
            throw new Error('QUOTA_BYTES_PER_ITEM quota exceeded');
          },
        },
      },
    };

    await Promise.all([
      saveSettings({ mode: 'per-post' }),
      saveSettings({ hideAuthorNames: true }),
    ]);

    const loaded = await loadSettings();
    expect(loaded.mode).toBe('per-post');
    expect(loaded.hideAuthorNames).toBe(true);
  });
});
