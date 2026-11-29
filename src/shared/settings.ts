import { onStorageChanged, storageGet, storageSet } from './browser-api';
import { WhitelistEntry, normalizeWhitelist } from './whitelist';

export type BlockingMode = 'full-block' | 'per-post' | 'off';

export interface ExtensionSettings {
  mode: BlockingMode;
  gateNotificationsInPerPost: boolean;
  gateNotificationsInFullBlock: boolean;
  hideAuthorNames: boolean;
  hideNews: boolean;
  hidePuzzles: boolean;
  hideSidebarRecommendations: boolean;
  whitelist: WhitelistEntry[];
}

export const STORAGE_KEY = 'sls_settings';

export const DEFAULT_SETTINGS: ExtensionSettings = {
  mode: 'full-block',
  gateNotificationsInPerPost: true,
  gateNotificationsInFullBlock: false,
  hideAuthorNames: false,
  hideNews: true,
  hidePuzzles: true,
  hideSidebarRecommendations: true,
  whitelist: [],
};

function normalizeMode(value: unknown): BlockingMode {
  if (value === 'full-block' || value === 'per-post' || value === 'off') {
    return value;
  }
  // Migrate pure-CSS 'whitelist-only' mode cleanly back to 'per-post'.
  if (value === 'whitelist-only') {
    return 'per-post';
  }
  return DEFAULT_SETTINGS.mode;
}

export function normalizeSettings(raw: unknown): ExtensionSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS, whitelist: [] };
  }
  const obj = raw as Partial<ExtensionSettings>;
  return {
    mode: normalizeMode(obj.mode),
    gateNotificationsInPerPost:
      typeof obj.gateNotificationsInPerPost === 'boolean'
        ? obj.gateNotificationsInPerPost
        : DEFAULT_SETTINGS.gateNotificationsInPerPost,
    gateNotificationsInFullBlock:
      typeof obj.gateNotificationsInFullBlock === 'boolean'
        ? obj.gateNotificationsInFullBlock
        : DEFAULT_SETTINGS.gateNotificationsInFullBlock,
    hideAuthorNames:
      typeof obj.hideAuthorNames === 'boolean'
        ? obj.hideAuthorNames
        : DEFAULT_SETTINGS.hideAuthorNames,
    hideNews:
      typeof obj.hideNews === 'boolean' ? obj.hideNews : DEFAULT_SETTINGS.hideNews,
    hidePuzzles:
      typeof obj.hidePuzzles === 'boolean' ? obj.hidePuzzles : DEFAULT_SETTINGS.hidePuzzles,
    hideSidebarRecommendations:
      typeof obj.hideSidebarRecommendations === 'boolean'
        ? obj.hideSidebarRecommendations
        : DEFAULT_SETTINGS.hideSidebarRecommendations,
    whitelist: normalizeWhitelist(obj.whitelist),
  };
}

export async function loadSettings(): Promise<ExtensionSettings> {
  const stored = await storageGet(STORAGE_KEY);
  return normalizeSettings(stored);
}

export async function saveSettings(
  patch: Partial<ExtensionSettings>
): Promise<ExtensionSettings> {
  const current = await loadSettings();
  const next = normalizeSettings({ ...current, ...patch });
  await storageSet(STORAGE_KEY, next);
  return next;
}

export function subscribeSettings(
  callback: (settings: ExtensionSettings) => void
): () => void {
  return onStorageChanged((changes) => {
    if (STORAGE_KEY in changes) {
      callback(normalizeSettings(changes[STORAGE_KEY].newValue));
    }
  });
}

export function shouldGateNotifications(settings: ExtensionSettings): boolean {
  if (settings.mode === 'per-post') {
    return settings.gateNotificationsInPerPost;
  }
  if (settings.mode === 'full-block') {
    return settings.gateNotificationsInFullBlock;
  }
  return false;
}
