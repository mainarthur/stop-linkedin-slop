import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, normalizeSettings } from '../../src/shared/settings';

describe('settings normalization', () => {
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

  it('migrates legacy per-post mode cleanly to whitelist-only', () => {
    const migrated = normalizeSettings({
      mode: 'per-post',
      hideNews: false,
      hidePuzzles: true,
      hideSidebarRecommendations: false,
      whitelist: [{ id: 'in/alice', label: 'in/alice', kind: 'slug' }],
    });
    expect(migrated).toEqual({
      mode: 'whitelist-only',
      hideNews: false,
      hidePuzzles: true,
      hideSidebarRecommendations: false,
      whitelist: [{ id: 'in/alice', label: 'in/alice', kind: 'slug' }],
    });
  });
});
