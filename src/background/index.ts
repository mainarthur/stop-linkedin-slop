import {
  insertUserCss,
  queryLinkedInTabs,
  registerLifecycleListeners,
  registerTabListeners,
  removeUserCss,
  setBadge,
  storageSessionGet,
  storageSessionSet,
} from '../shared/browser-api';
import { buildLinkedInCss } from '../shared/css-builder';
import { classifyRoute } from '../shared/routes';
import { ExtensionSettings, loadSettings, subscribeSettings } from '../shared/settings';

const TAB_CSS_SESSION_KEY = 'sls_tab_css';
const tabQueues = new Map<number, Promise<void>>();

function isLinkedInHttpUrl(rawUrl: string | undefined): URL | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function getTabCssMap(): Promise<Record<string, string>> {
  const raw = await storageSessionGet<Record<string, string>>(TAB_CSS_SESSION_KEY);
  return raw && typeof raw === 'object' ? { ...raw } : {};
}

async function setTabCssMap(map: Record<string, string>): Promise<void> {
  await storageSessionSet(TAB_CSS_SESSION_KEY, map);
}

function enqueueTabTask(tabId: number, task: () => Promise<void>): Promise<void> {
  const previous = tabQueues.get(tabId) ?? Promise.resolve();
  const next = previous.catch(() => {}).then(task);
  tabQueues.set(tabId, next);
  return next.finally(() => {
    if (tabQueues.get(tabId) === next) {
      tabQueues.delete(tabId);
    }
  });
}

export async function syncTabCss(
  tabId: number,
  rawUrl: string | undefined,
  settings: ExtensionSettings,
  forceReapply = false
): Promise<void> {
  return enqueueTabTask(tabId, async () => {
    const url = isLinkedInHttpUrl(rawUrl);
    const map = await getTabCssMap();
    const key = String(tabId);
    const prevCss = map[key] ?? '';

    const nextCss = url ? buildLinkedInCss(classifyRoute(url), settings) : '';

    if (!forceReapply && prevCss === nextCss) {
      return;
    }

    if (prevCss) {
      try {
        await removeUserCss(tabId, prevCss);
      } catch {
        // Ignore if the tab navigated/reloaded and the previous CSS was already discarded.
      }
    }

    if (nextCss) {
      try {
        await insertUserCss(tabId, nextCss);
        map[key] = nextCss;
      } catch {
        delete map[key];
      }
    } else {
      delete map[key];
    }

    await setTabCssMap(map);
  });
}

export async function clearTabCssRecord(tabId: number): Promise<void> {
  return enqueueTabTask(tabId, async () => {
    const map = await getTabCssMap();
    const key = String(tabId);
    if (key in map) {
      delete map[key];
      await setTabCssMap(map);
    }
  });
}

export async function syncAllTabs(
  settings: ExtensionSettings,
  forceReapply = false
): Promise<void> {
  const tabs = await queryLinkedInTabs();
  await Promise.all(
    tabs.map((tab) =>
      typeof tab.id === 'number'
        ? syncTabCss(tab.id, tab.url, settings, forceReapply)
        : Promise.resolve()
    )
  );
}

export async function syncActionBadge(settings: ExtensionSettings): Promise<void> {
  if (settings.mode === 'full-block') {
    await setBadge('BLK', '#0a66c2');
  } else if (settings.mode === 'whitelist-only') {
    await setBadge('WL', '#057642');
  } else {
    await setBadge('OFF', '#64748b');
  }
}

export async function syncAllFromStorage(forceReapply = false): Promise<ExtensionSettings> {
  const settings = await loadSettings();
  await Promise.all([syncActionBadge(settings), syncAllTabs(settings, forceReapply)]);
  return settings;
}

export function initBackground(): void {
  let cachedSettings: ExtensionSettings | null = null;

  const getCurrentSettings = async (): Promise<ExtensionSettings> => {
    if (cachedSettings) return cachedSettings;
    cachedSettings = await loadSettings();
    return cachedSettings;
  };

  registerLifecycleListeners(() => {
    cachedSettings = null;
    void syncAllFromStorage(true).then((loaded) => {
      cachedSettings = loaded;
    });
  });

  subscribeSettings((next) => {
    cachedSettings = next;
    void syncActionBadge(next);
    void syncAllTabs(next, false);
  });

  registerTabListeners(
    (tabId, changeInfo, tab) => {
      const targetUrl = changeInfo.url ?? tab.url;
      if (!targetUrl) return;
      const isLoading = changeInfo.status === 'loading';
      const isComplete = changeInfo.status === 'complete';
      if (!isLoading && !isComplete && !changeInfo.url) return;

      void getCurrentSettings().then((settings) =>
        syncTabCss(tabId, targetUrl, settings, isLoading)
      );
    },
    (tabId) => {
      void clearTabCssRecord(tabId);
    }
  );

  void syncAllFromStorage(true).then((loaded) => {
    cachedSettings = loaded;
  });
}

const runtimeId =
  (globalThis as { browser?: { runtime?: { id?: string } } }).browser?.runtime?.id ??
  (globalThis as { chrome?: { runtime?: { id?: string } } }).chrome?.runtime?.id;

if (runtimeId) {
  initBackground();
}
