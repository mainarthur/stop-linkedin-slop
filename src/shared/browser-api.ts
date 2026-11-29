export type StorageChangeListener = (
  changes: Record<string, chrome.storage.StorageChange>,
  areaName: string
) => void;

interface BrowserLike {
  storage?: {
    sync?: chrome.storage.SyncStorageArea;
    local?: chrome.storage.LocalStorageArea;
    onChanged?: {
      addListener: (cb: StorageChangeListener) => void;
      removeListener: (cb: StorageChangeListener) => void;
    };
  };
  action?: {
    setBadgeText: (details: chrome.action.BadgeTextDetails) => Promise<void>;
    setBadgeBackgroundColor: (details: chrome.action.BadgeColorDetails) => Promise<void>;
    setBadgeTextColor?: (details: chrome.action.BadgeColorDetails) => Promise<void>;
  };
  runtime?: {
    id?: string;
    onInstalled?: { addListener: (cb: () => void) => void };
    onStartup?: { addListener: (cb: () => void) => void };
  };
  i18n?: {
    getUILanguage?: () => string;
    getMessage?: (messageName: string) => string;
  };
}

function getWebExtApi(): BrowserLike | null {
  const g = globalThis as unknown as { browser?: BrowserLike; chrome?: BrowserLike };
  return g.browser ?? g.chrome ?? null;
}

export function isExtensionRuntime(): boolean {
  return Boolean(getWebExtApi()?.runtime?.id);
}

export function getUiLanguage(): string {
  const extLang = getWebExtApi()?.i18n?.getUILanguage?.();
  if (extLang) return extLang;
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language;
  }
  return 'en';
}

function getRecordTimestamp(val: unknown): number {
  if (val && typeof val === 'object' && '_updatedAt' in val) {
    const ts = (val as { _updatedAt?: unknown })._updatedAt;
    if (typeof ts === 'number' && Number.isFinite(ts)) {
      return ts;
    }
  }
  return 0;
}

async function readAreaKey(
  area: { get: (key: string) => Promise<Record<string, unknown>> } | undefined,
  key: string
): Promise<{ found: boolean; value: unknown }> {
  if (!area) return { found: false, value: undefined };
  try {
    const result = await area.get(key);
    if (result && key in result) {
      return { found: true, value: result[key] };
    }
  } catch {
    // Ignore storage read errors in restricted or unavailable areas.
  }
  return { found: false, value: undefined };
}

export async function storageGet<T = unknown>(key: string): Promise<T | undefined> {
  const api = getWebExtApi();
  if (!api?.storage) return undefined;

  const [localRes, syncRes] = await Promise.all([
    readAreaKey(api.storage.local, key),
    readAreaKey(api.storage.sync, key),
  ]);

  if (localRes.found && syncRes.found) {
    const localTs = getRecordTimestamp(localRes.value);
    const syncTs = getRecordTimestamp(syncRes.value);
    if (localTs > syncTs) return localRes.value as T;
    if (syncTs > localTs) return syncRes.value as T;
    return (localTs > 0 ? localRes.value : syncRes.value) as T;
  }

  if (localRes.found) return localRes.value as T;
  if (syncRes.found) return syncRes.value as T;
  return undefined;
}

export async function storageSet(key: string, value: unknown): Promise<void> {
  const api = getWebExtApi();
  if (!api?.storage) return;

  const payload = { [key]: value };
  const writes: Array<Promise<void>> = [];

  if (api.storage.local) {
    writes.push(
      api.storage.local.set(payload).catch(() => {
        // Ignore local storage write errors in restricted contexts.
      })
    );
  }

  if (api.storage.sync) {
    writes.push(
      api.storage.sync.set(payload).catch(() => {
        // Ignore sync quota/rate-limit errors; local storage preserves the full state.
      })
    );
  }

  await Promise.all(writes);
}

export async function storageLocalGet<T = unknown>(key: string): Promise<T | undefined> {
  const api = getWebExtApi();
  if (!api?.storage) return undefined;

  if (api.storage.local) {
    const localRes = await readAreaKey(api.storage.local, key);
    return localRes.found ? (localRes.value as T) : undefined;
  }

  if (api.storage.sync) {
    const syncRes = await readAreaKey(api.storage.sync, key);
    return syncRes.found ? (syncRes.value as T) : undefined;
  }

  return undefined;
}

export async function storageLocalSet(key: string, value: unknown): Promise<void> {
  const api = getWebExtApi();
  if (!api?.storage) return;

  const payload = { [key]: value };
  if (api.storage.local) {
    try {
      await api.storage.local.set(payload);
    } catch {
      // Ignore local storage write errors in restricted contexts.
    }
    return;
  }

  if (api.storage.sync) {
    try {
      await api.storage.sync.set(payload);
    } catch {
      // Ignore sync fallback write errors in mock/restricted contexts.
    }
  }
}

export function onStorageChanged(listener: StorageChangeListener): () => void {
  const api = getWebExtApi();
  const event = api?.storage?.onChanged;
  if (!event) return () => {};

  const wrapped: StorageChangeListener = (changes, areaName) => {
    if (areaName === 'sync' || areaName === 'local') {
      listener(changes, areaName);
    }
  };
  event.addListener(wrapped);
  return () => event.removeListener(wrapped);
}

export async function setBadge(
  text: string,
  backgroundColor: string,
  textColor = '#ffffff'
): Promise<void> {
  const api = getWebExtApi();
  if (!api?.action) return;
  try {
    await api.action.setBadgeText({ text });
    await api.action.setBadgeBackgroundColor({ color: backgroundColor });
    if (typeof api.action.setBadgeTextColor === 'function') {
      await api.action.setBadgeTextColor({ color: textColor });
    }
  } catch {
    // Ignore badge errors in unsupported contexts.
  }
}

export function registerLifecycleListeners(onReady: () => void): void {
  const api = getWebExtApi();
  api?.runtime?.onInstalled?.addListener(onReady);
  api?.runtime?.onStartup?.addListener(onReady);
}
