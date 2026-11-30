import { beforeEach, describe, expect, it } from 'vitest';
import { parseBackupJson, serializeBackupJson } from '../../src/shared/backup';
import { DEFAULT_SETTINGS } from '../../src/shared/settings';
import {
  STATS_STORAGE_KEY,
  createDefaultStats,
  getFullBlockDays,
  getLocalDateKey,
  loadStats,
  recordHiddenPosts,
  resetStats,
  syncStatsForMode,
} from '../../src/shared/stats';

describe('local stats and JSON backup', () => {
  let localStore: Record<string, unknown>;

  beforeEach(() => {
    localStore = {};
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: {
        local: {
          get: async (key: string) => ({ [key]: localStore[key] }),
          set: async (payload: Record<string, unknown>) => {
            Object.assign(localStore, payload);
          },
        },
        onChanged: {
          addListener: () => {},
          removeListener: () => {},
        },
      },
    };
  });

  it('tracks active days streak across full-block and per-post and clears fullBlockStartedAt when off', async () => {
    const day0 = new Date(2026, 10, 25, 10, 0, 0).getTime();
    const day3 = new Date(2026, 10, 28, 12, 0, 0).getTime();

    const started = await syncStatsForMode('full-block', day0);
    expect(started.fullBlockStartedAt).toBe(day0);
    expect(getFullBlockDays(started, day0)).toBe(0);
    expect(getFullBlockDays(started, day3)).toBe(3);

    // Switching between full-block and per-post preserves original streak timestamp
    const preserved = await syncStatsForMode('per-post', day3);
    expect(preserved.fullBlockStartedAt).toBe(day0);

    // Switching to off clears fullBlockStartedAt
    const switchedOff = await syncStatsForMode('off', day3);
    expect(switchedOff.fullBlockStartedAt).toBeNull();
  });

  it('records hidden posts with date rollover and resets cleanly', async () => {
    const day1 = new Date(2026, 10, 28, 9, 0, 0).getTime();
    const day2 = new Date(2026, 10, 29, 9, 0, 0).getTime();

    const s1 = await recordHiddenPosts(4, day1);
    expect(s1.hiddenPostsTotal).toBe(4);
    expect(s1.hiddenPostsToday).toBe(4);
    expect(s1.todayDate).toBe(getLocalDateKey(day1));

    const s2 = await recordHiddenPosts(3, day2);
    expect(s2.hiddenPostsTotal).toBe(7);
    expect(s2.hiddenPostsToday).toBe(3);
    expect(s2.todayDate).toBe(getLocalDateKey(day2));

    // Non-positive delta is ignored
    const s3 = await recordHiddenPosts(0, day2);
    expect(s3.hiddenPostsTotal).toBe(7);

    const reset = await resetStats('full-block', day2);
    expect(reset.hiddenPostsTotal).toBe(0);
    expect(reset.hiddenPostsToday).toBe(0);
    expect(reset.fullBlockStartedAt).toBe(day2);
    expect((await loadStats(day2)).fullBlockStartedAt).toBe(day2);
    expect(STATS_STORAGE_KEY).toBe('sls_stats');
  });

  it('serializes and parses backup payloads and bare settings while rejecting invalid JSON', () => {
    const now = new Date(2026, 10, 29, 12, 0, 0).getTime();
    const stats = {
      ...createDefaultStats(now),
      fullBlockStartedAt: now - 2 * 86_400_000,
      hiddenPostsTotal: 15,
      hiddenPostsToday: 5,
    };
    const settings = {
      ...DEFAULT_SETTINGS,
      mode: 'per-post' as const,
      whitelist: [{ id: 'in/alice', label: 'Alice', kind: 'slug' as const }],
    };

    const json = serializeBackupJson(settings, stats, now);
    const parsed = parseBackupJson(json, now);
    expect(parsed).not.toBeNull();
    expect(parsed?.settings).toEqual(settings);
    expect(parsed?.stats?.hiddenPostsTotal).toBe(15);

    // Bare settings object without envelope is accepted
    const bare = parseBackupJson(
      JSON.stringify({
        mode: 'off',
        hideNews: false,
        hideNotificationsInPerPost: false,
        hideNotificationsInFullBlock: true,
      }),
      now
    );
    expect(bare?.settings.mode).toBe('off');
    expect(bare?.settings.hideNews).toBe(false);
    expect(bare?.settings.hideNotificationsInPerPost).toBe(false);
    expect(bare?.settings.hideNotificationsInFullBlock).toBe(true);
    expect(bare?.stats).toBeUndefined();

    // Invalid or unrelated payloads are rejected
    expect(parseBackupJson('not json', now)).toBeNull();
    expect(parseBackupJson('[]', now)).toBeNull();
    expect(parseBackupJson('{"foo": "bar"}', now)).toBeNull();
    expect(parseBackupJson('{"settings": "bad"}', now)).toBeNull();
  });
});
