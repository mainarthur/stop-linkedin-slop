import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FEED_BLOCK_RULESET_ID,
  syncActionBadge,
  syncNetworkBlocking,
} from '../../src/background/index';
import { DEFAULT_SETTINGS } from '../../src/shared/settings';

describe('background DNR ruleset and badge sync', () => {
  const updateEnabledRulesets = vi.fn().mockResolvedValue(undefined);
  const setBadgeText = vi.fn().mockResolvedValue(undefined);
  const setBadgeBackgroundColor = vi.fn().mockResolvedValue(undefined);
  const setBadgeTextColor = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as unknown as { chrome: unknown }).chrome = {
      declarativeNetRequest: { updateEnabledRulesets },
      action: { setBadgeText, setBadgeBackgroundColor, setBadgeTextColor },
    };
  });

  it('enables feed_block_rules only in full-block with networkBlocking enabled', async () => {
    await syncNetworkBlocking({
      ...DEFAULT_SETTINGS,
      mode: 'full-block',
      networkBlocking: true,
    });
    expect(updateEnabledRulesets).toHaveBeenCalledWith({
      enableRulesetIds: [FEED_BLOCK_RULESET_ID],
    });

    await syncNetworkBlocking({
      ...DEFAULT_SETTINGS,
      mode: 'full-block',
      networkBlocking: false,
    });
    expect(updateEnabledRulesets).toHaveBeenLastCalledWith({
      disableRulesetIds: [FEED_BLOCK_RULESET_ID],
    });

    await syncNetworkBlocking({
      ...DEFAULT_SETTINGS,
      mode: 'per-post',
      networkBlocking: true,
    });
    expect(updateEnabledRulesets).toHaveBeenLastCalledWith({
      disableRulesetIds: [FEED_BLOCK_RULESET_ID],
    });

    await syncNetworkBlocking({
      ...DEFAULT_SETTINGS,
      mode: 'off',
      networkBlocking: true,
    });
    expect(updateEnabledRulesets).toHaveBeenLastCalledWith({
      disableRulesetIds: [FEED_BLOCK_RULESET_ID],
    });
  });

  it('updates action badge for each mode', async () => {
    await syncActionBadge({ ...DEFAULT_SETTINGS, mode: 'full-block' });
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'BLK' });

    await syncActionBadge({ ...DEFAULT_SETTINGS, mode: 'per-post' });
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'GATE' });

    await syncActionBadge({ ...DEFAULT_SETTINGS, mode: 'off' });
    expect(setBadgeText).toHaveBeenCalledWith({ text: 'OFF' });
  });
});
