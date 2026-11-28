import {
  registerLifecycleListeners,
  setBadge,
  updateEnabledRulesets,
} from '../shared/browser-api';
import {
  ExtensionSettings,
  loadSettings,
  shouldBlockNetwork,
  subscribeSettings,
} from '../shared/settings';

export const FEED_BLOCK_RULESET_ID = 'feed_block_rules';

export async function syncNetworkBlocking(settings: ExtensionSettings): Promise<void> {
  if (shouldBlockNetwork(settings)) {
    await updateEnabledRulesets({ enableRulesetIds: [FEED_BLOCK_RULESET_ID] });
  } else {
    await updateEnabledRulesets({ disableRulesetIds: [FEED_BLOCK_RULESET_ID] });
  }
}

export async function syncActionBadge(settings: ExtensionSettings): Promise<void> {
  if (settings.mode === 'full-block') {
    await setBadge('BLK', '#0a66c2');
  } else if (settings.mode === 'per-post') {
    await setBadge('GATE', '#0f766e');
  } else {
    await setBadge('OFF', '#64748b');
  }
}

export async function syncAllFromStorage(): Promise<ExtensionSettings> {
  const settings = await loadSettings();
  await Promise.all([syncNetworkBlocking(settings), syncActionBadge(settings)]);
  return settings;
}

export function initBackground(): void {
  registerLifecycleListeners(() => {
    void syncAllFromStorage();
  });

  subscribeSettings((next) => {
    void syncNetworkBlocking(next);
    void syncActionBadge(next);
  });

  void syncAllFromStorage();
}

const runtimeId =
  (globalThis as { browser?: { runtime?: { id?: string } } }).browser?.runtime?.id ??
  (globalThis as { chrome?: { runtime?: { id?: string } } }).chrome?.runtime?.id;

if (runtimeId) {
  initBackground();
}
