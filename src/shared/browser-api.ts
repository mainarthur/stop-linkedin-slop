export type StorageChangeListener = (
  changes: Record<string, chrome.storage.StorageChange>,
  areaName: string
) => void;

export interface TabInfoLike {
  id?: number;
  url?: string;
}

export interface TabChangeInfoLike {
  status?: string;
  url?: string;
}

interface BrowserLike {
  storage?: {
    sync?: chrome.storage.SyncStorageArea;
    local?: chrome.storage.LocalStorageArea;
    session?: {
      get: (key: string) => Promise<Record<string, unknown>>;
      set: (items: Record<string, unknown>) => Promise<void>;
    };
    onChanged?: {
      addListener: (cb: StorageChangeListener) => void;
      removeListener: (cb: StorageChangeListener) => void;
    };
  };
  scripting?: {
    insertCSS: (injection: {
      target: { tabId: number };
      css: string;
      origin?: 'USER' | 'AUTHOR';
    }) => Promise<void>;
    removeCSS: (injection: {
      target: { tabId: number };
      css: string;
      origin?: 'USER' | 'AUTHOR';
    }) => Promise<void>;
  };
  tabs?: {
    query: (queryInfo: { url?: string | string[] }) => Promise<TabInfoLike[]>;
    onUpdated?: {
      addListener: (
        cb: (tabId: number, changeInfo: TabChangeInfoLike, tab: TabInfoLike) => void
      ) => void;
    };
    onRemoved?: {
      addListener: (cb: (tabId: number) => void) => void;
    };
  };
  action?: {
    setBadgeText: (details: chrome.action.BadgeTextDetails) => Promise<void>;
    setBadgeBackgroundColor: (details: chrome.action.BadgeColorDetails) => Promise<void>;
    setBadgeTextColor?: (details: chrome.action.BadgeColorDetails) => Promise<void>;
  };
  runtime?: {
    lastError?: { message?: string };
    onInstalled?: { addListener: (cb: () => void) => void };
    onStartup?: { addListener: (cb: () => void) => void };
  };
}

const sessionMemoryFallback = new Map<string, unknown>();

function getWebExtApi(): BrowserLike | null {
  const g = globalThis as unknown as { browser?: BrowserLike; chrome?: BrowserLike };
  return g.browser ?? g.chrome ?? null;
}

export async function storageGet<T = unknown>(key: string): Promise<T | undefined> {
  const api = getWebExtApi();
  if (!api?.storage) return undefined;

  if (api.storage.sync) {
    try {
      const result = await api.storage.sync.get(key);
      if (result && key in result) {
        return result[key] as T;
      }
    } catch {
      // Fall through to local storage when sync is unavailable (e.g. unsigned temp Firefox add-on).
    }
  }

  if (api.storage.local) {
    try {
      const result = await api.storage.local.get(key);
      if (result && key in result) {
        return result[key] as T;
      }
    } catch {
      return undefined;
    }
  }

  return undefined;
}

export async function storageSet(key: string, value: unknown): Promise<void> {
  const api = getWebExtApi();
  if (!api?.storage) return;

  const payload = { [key]: value };
  let wroteSync = false;

  if (api.storage.sync) {
    try {
      await api.storage.sync.set(payload);
      wroteSync = true;
    } catch {
      wroteSync = false;
    }
  }

  if (api.storage.local && !wroteSync) {
    try {
      await api.storage.local.set(payload);
    } catch {
      // Ignore storage write errors in restricted contexts.
    }
  }
}

export async function storageSessionGet<T = unknown>(key: string): Promise<T | undefined> {
  const api = getWebExtApi();
  if (api?.storage?.session) {
    try {
      const result = await api.storage.session.get(key);
      if (result && key in result) {
        return result[key] as T;
      }
      return undefined;
    } catch {
      // Fall back to in-memory map.
    }
  }
  return sessionMemoryFallback.get(key) as T | undefined;
}

export async function storageSessionSet(key: string, value: unknown): Promise<void> {
  sessionMemoryFallback.set(key, value);
  const api = getWebExtApi();
  if (api?.storage?.session) {
    try {
      await api.storage.session.set({ [key]: value });
    } catch {
      // In-memory fallback already updated.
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

export async function insertUserCss(tabId: number, css: string): Promise<void> {
  const api = getWebExtApi();
  if (!api?.scripting?.insertCSS || !css) return;
  await api.scripting.insertCSS({
    target: { tabId },
    css,
    origin: 'USER',
  });
}

export async function removeUserCss(tabId: number, css: string): Promise<void> {
  const api = getWebExtApi();
  if (!api?.scripting?.removeCSS || !css) return;
  await api.scripting.removeCSS({
    target: { tabId },
    css,
    origin: 'USER',
  });
}

export async function queryLinkedInTabs(): Promise<TabInfoLike[]> {
  const api = getWebExtApi();
  if (!api?.tabs?.query) return [];
  try {
    return await api.tabs.query({ url: 'https://*.linkedin.com/*' });
  } catch {
    return [];
  }
}

export function registerTabListeners(
  onUpdated: (tabId: number, changeInfo: TabChangeInfoLike, tab: TabInfoLike) => void,
  onRemoved: (tabId: number) => void
): void {
  const api = getWebExtApi();
  api?.tabs?.onUpdated?.addListener(onUpdated);
  api?.tabs?.onRemoved?.addListener(onRemoved);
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
