import { getUiLanguage, isExtensionRuntime } from '../shared/browser-api';
import { resolveLocale, resolvePreferredLocale } from '../shared/i18n/locales';
import { RouteKind, classifyRoute } from '../shared/routes';
import {
  DEFAULT_SETTINGS,
  ExtensionSettings,
  loadSettings,
  normalizeSettings,
  saveSettings,
  shouldHideNotifications,
  subscribeSettings,
} from '../shared/settings';
import { WhitelistEntry } from '../shared/whitelist';
import { recordHiddenPosts, syncStatsForMode } from '../shared/stats';
import { OverlayController } from './overlay';
import { syncFullBlockPlaceholder } from './placeholder';
import { tagRightRailModules, tagStandalonePuzzles } from './right-rail';
import { syncPageTheme } from './theme';

const IGNORED_MUTATION_ANCESTORS = '[data-sls-ui="true"], #msg-overlay, header, nav';

function setAttrIfChanged(el: Element, name: string, value: string): void {
  if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

export function applyRootAttributes(
  rootEl: HTMLElement,
  route: RouteKind,
  settings: ExtensionSettings
): void {
  const isGamesPage = route === 'games';
  setAttrIfChanged(rootEl, 'data-sls-route', route);
  setAttrIfChanged(rootEl, 'data-sls-mode', settings.mode);
  setAttrIfChanged(
    rootEl,
    'data-sls-hide-notifs',
    shouldHideNotifications(settings) ? 'true' : 'false'
  );
  const hideRailActive = route === 'home-feed' && settings.mode !== 'off';
  setAttrIfChanged(
    rootEl,
    'data-sls-hide-news',
    hideRailActive && settings.hideNews ? 'true' : 'false'
  );
  setAttrIfChanged(
    rootEl,
    'data-sls-hide-puzzles',
    settings.mode !== 'off' && settings.hidePuzzles && !isGamesPage ? 'true' : 'false'
  );
  setAttrIfChanged(
    rootEl,
    'data-sls-hide-recs',
    hideRailActive && settings.hideSidebarRecommendations ? 'true' : 'false'
  );
}

function isRelevantMutationBatch(mutations: MutationRecord[]): boolean {
  for (const m of mutations) {
    const targetEl =
      m.target instanceof Element ? m.target : m.target.parentElement;
    if (targetEl?.closest(IGNORED_MUTATION_ANCESTORS)) {
      continue;
    }
    if (m.addedNodes.length > 0) {
      return true;
    }
    for (const removed of m.removedNodes) {
      if (
        removed instanceof Element &&
        (removed.getAttribute('data-sls-ui') === 'true' ||
          Boolean(removed.querySelector('[data-sls-ui="true"]')))
      ) {
        return true;
      }
    }
  }
  return false;
}

export class ContentEngine {
  private settings: ExtensionSettings;
  private route: RouteKind;
  private lastHref: string;
  private rafScheduled = false;
  private pendingRafId: number | null = null;
  private pendingTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private isReconciling = false;
  private bodyThemeObserved = false;
  private observer: MutationObserver | null = null;
  private themeObserver: MutationObserver | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private statsFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingHiddenPosts = 0;
  private unsubscribeStorage: (() => void) | null = null;
  private cleanupListeners: Array<() => void> = [];
  private readonly overlay = new OverlayController();

  private readonly skipInitialLoad: boolean;

  constructor(private readonly doc: Document, initialSettings?: ExtensionSettings) {
    this.skipInitialLoad = initialSettings !== undefined;
    this.settings = initialSettings ?? DEFAULT_SETTINGS;
    const loc = this.doc.defaultView?.location ?? globalThis.location;
    this.lastHref = loc.href;
    this.route = classifyRoute(loc);
    syncPageTheme(this.doc);
    applyRootAttributes(this.doc.documentElement, this.route, this.settings);
  }

  private readonly runGuarded = (fn: () => void): void => {
    if (this.isReconciling) {
      fn();
      return;
    }
    this.isReconciling = true;
    try {
      fn();
    } finally {
      this.isReconciling = false;
    }
  };

  private readonly handleWhitelistToggle = (entry: WhitelistEntry, add: boolean): void => {
    const nextList = add
      ? [...this.settings.whitelist.filter((w) => w.id !== entry.id), entry]
      : this.settings.whitelist.filter((w) => w.id !== entry.id);
    this.settings = normalizeSettings({ ...this.settings, whitelist: nextList });
    this.reconcile();
    void saveSettings((current) => ({
      whitelist: add
        ? [...current.whitelist.filter((w) => w.id !== entry.id), entry]
        : current.whitelist.filter((w) => w.id !== entry.id),
    }));
  };

  private readonly handlePostHidden = (): void => {
    this.pendingHiddenPosts += 1;
    if (this.statsFlushTimer !== null) return;
    this.statsFlushTimer = setTimeout(() => {
      this.statsFlushTimer = null;
      this.flushPendingHiddenPosts();
    }, 800);
  };

  private flushPendingHiddenPosts(): void {
    if (this.statsFlushTimer !== null) {
      clearTimeout(this.statsFlushTimer);
      this.statsFlushTimer = null;
    }
    const delta = this.pendingHiddenPosts;
    if (delta <= 0) return;
    this.pendingHiddenPosts = 0;
    if (this.skipInitialLoad && !isExtensionRuntime()) return;
    void recordHiddenPosts(delta).catch(() => {});
  }

  private readonly handleSwitchToPerPost = (): void => {
    this.settings = normalizeSettings({ ...this.settings, mode: 'per-post' });
    this.reconcile();
    void saveSettings({ mode: 'per-post' });
    void syncStatsForMode('per-post');
  };

  private ensureBodyThemeObserver(): void {
    if (this.bodyThemeObserved || !this.themeObserver || !this.doc.body) return;
    this.themeObserver.observe(this.doc.body, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'style'],
    });
    this.bodyThemeObserved = true;
  }

  public start(): void {
    this.reconcile();

    if (!this.skipInitialLoad) {
      void loadSettings().then((loaded) => {
        this.settings = loaded;
        this.reconcile();
      });
    }

    this.unsubscribeStorage = subscribeSettings((next) => {
      this.settings = next;
      this.reconcile();
    });

    const win = this.doc.defaultView;
    const onUrlEvent = () => this.checkRouteAndReconcile();
    if (win) {
      win.addEventListener('popstate', onUrlEvent);
      win.addEventListener('hashchange', onUrlEvent);
      this.cleanupListeners.push(() => {
        win.removeEventListener('popstate', onUrlEvent);
        win.removeEventListener('hashchange', onUrlEvent);
      });

      const nav = (win as unknown as { navigation?: EventTarget })?.navigation;
      if (nav?.addEventListener) {
        const onNavigate = () => {
          // Defer 1 microtask so location.href reflects the navigated URL when needed.
          queueMicrotask(onUrlEvent);
        };
        nav.addEventListener('navigate', onNavigate);
        this.cleanupListeners.push(() => nav.removeEventListener('navigate', onNavigate));
      }
    }

    const onDomReady = () => {
      this.ensureBodyThemeObserver();
      syncPageTheme(this.doc);
      this.reconcile();
    };
    this.doc.addEventListener('DOMContentLoaded', onDomReady);
    this.cleanupListeners.push(() => this.doc.removeEventListener('DOMContentLoaded', onDomReady));

    const onVisibilityChange = () => {
      if (!this.doc.hidden) {
        syncPageTheme(this.doc);
        this.checkRouteAndReconcile();
      } else {
        this.flushPendingHiddenPosts();
      }
    };
    this.doc.addEventListener('visibilitychange', onVisibilityChange);
    this.cleanupListeners.push(() =>
      this.doc.removeEventListener('visibilitychange', onVisibilityChange)
    );

    if (win) {
      const onPageHide = () => this.flushPendingHiddenPosts();
      win.addEventListener('pagehide', onPageHide);
      this.cleanupListeners.push(() => win.removeEventListener('pagehide', onPageHide));
    }

    const target = this.doc.documentElement;
    if (target) {
      this.observer = new MutationObserver((mutations) => {
        if (this.isReconciling) return;
        const currentHref = this.doc.defaultView?.location?.href ?? '';
        if (currentHref && currentHref !== this.lastHref) {
          this.checkRouteAndReconcile();
          return;
        }
        if (!isRelevantMutationBatch(mutations)) return;
        this.scheduleReconcile();
      });
      this.observer.observe(target, { childList: true, subtree: true });

      this.themeObserver = new MutationObserver((mutations) => {
        syncPageTheme(this.doc);
        if (mutations.some((m) => m.attributeName === 'lang')) {
          this.scheduleReconcile();
        }
      });
      this.themeObserver.observe(target, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'style', 'lang'],
      });
      this.ensureBodyThemeObserver();
    }

    this.pollTimer = setInterval(() => {
      if (this.doc.hidden || this.isReconciling || !this.doc.documentElement) return;
      const currentHref = this.doc.defaultView?.location?.href ?? '';
      if (currentHref && currentHref !== this.lastHref) {
        this.checkRouteAndReconcile();
      }
    }, 1000);
  }

  public stop(): void {
    this.flushPendingHiddenPosts();
    this.observer?.disconnect();
    this.observer = null;
    this.themeObserver?.disconnect();
    this.themeObserver = null;
    this.bodyThemeObserved = false;

    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }

    const win = this.doc.defaultView;
    if (this.pendingRafId !== null && win && typeof win.cancelAnimationFrame === 'function') {
      win.cancelAnimationFrame(this.pendingRafId);
    }
    this.pendingRafId = null;
    if (this.pendingTimeoutId !== null) {
      clearTimeout(this.pendingTimeoutId);
      this.pendingTimeoutId = null;
    }
    this.rafScheduled = false;

    for (const cleanup of this.cleanupListeners) {
      cleanup();
    }
    this.cleanupListeners = [];

    this.unsubscribeStorage?.();
    this.unsubscribeStorage = null;
    this.overlay.clearAllOverlays(this.doc);
    this.doc.querySelectorAll('.sls-placeholder-card[data-sls-ui="true"]').forEach((el) => el.remove());
    tagRightRailModules(this.doc, false);
    tagStandalonePuzzles(this.doc, true);
  }

  public setSettings(next: ExtensionSettings): void {
    this.settings = next;
    this.reconcile();
  }

  public checkRouteAndReconcile(): void {
    const loc = this.doc.defaultView?.location ?? globalThis.location;
    if (loc?.href && loc.href !== this.lastHref) {
      this.lastHref = loc.href;
      this.overlay.resetSessionOverrides();
    }
    this.route = classifyRoute(loc);
    syncPageTheme(this.doc);
    this.reconcile();
  }

  private scheduleReconcile(): void {
    if (this.rafScheduled) return;
    this.rafScheduled = true;
    const win = this.doc.defaultView;
    const run = () => {
      this.rafScheduled = false;
      this.pendingRafId = null;
      this.pendingTimeoutId = null;
      if (!this.doc.documentElement) return;
      this.reconcile();
    };
    if (win && typeof win.requestAnimationFrame === 'function') {
      this.pendingRafId = win.requestAnimationFrame(run);
    } else {
      this.pendingTimeoutId = setTimeout(run, 16);
    }
  }

  public reconcile(): void {
    if (this.isReconciling) return;
    this.isReconciling = true;
    try {
      const loc = this.doc.defaultView?.location ?? globalThis.location;
      this.route = classifyRoute(loc);
      const isGamesPage = this.route === 'games';
      const docLang = this.doc.documentElement?.lang;
      const domLocale = resolveLocale(docLang);
      const uiLocale = resolvePreferredLocale(this.settings.language, docLang, getUiLanguage());
      this.ensureBodyThemeObserver();
      if (!this.observer) {
        syncPageTheme(this.doc);
      }
      applyRootAttributes(this.doc.documentElement, this.route, this.settings);
      tagStandalonePuzzles(this.doc, isGamesPage);

      if (this.route === 'home-feed') {
        if (this.settings.mode === 'per-post') {
          this.overlay.applyFeedOverlays(
            this.doc,
            this.settings,
            this.handleWhitelistToggle,
            this.runGuarded,
            uiLocale,
            domLocale,
            this.handlePostHidden
          );
        } else {
          this.overlay.clearAllOverlays(this.doc);
        }
        syncFullBlockPlaceholder(
          this.doc,
          this.settings,
          this.route,
          this.handleSwitchToPerPost,
          uiLocale
        );
        tagRightRailModules(this.doc, this.settings.mode !== 'off', domLocale);
        return;
      }

      if (this.route === 'notifications') {
        syncFullBlockPlaceholder(
          this.doc,
          this.settings,
          this.route,
          this.handleSwitchToPerPost,
          uiLocale
        );
        tagRightRailModules(this.doc, false, domLocale);
        if (shouldHideNotifications(this.settings)) {
          this.overlay.applyNotificationOverlays(
            this.doc,
            this.settings,
            this.handleWhitelistToggle,
            this.runGuarded,
            uiLocale,
            domLocale
          );
        } else {
          this.overlay.clearAllOverlays(this.doc);
        }
        return;
      }

      // 'other': /feed/update/..., /posts/..., /messaging/, /jobs/, /in/..., etc.
      this.overlay.clearAllOverlays(this.doc);
      syncFullBlockPlaceholder(
        this.doc,
        this.settings,
        this.route,
        this.handleSwitchToPerPost,
        uiLocale
      );
      tagRightRailModules(this.doc, false, domLocale);
    } finally {
      this.isReconciling = false;
    }
  }
}

// Boot immediately when executed in a browser page context (not during unit test imports).
if (typeof document !== 'undefined' && isExtensionRuntime()) {
  const engine = new ContentEngine(document);
  engine.start();
}
