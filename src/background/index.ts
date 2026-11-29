import {
  isExtensionRuntime,
  registerLifecycleListeners,
  setBadge,
} from '../shared/browser-api';
import { ExtensionSettings, loadSettings, subscribeSettings } from '../shared/settings';
import { syncStatsForMode } from '../shared/stats';

export async function syncActionBadge(settings: ExtensionSettings): Promise<void> {
  if (settings.mode === 'full-block') {
    await setBadge('BLK', '#0a66c2');
  } else if (settings.mode === 'per-post') {
    await setBadge('HIDE', '#057642');
  } else {
    await setBadge('OFF', '#64748b');
  }
}

export async function syncAllFromStorage(): Promise<ExtensionSettings> {
  const settings = await loadSettings();
  await Promise.all([syncActionBadge(settings), syncStatsForMode(settings.mode)]);
  return settings;
}

export function initBackground(): void {
  registerLifecycleListeners(() => {
    void syncAllFromStorage();
  });

  subscribeSettings((next) => {
    void syncActionBadge(next);
    void syncStatsForMode(next.mode);
  });

  void syncAllFromStorage();
}

if (isExtensionRuntime()) {
  initBackground();
}
