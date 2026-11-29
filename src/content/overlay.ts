import { getContentMessages } from '../shared/i18n/content-messages';
import {
  SupportedLocale,
  formatMessage,
  getLocaleDir,
} from '../shared/i18n/locales';
import { ExtensionSettings } from '../shared/settings';
import {
  WhitelistEntry,
  createEntryFromAuthor,
  matchesWhitelist,
} from '../shared/whitelist';
import {
  PostMeta,
  extractNotificationMeta,
  extractPostMeta,
  findNotificationCards,
  findFeedPosts,
} from './selectors';

interface OverlayRenderInput {
  card: HTMLElement;
  kind: 'post' | 'notification';
  state: 'collapsed' | 'open';
  uiLocale: SupportedLocale;
  displayLabel: string;
  hideIdentity: boolean;
  isPromoted: boolean;
  isRepost: boolean;
  isUnread: boolean;
  isWhitelisted: boolean;
  whitelistEntry: WhitelistEntry | null;
  onToggleOpen: () => void;
  onToggleWhitelist: () => void;
}

interface OverlayHandlers {
  onToggleOpen: () => void;
  onToggleWhitelist: () => void;
}

type RunGuarded = (fn: () => void) => void;

const IDENTITY_RUN_GUARDED: RunGuarded = (fn) => fn();

