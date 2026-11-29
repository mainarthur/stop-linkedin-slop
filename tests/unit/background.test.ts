import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearTabCssRecord,
  syncActionBadge,
  syncTabCss,
} from '../../src/background/index';
import { DEFAULT_SETTINGS } from '../../src/shared/settings';

describe('background pure-CSS injector and badge sync', () => {
  const insertCSS = vi.fn().mockResolvedValue(undefined);
  const removeCSS = vi.fn().mockResolvedValue(undefined);
  const setBadgeText = vi.fn().mockResolvedValue(undefined);
  const setBadgeBackgroundColor = vi.fn().mockResolvedValue(undefined);
  const setBadgeTextColor = vi.fn().mockResolvedValue(undefined);
  const sessionStore: Record<string, unknown> = {};

  beforeEach(() => {
    vi.clearAllMocks();
    for (const k of Object.keys(sessionStore)) delete sessionStore[k];

    (globalThis as unknown as { chrome: unknown }).chrome = {
      scripting: { insertCSS, removeCSS },
      storage: {
        session: {
          get: async (key: string) => ({ [key]: sessionStore[key] }),
          set: async (items: Record<string, unknown>) => {
            Object.assign(sessionStore, items);
          },
        },
      },
      action: { setBadgeText, setBadgeBackgroundColor, setBadgeTextColor },
    };
  });

  it('inserts USER CSS on home-feed, skips unchanged CSS unless forced, and removes CSS on route/mode changes', async () => {
    await syncTabCss(10, 'https://www.linkedin.com/feed/', DEFAULT_SETTINGS, true);
    expect(insertCSS).toHaveBeenCalledTimes(1);
    expect(insertCSS).toHaveBeenCalledWith(
      expect.objectContaining({
        target: { tabId: 10 },
        origin: 'USER',
      })
    );

    // Same URL & settings without forceReapply -> no-op
    await syncTabCss(10, 'https://www.linkedin.com/feed/', DEFAULT_SETTINGS, false);
    expect(insertCSS).toHaveBeenCalledTimes(1);

    // Reload (forceReapply=true) -> removes previous and re-inserts on fresh document
    await syncTabCss(10, 'https://www.linkedin.com/feed/', DEFAULT_SETTINGS, true);
    expect(removeCSS).toHaveBeenCalledTimes(1);
    expect(insertCSS).toHaveBeenCalledTimes(2);

    // SPA navigation to direct post (/feed/update/...) with hidePuzzles=false -> removes CSS cleanly
    await syncTabCss(
      10,
      'https://www.linkedin.com/feed/update/urn:li:activity:1/',
      { ...DEFAULT_SETTINGS, hidePuzzles: false },
      false
    );
    expect(removeCSS).toHaveBeenCalledTimes(2);
    expect(insertCSS).toHaveBeenCalledTimes(2);

    await clearTabCssRecord(10);
  });

  it('ignores non-LinkedIn URLs', async () => {
    await syncTabCss(20, 'https://example.com/', DEFAULT_SETTINGS, true);
    expect(insertCSS).not.toHaveBeenCalled();
  });

  it('updates action badge for each pure-CSS mode', async () => {
    await syncActionBadge({ ...DEFAULT_SETTINGS, mode: 'full-block' });
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'BLK' });

    await syncActionBadge({ ...DEFAULT_SETTINGS, mode: 'whitelist-only' });
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'WL' });

    await syncActionBadge({ ...DEFAULT_SETTINGS, mode: 'off' });
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'OFF' });
  });
});
