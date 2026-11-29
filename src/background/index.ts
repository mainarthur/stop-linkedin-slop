import { registerLifecycleListeners, setBadge } from '../shared/browser-api';
import { ExtensionSettings, loadSettings, subscribeSettings } from '../shared/settings';

export async function syncActionBadge(settings: ExtensionSettings): Promise<void> {
  if (settings.mode === 'full-block') {
    await setBadge('BLK', '#0a66c2');
  } else if (settings.mode === 'per-post') {
    await setBadge('GATE', '#057642');
  } else {
    await setBadge('OFF', '#64748b');
  }
}

export async function syncAllFromStorage(): Promise<ExtensionSettings> {
  const settings = await loadSettings();
  await syncActionBadge(settings);
  return settings;
}

export function initBackground(): void {
  registerLifecycleListeners(() => {
    void syncAllFromStorage();
  });

  subscribeSettings((next) => {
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