function setAttrIfChanged(el: Element, name: string, value: string): void {
  if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

function getNativeChildCount(card: HTMLElement): number {
  let count = 0;
  for (const child of card.children) {
    if (child.getAttribute('data-sls-ui') !== 'true') {
      count += 1;
    }
  }
  return count;
}

export class OverlayController {
  private readonly manuallyOpened = new Set<string>();
  private readonly manuallyHidden = new Set<string>();
  private readonly countedHiddenPostKeys = new Set<string>();
  private readonly overlayHandlers = new WeakMap<HTMLElement, OverlayHandlers>();
  private readonly postMetaCache = new WeakMap<
    HTMLElement,
    { meta: PostMeta; nativeChildCount: number; domLocale: SupportedLocale }
  >();

  public resetSessionOverrides(): void {
    this.manuallyOpened.clear();
    this.manuallyHidden.clear();
  }

  private getPostMeta(card: HTMLElement, domLocale: SupportedLocale): PostMeta {
    const nativeChildCount = getNativeChildCount(card);
    const cached = this.postMetaCache.get(card);
    if (
      cached &&
      cached.domLocale === domLocale &&
      cached.nativeChildCount === nativeChildCount &&
      (cached.meta.authorName || cached.meta.authorSlug)
    ) {
      return cached.meta;
    }
    const meta = extractPostMeta(card, domLocale);
    this.postMetaCache.set(card, { meta, nativeChildCount, domLocale });
    return meta;
  }

  public applyFeedOverlays(
    root: ParentNode,
    settings: ExtensionSettings,
    onToggleWhitelist: (entry: WhitelistEntry, add: boolean) => void,
    runGuarded: RunGuarded = IDENTITY_RUN_GUARDED,
    uiLocale: SupportedLocale = 'en',
    domLocale: SupportedLocale = uiLocale,
    onPostHidden?: () => void
  ): void {
    const posts = findFeedPosts(root, domLocale);
    for (const card of posts) {
      this.renderFeedCard(
        card,
        settings,
        onToggleWhitelist,
        runGuarded,
        uiLocale,
        domLocale,
        onPostHidden
      );
    }
  }

  private renderFeedCard(
    card: HTMLElement,
    settings: ExtensionSettings,
    onToggleWhitelist: (entry: WhitelistEntry, add: boolean) => void,
    runGuarded: RunGuarded,
    uiLocale: SupportedLocale,
    domLocale: SupportedLocale,
    onPostHidden?: () => void
  ): void {
    const msg = getContentMessages(uiLocale);
    const meta = this.getPostMeta(card, domLocale);
    const matched = matchesWhitelist(
      {
        name: meta.authorName,
        slug: meta.authorSlug,
        isPromoted: meta.isPromoted,
      },
      settings.whitelist
    );

    let state: 'collapsed' | 'open';
    if (this.manuallyHidden.has(meta.key)) {
      state = 'collapsed';
    } else if (this.manuallyOpened.has(meta.key) || matched) {
      state = 'open';
    } else {
      state = 'collapsed';
    }

    if (state === 'collapsed' && !this.countedHiddenPostKeys.has(meta.key)) {
      this.countedHiddenPostKeys.add(meta.key);
      onPostHidden?.();
    }

    const hideIdentity = state === 'collapsed' && settings.hideAuthorNames;
    const displayLabel = hideIdentity ? msg.hiddenPost : meta.authorName || msg.linkedinPost;
    const whitelistEntry = hideIdentity
      ? null
      : matched ?? createEntryFromAuthor(meta.authorName, meta.authorSlug);

    this.renderOverlayShell({
      card,
      kind: 'post',
      state,
      uiLocale,
      displayLabel,
      hideIdentity,
      isPromoted: meta.isPromoted,
      isRepost: meta.isRepost,
      isUnread: false,
      isWhitelisted: Boolean(matched),
      whitelistEntry,
      onToggleOpen: () => {
        if (state === 'collapsed') {
          this.manuallyHidden.delete(meta.key);
          this.manuallyOpened.add(meta.key);
        } else {
          this.manuallyOpened.delete(meta.key);
          this.manuallyHidden.add(meta.key);
        }
        runGuarded(() => {
          this.renderFeedCard(card, settings, onToggleWhitelist, runGuarded, uiLocale, domLocale);
        });
      },
      onToggleWhitelist: () => {
        if (!whitelistEntry) return;
        if (matched) {
          onToggleWhitelist(matched, false);
        } else {
          this.manuallyHidden.delete(meta.key);
          onToggleWhitelist(whitelistEntry, true);
        }
      },
    });
  }

  public applyNotificationOverlays(
    root: ParentNode,
    settings: ExtensionSettings,
    onToggleWhitelist: (entry: WhitelistEntry, add: boolean) => void,
    runGuarded: RunGuarded = IDENTITY_RUN_GUARDED,
    uiLocale: SupportedLocale = 'en',
    domLocale: SupportedLocale = uiLocale
  ): void {
    const cards = findNotificationCards(root);
    for (const card of cards) {
      this.renderNotificationCard(
        card,
        settings,
        onToggleWhitelist,
        runGuarded,
        uiLocale,
        domLocale
      );
    }
  }

  private renderNotificationCard(
    card: HTMLElement,
    settings: ExtensionSettings,
    onToggleWhitelist: (entry: WhitelistEntry, add: boolean) => void,
    runGuarded: RunGuarded,
    uiLocale: SupportedLocale,
    domLocale: SupportedLocale
  ): void {
    const msg = getContentMessages(uiLocale);
    const allowWhitelistAutoOpen = settings.mode === 'per-post';
    const meta = extractNotificationMeta(card, domLocale);
    const matched = allowWhitelistAutoOpen
      ? matchesWhitelist(
          {
            name: meta.actorName,
            slug: meta.actorSlug,
            isPromoted: false,
          },
          settings.whitelist
        )
      : null;

    let state: 'collapsed' | 'open';
    if (this.manuallyHidden.has(meta.key)) {
      state = 'collapsed';
    } else if (this.manuallyOpened.has(meta.key) || matched) {
      state = 'open';
    } else {
      state = 'collapsed';
    }

    const hideIdentity = state === 'collapsed' && settings.hideAuthorNames;
    const displayLabel = hideIdentity
      ? msg.hiddenNotification
      : meta.actorName || msg.notificationFallback;
    const whitelistEntry =
      allowWhitelistAutoOpen && !hideIdentity
        ? matched ?? createEntryFromAuthor(meta.actorName, meta.actorSlug)
        : null;

    this.renderOverlayShell({
      card,
      kind: 'notification',
      state,
      uiLocale,
      displayLabel,
      hideIdentity,
      isPromoted: false,
      isRepost: false,
      isUnread: meta.isUnread,
      isWhitelisted: Boolean(matched),
      whitelistEntry,
      onToggleOpen: () => {
        if (state === 'collapsed') {
          this.manuallyHidden.delete(meta.key);
          this.manuallyOpened.add(meta.key);
        } else {
          this.manuallyOpened.delete(meta.key);
          this.manuallyHidden.add(meta.key);
        }
        runGuarded(() => {
          this.renderNotificationCard(
            card,
            settings,
            onToggleWhitelist,
            runGuarded,
            uiLocale,
            domLocale
          );
        });
      },
      onToggleWhitelist: () => {
        if (!whitelistEntry) return;
        if (matched) {
          onToggleWhitelist(matched, false);
        } else {
          this.manuallyHidden.delete(meta.key);
          onToggleWhitelist(whitelistEntry, true);
        }
      },
    });
  }

  public clearAllOverlays(root: ParentNode): void {
    const shells = root.querySelectorAll<HTMLElement>('.sls-hide-shell[data-sls-ui="true"]');
    shells.forEach((shell) => shell.remove());
    const hiddenCards = root.querySelectorAll<HTMLElement>('[data-sls-hidden]');
    hiddenCards.forEach((el) => {
      el.removeAttribute('data-sls-hidden');
      el.removeAttribute('data-sls-kind');
    });
  }

  private createMetaAndActions(
    doc: Document,
    shell: HTMLElement,
    input: OverlayRenderInput
  ): { metaWrap: HTMLElement; actionsWrap: HTMLElement } {
    const {
      kind,
      state,
      uiLocale,
      displayLabel,
      hideIdentity,
      isPromoted,
      isRepost,
      isUnread,
      isWhitelisted,
      whitelistEntry,
    } = input;
    const msg = getContentMessages(uiLocale);

    const metaWrap = doc.createElement('div');
    metaWrap.className = 'sls-hide-meta';

    if (isUnread && state === 'collapsed') {
      const dot = doc.createElement('span');
      dot.className = 'sls-unread-dot';
      dot.setAttribute('aria-label', msg.unreadNotificationAria);
      metaWrap.appendChild(dot);
    }

    const title = doc.createElement('span');
    title.className = 'sls-hide-title';
    title.textContent = displayLabel;
    if (!hideIdentity) {
      title.title = displayLabel;
    }
    metaWrap.appendChild(title);

    if (isPromoted) {
      const badge = doc.createElement('span');
      badge.className = 'sls-badge sls-badge-promoted';
      badge.textContent = msg.badgePromoted;
      metaWrap.appendChild(badge);
    } else if (isRepost && state === 'collapsed') {
      const badge = doc.createElement('span');
      badge.className = 'sls-badge';
      badge.textContent = msg.badgeRepost;
      metaWrap.appendChild(badge);
    }

    const actionsWrap = doc.createElement('div');
    actionsWrap.className = 'sls-hide-actions';

    const toggleBtn = doc.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className =
      state === 'collapsed' ? 'sls-btn sls-btn-open' : 'sls-btn sls-btn-hide';
    toggleBtn.setAttribute('aria-expanded', state === 'open' ? 'true' : 'false');
    if (state === 'collapsed') {
      const aria =
        kind === 'notification'
          ? hideIdentity
            ? msg.ariaShowHiddenNotif
            : formatMessage(msg.ariaShowNotifFrom, { author: displayLabel })
          : hideIdentity
            ? msg.ariaShowHiddenPost
            : formatMessage(msg.ariaShowPostFrom, { author: displayLabel });
      toggleBtn.setAttribute('aria-label', aria);
    } else {
      toggleBtn.setAttribute(
        'aria-label',
        kind === 'notification' ? msg.ariaHideNotif : msg.ariaHidePost
      );
    }
    toggleBtn.textContent = state === 'collapsed' ? msg.btnShow : msg.btnHide;
    toggleBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.overlayHandlers.get(shell)?.onToggleOpen();
    });

    const appendWhitelistButton = () => {
      if (!whitelistEntry) return;
      const wlBtn = doc.createElement('button');
      wlBtn.type = 'button';
      wlBtn.className = isWhitelisted
        ? 'sls-btn sls-btn-whitelist is-active'
        : 'sls-btn sls-btn-whitelist';
      wlBtn.setAttribute('aria-pressed', isWhitelisted ? 'true' : 'false');
      wlBtn.title = isWhitelisted ? msg.whitelistRemoveTitle : msg.whitelistAddTitle;
      wlBtn.setAttribute(
        'aria-label',
        formatMessage(isWhitelisted ? msg.ariaWhitelistRemove : msg.ariaWhitelistAdd, {
          author: displayLabel,
        })
      );
      wlBtn.textContent = isWhitelisted ? msg.btnWhitelisted : msg.btnWhitelistAdd;
      wlBtn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        this.overlayHandlers.get(shell)?.onToggleWhitelist();
      });
      actionsWrap.appendChild(wlBtn);
    };

    if (state === 'collapsed') {
      actionsWrap.appendChild(toggleBtn);
      appendWhitelistButton();
    } else {
      appendWhitelistButton();
      actionsWrap.appendChild(toggleBtn);
    }

    return { metaWrap, actionsWrap };
  }

  private buildSkeletonElement(doc: Document, kind: 'post' | 'notification'): HTMLElement {
    const skeleton = doc.createElement('div');
    skeleton.className = 'sls-skeleton';
    skeleton.setAttribute('aria-hidden', 'true');

    const header = doc.createElement('div');
    header.className = 'sls-skeleton-header';

    const avatar = doc.createElement('span');
    avatar.className = 'sls-skel-avatar';

    const headerLines = doc.createElement('div');
    headerLines.className = 'sls-skel-header-lines';

    const nameLine = doc.createElement('span');
    nameLine.className = 'sls-skel-line sls-skel-name';

    const subLine = doc.createElement('span');
    subLine.className = 'sls-skel-line sls-skel-sub';

    headerLines.appendChild(nameLine);
    headerLines.appendChild(subLine);
    header.appendChild(avatar);
    header.appendChild(headerLines);
    skeleton.appendChild(header);

    const body = doc.createElement('div');
    body.className = 'sls-skeleton-body';

    const bodyWidths =
      kind === 'post' ? ['sls-skel-w95', 'sls-skel-w85', 'sls-skel-w60'] : ['sls-skel-w75'];
    for (const widthClass of bodyWidths) {
      const line = doc.createElement('span');
      line.className = `sls-skel-line ${widthClass}`;
      body.appendChild(line);
    }
    skeleton.appendChild(body);

    if (kind === 'post') {
      const footer = doc.createElement('div');
      footer.className = 'sls-skeleton-footer';
      for (let i = 0; i < 3; i += 1) {
        const pill = doc.createElement('span');
        pill.className = 'sls-skel-pill';
        footer.appendChild(pill);
      }
      skeleton.appendChild(footer);
    }

    return skeleton;
  }

  private renderOverlayShell(input: OverlayRenderInput): void {
    const {
      card,
      kind,
      state,
      uiLocale,
      displayLabel,
      hideIdentity,
      isPromoted,
      isRepost,
      isUnread,
      isWhitelisted,
      whitelistEntry,
      onToggleOpen,
      onToggleWhitelist,
    } = input;

    const doc = card.ownerDocument;
    let shell = Array.from(card.children).find(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        child.getAttribute('data-sls-ui') === 'true' &&
        child.classList.contains('sls-hide-shell')
    );

    if (!shell) {
      shell = doc.createElement('div');
      shell.setAttribute('data-sls-ui', 'true');
      card.prepend(shell);
    }

    this.overlayHandlers.set(shell, { onToggleOpen, onToggleWhitelist });

    setAttrIfChanged(card, 'data-sls-hidden', state);
    setAttrIfChanged(card, 'data-sls-kind', kind);

    const expectedClass =
      state === 'collapsed' ? 'sls-hide-shell sls-hide-overlay' : 'sls-hide-shell sls-hide-bar';
    if (shell.className !== expectedClass) {
      shell.className = expectedClass;
    }

    const dir = getLocaleDir(uiLocale);
    setAttrIfChanged(shell, 'dir', dir);
    setAttrIfChanged(shell, 'lang', uiLocale);

    const sig = `${uiLocale}|${kind}|${state}|${displayLabel}|${hideIdentity}|${isPromoted}|${isRepost}|${isUnread}|${isWhitelisted}|${whitelistEntry?.id ?? ''}`;
    if (shell.dataset.slsSig === sig) {
      return;
    }
    shell.dataset.slsSig = sig;

    // Build clean declarative contents (avoid innerHTML with dynamic author text).
    shell.replaceChildren();

    const { metaWrap, actionsWrap } = this.createMetaAndActions(doc, shell, input);

    if (state === 'collapsed') {
      const skeleton = this.buildSkeletonElement(doc, kind);
      const scrim = doc.createElement('div');
      scrim.className = 'sls-overlay-scrim';

      const overlayCard = doc.createElement('div');
      overlayCard.className = 'sls-overlay-card';
      overlayCard.appendChild(metaWrap);
      overlayCard.appendChild(actionsWrap);

      scrim.appendChild(overlayCard);
      shell.appendChild(skeleton);
      shell.appendChild(scrim);
      return;
    }

    shell.appendChild(metaWrap);
    shell.appendChild(actionsWrap);
  }
}
