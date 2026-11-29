import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  shouldGateNotifications,
} from '../../src/shared/settings';

describe('settings normalization and notification gate helper', () => {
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
      gateNotificationsInPerPost: false,
      gateNotificationsInFullBlock: true,
      hideAuthorNames: true,
      hideNews: false,
      hidePuzzles: true,
      hideSidebarRecommendations: false,
      whitelist: [{ id: 'in/alice', label: 'in/alice', kind: 'slug' }],
    });
    expect(migrated).toEqual({
      mode: 'per-post',
      gateNotificationsInPerPost: false,
      gateNotificationsInFullBlock: true,
      hideAuthorNames: true,
      hideNews: false,
      hidePuzzles: true,
      hideSidebarRecommendations: false,
      whitelist: [{ id: 'in/alice', label: 'in/alice', kind: 'slug' }],
    });
  });

  it('computes notification gating per mode', () => {
    expect(
      shouldGateNotifications({
        ...DEFAULT_SETTINGS,
        mode: 'per-post',
        gateNotificationsInPerPost: true,
      })
    ).toBe(true);
    expect(
      shouldGateNotifications({
        ...DEFAULT_SETTINGS,
        mode: 'full-block',
        gateNotificationsInFullBlock: false,
      })
    ).toBe(false);
    expect(
      shouldGateNotifications({
        ...DEFAULT_SETTINGS,
        mode: 'full-block',
        gateNotificationsInFullBlock: true,
      })
    ).toBe(true);
    expect(shouldGateNotifications({ ...DEFAULT_SETTINGS, mode: 'off' })).toBe(false);
  });
});
