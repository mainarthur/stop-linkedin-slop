import { RouteKind, classifyRoute } from '../shared/routes';
import {
  DEFAULT_SETTINGS,
  ExtensionSettings,
  loadSettings,
  normalizeSettings,
  saveSettings,
  shouldGateNotifications,
  subscribeSettings,
} from '../shared/settings';
import { WhitelistEntry } from '../shared/whitelist';
import { GateController } from './gate';
import { syncFullBlockPlaceholder } from './placeholder';
import { tagRightRailModules } from './right-rail';

const LOCAL_CACHE_KEY = '__sls_settings_cache';

export function applyRootAttributes(
  rootEl: HTMLElement,
  route: RouteKind,
  settings: ExtensionSettings
): void {
  rootEl.setAttribute('data-sls-route', route);
  rootEl.setAttribute('data-sls-mode', settings.mode);
  rootEl.setAttribute(
    'data-sls-gate-notifs',
    shouldGateNotifications(settings) ? 'true' : 'false'
  );
  const hideRailActive = route === 'home-feed' && settings.mode !== 'off';
  rootEl.setAttribute(
    'data-sls-hide-news',
    hideRailActive && settings.hideNews ? 'true' : 'false'
  );
  rootEl.setAttribute(
    'data-sls-hide-puzzles',
    hideRailActive && settings.hidePuzzles ? 'true' : 'false'
  );
  rootEl.setAttribute(
    'data-sls-hide-recs',
    hideRailActive && settings.hideSidebarRecommendations ? 'true' : 'false'
  );
}

