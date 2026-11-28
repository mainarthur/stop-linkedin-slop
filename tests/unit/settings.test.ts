import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  shouldBlockNetwork,
  shouldGateNotifications,
} from '../../src/shared/settings';

describe('settings normalization and predicates', () => {
  it('returns safe defaults for invalid or empty storage objects', () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(
      normalizeSettings({
        mode: 'invalid-mode',
        hideNews: 'yes',
        networkBlocking: 123,
      })
    ).toEqual(DEFAULT_SETTINGS);
  });

  it('computes shouldBlockNetwork accurately', () => {
    expect(shouldBlockNetwork({ ...DEFAULT_SETTINGS, mode: 'full-block', networkBlocking: true })).toBe(
      true
    );
    expect(
      shouldBlockNetwork({ ...DEFAULT_SETTINGS, mode: 'full-block', networkBlocking: false })
    ).toBe(false);
    expect(shouldBlockNetwork({ ...DEFAULT_SETTINGS, mode: 'per-post', networkBlocking: true })).toBe(
      false
    );
    expect(shouldBlockNetwork({ ...DEFAULT_SETTINGS, mode: 'off', networkBlocking: true })).toBe(
      false
    );
  });

  it('computes shouldGateNotifications accurately across modes', () => {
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
        mode: 'per-post',
        gateNotificationsInPerPost: false,
      })
    ).toBe(false);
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
