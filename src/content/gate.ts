import { ExtensionSettings } from '../shared/settings';
import {
  WhitelistEntry,
  createEntryFromAuthor,
  matchesWhitelist,
} from '../shared/whitelist';
import {
  extractNotificationMeta,
  extractPostMeta,
  findNotificationCards,
  findFeedPosts,
} from './selectors';

interface GateBarRenderInput {
  card: HTMLElement;
  key: string;
  kind: 'post' | 'notification';
  state: 'collapsed' | 'open';
  displayLabel: string;
  isPromoted: boolean;
  isRepost: boolean;
  isUnread: boolean;
  isWhitelisted: boolean;
  whitelistEntry: WhitelistEntry | null;
  onToggleOpen: () => void;
  onToggleWhitelist: () => void;
}

interface GateBarHandlers {
  onToggleOpen: () => void;
  onToggleWhitelist: () => void;
}

export class GateController {
  private readonly manuallyOpened = new Set<string>();
  private readonly manuallyHidden = new Set<string>();
  private readonly barHandlers = new WeakMap<HTMLElement, GateBarHandlers>();

  public resetSessionOverrides(): void {
    this.manuallyOpened.clear();
    this.manuallyHidden.clear();
  }

  public applyFeedGates(
    root: ParentNode,
    settings: ExtensionSettings,
    onToggleWhitelist: (entry: WhitelistEntry, add: boolean) => void
  ): void {
    const posts = findFeedPosts(root);

    for (const card of posts) {
      const meta = extractPostMeta(card);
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

      const displayLabel =
        state === 'collapsed' && settings.hideAuthorNames
          ? 'Hidden post'
          : meta.authorName || 'LinkedIn post';

      const whitelistEntry =
        matched ?? createEntryFromAuthor(meta.authorName, meta.authorSlug);

      this.renderGateBar({
        card,
        key: meta.key,
        kind: 'post',
        state,
        displayLabel,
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
          this.applyFeedGates(root, settings, onToggleWhitelist);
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
  }

  public applyNotificationGates(
    root: ParentNode,
    settings: ExtensionSettings,
    onToggleWhitelist: (entry: WhitelistEntry, add: boolean) => void
  ): void {
    const cards = findNotificationCards(root);
    const allowWhitelistAutoOpen = settings.mode === 'per-post';

    for (const card of cards) {
      const meta = extractNotificationMeta(card);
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

      const displayLabel =
        state === 'collapsed' && settings.hideAuthorNames
          ? 'Hidden notification'
          : meta.actorName || 'Notification';

      const whitelistEntry =
        allowWhitelistAutoOpen
          ? matched ?? createEntryFromAuthor(meta.actorName, meta.actorSlug)
          : null;

      this.renderGateBar({
        card,
        key: meta.key,
        kind: 'notification',
        state,
        displayLabel,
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
          this.applyNotificationGates(root, settings, onToggleWhitelist);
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
  }

  public clearAllGates(root: ParentNode): void {
    const bars = root.querySelectorAll<HTMLElement>('.sls-gate-bar[data-sls-ui="true"]');
    bars.forEach((bar) => bar.remove());
    const gated = root.querySelectorAll<HTMLElement>('[data-sls-gated]');
    gated.forEach((el) => {
      el.removeAttribute('data-sls-gated');
      el.removeAttribute('data-sls-kind');
    });
  }

  private renderGateBar(input: GateBarRenderInput): void {
    const {
      card,
      kind,
      state,
      displayLabel,
      isPromoted,
      isRepost,
      isUnread,
      isWhitelisted,
      whitelistEntry,
      onToggleOpen,
      onToggleWhitelist,
    } = input;

    card.setAttribute('data-sls-gated', state);
    card.setAttribute('data-sls-kind', kind);

    const doc = card.ownerDocument;
    let bar = Array.from(card.children).find(
      (child): child is HTMLElement =>
        child instanceof HTMLElement && child.classList.contains('sls-gate-bar')
    );

    if (!bar) {
      bar = doc.createElement('div');
      bar.className = 'sls-gate-bar';
      bar.setAttribute('data-sls-ui', 'true');
      card.prepend(bar);
    }

    this.barHandlers.set(bar, { onToggleOpen, onToggleWhitelist });

    const sig = `${state}|${displayLabel}|${isPromoted}|${isRepost}|${isUnread}|${isWhitelisted}|${whitelistEntry?.id ?? ''}`;
    if (bar.dataset.slsSig === sig) {
      return;
    }
    bar.dataset.slsSig = sig;

    // Build clean declarative contents (avoid innerHTML with dynamic author text).
    bar.replaceChildren();

    const metaWrap = doc.createElement('div');
    metaWrap.className = 'sls-gate-meta';

    if (isUnread && state === 'collapsed') {
      const dot = doc.createElement('span');
      dot.className = 'sls-unread-dot';
      dot.setAttribute('aria-label', 'Unread notification');
      metaWrap.appendChild(dot);
    }

    const title = doc.createElement('span');
    title.className = 'sls-gate-title';
    title.textContent = displayLabel;
    metaWrap.appendChild(title);

    if (isPromoted) {
      const badge = doc.createElement('span');
      badge.className = 'sls-badge sls-badge-promoted';
      badge.textContent = 'Promoted';
      metaWrap.appendChild(badge);
    } else if (isRepost && state === 'collapsed') {
      const badge = doc.createElement('span');
      badge.className = 'sls-badge';
      badge.textContent = 'Repost';
      metaWrap.appendChild(badge);
    }

    if (isWhitelisted) {
      const badge = doc.createElement('span');
      badge.className = 'sls-badge sls-badge-whitelisted';
      badge.textContent = 'Whitelisted';
      metaWrap.appendChild(badge);
    }

    const actionsWrap = doc.createElement('div');
    actionsWrap.className = 'sls-gate-actions';

    if (whitelistEntry) {
      const wlBtn = doc.createElement('button');
      wlBtn.type = 'button';
      wlBtn.className = isWhitelisted
        ? 'sls-btn sls-btn-whitelist is-active'
        : 'sls-btn sls-btn-whitelist';
      wlBtn.setAttribute('aria-pressed', isWhitelisted ? 'true' : 'false');
      wlBtn.textContent = isWhitelisted ? '✓ Whitelisted' : '+ Whitelist';
      wlBtn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        this.barHandlers.get(bar)?.onToggleWhitelist();
      });
      actionsWrap.appendChild(wlBtn);
    }

    const toggleBtn = doc.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className =
      state === 'collapsed' ? 'sls-btn sls-btn-open' : 'sls-btn sls-btn-hide';
    toggleBtn.setAttribute('aria-expanded', state === 'open' ? 'true' : 'false');
    toggleBtn.textContent = state === 'collapsed' ? 'Open' : 'Hide';
    toggleBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.barHandlers.get(bar)?.onToggleOpen();
    });
    actionsWrap.appendChild(toggleBtn);

    bar.appendChild(metaWrap);
    bar.appendChild(actionsWrap);
  }
}