function readCachedSettings(): ExtensionSettings {
  try {
    const raw = globalThis.localStorage?.getItem(LOCAL_CACHE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function writeCachedSettings(settings: ExtensionSettings): void {
  try {
    globalThis.localStorage?.setItem(LOCAL_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / disabled localStorage errors.
  }
}

export class ContentEngine {
  private settings: ExtensionSettings;
  private route: RouteKind;
  private lastHref: string;
  private rafScheduled = false;
  private observer: MutationObserver | null = null;
  private unsubscribeStorage: (() => void) | null = null;
  private readonly gate = new GateController();

  private readonly skipInitialLoad: boolean;

  constructor(private readonly doc: Document, initialSettings?: ExtensionSettings) {
    this.skipInitialLoad = initialSettings !== undefined;
    this.settings = initialSettings ?? readCachedSettings();
    const loc = this.doc.defaultView?.location ?? globalThis.location;
    this.lastHref = loc.href;
    this.route = classifyRoute(loc);
    applyRootAttributes(this.doc.documentElement, this.route, this.settings);
  }

  public start(): void {
    this.reconcile();

    if (!this.skipInitialLoad) {
      void loadSettings().then((loaded) => {
        this.settings = loaded;
        writeCachedSettings(loaded);
        this.reconcile();
      });
    }

    this.unsubscribeStorage = subscribeSettings((next) => {
      this.settings = next;
      writeCachedSettings(next);
      this.reconcile();
    });

    const win = this.doc.defaultView;
    const onUrlEvent = () => this.checkRouteAndReconcile();
    win?.addEventListener('popstate', onUrlEvent);
    win?.addEventListener('hashchange', onUrlEvent);
    const nav = (win as unknown as { navigation?: EventTarget })?.navigation;
    nav?.addEventListener?.('navigate', () => {
      // Defer 1 microtask so location.href reflects the navigated URL when needed.
      queueMicrotask(onUrlEvent);
    });

    const isOwnUiMutation = (mutations: MutationRecord[]): boolean => {
      for (const m of mutations) {
        const targetEl = m.target instanceof Element ? m.target : null;
        if (targetEl?.closest('[data-sls-ui="true"]')) continue;
        const nodes = [...Array.from(m.addedNodes), ...Array.from(m.removedNodes)];
        const hasExternalNode = nodes.some(
          (n) => !(n instanceof Element && n.getAttribute('data-sls-ui') === 'true')
        );
        if (hasExternalNode) return false;
      }
      return true;
    };

    const target = this.doc.documentElement;
    if (target) {
      this.observer = new MutationObserver((mutations) => {
        const currentHref = this.doc.defaultView?.location?.href ?? '';
        if (currentHref && currentHref !== this.lastHref) {
          this.checkRouteAndReconcile();
          return;
        }
        if (isOwnUiMutation(mutations)) {
          return;
        }
        this.scheduleReconcile();
      });
      this.observer.observe(target, { childList: true, subtree: true });
    }
  }

  public stop(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.unsubscribeStorage?.();
    this.unsubscribeStorage = null;
    this.gate.clearAllGates(this.doc);
  }

  public setSettings(next: ExtensionSettings): void {
    this.settings = next;
    writeCachedSettings(next);
    this.reconcile();
  }

  public checkRouteAndReconcile(): void {
    const loc = this.doc.defaultView?.location ?? globalThis.location;
    if (loc?.href && loc.href !== this.lastHref) {
      this.lastHref = loc.href;
      this.gate.resetSessionOverrides();
    }
    this.route = classifyRoute(loc);
    this.reconcile();
  }

  private scheduleReconcile(): void {
    if (this.rafScheduled) return;
    this.rafScheduled = true;
    const win = this.doc.defaultView;
    const run = () => {
      this.rafScheduled = false;
      if (!this.doc.documentElement) return;
      this.reconcile();
    };
    if (win && typeof win.requestAnimationFrame === 'function') {
      win.requestAnimationFrame(run);
    } else {
      setTimeout(run, 16);
    }
  }

  public reconcile(): void {
    const loc = this.doc.defaultView?.location ?? globalThis.location;
    this.route = classifyRoute(loc);
    applyRootAttributes(this.doc.documentElement, this.route, this.settings);

    const handleWhitelistToggle = (entry: WhitelistEntry, add: boolean) => {
      const nextList = add
        ? [...this.settings.whitelist.filter((w) => w.id !== entry.id), entry]
        : this.settings.whitelist.filter((w) => w.id !== entry.id);
      this.settings = normalizeSettings({ ...this.settings, whitelist: nextList });
      writeCachedSettings(this.settings);
      this.reconcile();
      void saveSettings({ whitelist: nextList });
    };

    const handleSwitchToGate = () => {
      this.settings = normalizeSettings({ ...this.settings, mode: 'per-post' });
      writeCachedSettings(this.settings);
      this.reconcile();
      void saveSettings({ mode: 'per-post' });
    };

    if (this.route === 'home-feed') {
      if (this.settings.mode === 'per-post') {
        this.gate.applyFeedGates(this.doc, this.settings, handleWhitelistToggle);
      } else {
        this.gate.clearAllGates(this.doc);
      }
      syncFullBlockPlaceholder(this.doc, this.settings, this.route, handleSwitchToGate);
      tagRightRailModules(this.doc, this.settings.mode !== 'off');
      return;
    }

    if (this.route === 'notifications') {
      syncFullBlockPlaceholder(this.doc, this.settings, this.route, handleSwitchToGate);
      tagRightRailModules(this.doc, false);
      if (shouldGateNotifications(this.settings)) {
        this.gate.applyNotificationGates(this.doc, this.settings, handleWhitelistToggle);
      } else {
        this.gate.clearAllGates(this.doc);
      }
      return;
    }

    // 'other': /feed/update/..., /posts/..., /messaging/, /jobs/, /in/..., etc.
    this.gate.clearAllGates(this.doc);
    syncFullBlockPlaceholder(this.doc, this.settings, this.route, handleSwitchToGate);
    tagRightRailModules(this.doc, false);
  }
}

// Boot immediately when executed in a browser page context (not during unit test imports).
const runtimeId =
  (globalThis as { browser?: { runtime?: { id?: string } } }).browser?.runtime?.id ??
  (globalThis as { chrome?: { runtime?: { id?: string } } }).chrome?.runtime?.id;

if (typeof document !== 'undefined' && runtimeId) {
  const engine = new ContentEngine(document);
  engine.start();
}
