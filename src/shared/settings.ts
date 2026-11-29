import { onStorageChanged, storageGet, storageSet } from './browser-api';
import { LanguagePreference, tryParseLocale } from './i18n/locales';
import { WhitelistEntry, normalizeWhitelist } from './whitelist';

export type BlockingMode = 'full-block' | 'per-post' | 'off';

export interface ExtensionSettings {
  mode: BlockingMode;
  language: LanguagePreference;
  hideNotificationsInPerPost: boolean;
  hideNotificationsInFullBlock: boolean;
  hideAuthorNames: boolean;
  hideNews: boolean;
  hidePuzzles: boolean;
  hideSidebarRecommendations: boolean;
  whitelist: WhitelistEntry[];
}

export const STORAGE_KEY = 'sls_settings';

export const DEFAULT_SETTINGS: ExtensionSettings = {
  mode: 'full-block',
  language: 'auto',
  hideNotificationsInPerPost: true,
  hideNotificationsInFullBlock: false,
  hideAuthorNames: false,
  hideNews: true,
  hidePuzzles: true,
  hideSidebarRecommendations: true,
  whitelist: [],
};

function normalizeLanguage(value: unknown): LanguagePreference {
  if (value === 'auto') return 'auto';
  if (typeof value === 'string') {
    return tryParseLocale(value) ?? 'auto';
  }
  return 'auto';
}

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
    language: normalizeLanguage(obj.language),
    hideNotificationsInPerPost:
      typeof obj.hideNotificationsInPerPost === 'boolean'
        ? obj.hideNotificationsInPerPost
        : DEFAULT_SETTINGS.hideNotificationsInPerPost,
    hideNotificationsInFullBlock:
      typeof obj.hideNotificationsInFullBlock === 'boolean'
        ? obj.hideNotificationsInFullBlock
        : DEFAULT_SETTINGS.hideNotificationsInFullBlock,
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

let saveQueue: Promise<unknown> = Promise.resolve();
let lastSavedTs = 0;

export async function loadSettings(): Promise<ExtensionSettings> {
  const stored = await storageGet(STORAGE_KEY);
  return normalizeSettings(stored);
}

export function saveSettings(
  patch: Partial<ExtensionSettings> | ((current: ExtensionSettings) => Partial<ExtensionSettings>)
): Promise<ExtensionSettings> {
  const run = saveQueue.catch(() => undefined).then(async () => {
    const current = await loadSettings();
    const resolvedPatch = typeof patch === 'function' ? patch(current) : patch;
    const next = normalizeSettings({ ...current, ...resolvedPatch });
    lastSavedTs = Math.max(Date.now(), lastSavedTs + 1);
    await storageSet(STORAGE_KEY, { ...next, _updatedAt: lastSavedTs });
    return next;
  });
  saveQueue = run;
  return run;
}

export function subscribeSettings(
  callback: (settings: ExtensionSettings) => void
): () => void {
  let lastNotifiedTs = 0;
  return onStorageChanged((changes) => {
    if (STORAGE_KEY in changes) {
      const rawNew = changes[STORAGE_KEY].newValue;
      const ts =
        rawNew && typeof rawNew === 'object' && '_updatedAt' in rawNew
          ? (rawNew as { _updatedAt?: unknown })._updatedAt
          : undefined;
      if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
        if (ts <= lastNotifiedTs) return;
        lastNotifiedTs = ts;
      }
      callback(normalizeSettings(rawNew));
    }
  });
}

export function shouldHideNotifications(settings: ExtensionSettings): boolean {
  if (settings.mode === 'per-post') {
    return settings.hideNotificationsInPerPost;
  }
  if (settings.mode === 'full-block') {
    return settings.hideNotificationsInFullBlock;
  }
  return false;
}
