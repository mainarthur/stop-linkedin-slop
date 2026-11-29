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
    const shells = root.querySelectorAll<HTMLElement>(
      '.sls-gate-shell[data-sls-ui="true"], .sls-gate-bar[data-sls-ui="true"], .sls-gate-overlay[data-sls-ui="true"]'
    );
    shells.forEach((shell) => shell.remove());
    const gated = root.querySelectorAll<HTMLElement>('[data-sls-gated]');
    gated.forEach((el) => {
      el.removeAttribute('data-sls-gated');
      el.removeAttribute('data-sls-kind');
    });
  }

  private createMetaAndActions(
    doc: Document,
    shell: HTMLElement,
    input: GateBarRenderInput
  ): { metaWrap: HTMLElement; actionsWrap: HTMLElement } {
    const {
      kind,
      state,
      displayLabel,
      isPromoted,
      isRepost,
      isUnread,
      isWhitelisted,
      whitelistEntry,
    } = input;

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

    const toggleBtn = doc.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className =
      state === 'collapsed' ? 'sls-btn sls-btn-open' : 'sls-btn sls-btn-hide';
    toggleBtn.setAttribute('aria-expanded', state === 'open' ? 'true' : 'false');
    toggleBtn.textContent = state === 'collapsed' ? 'Show' : 'Hide';
    toggleBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.barHandlers.get(shell)?.onToggleOpen();
    });

    const appendWhitelistButton = () => {
      if (!whitelistEntry) return;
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
        this.barHandlers.get(shell)?.onToggleWhitelist();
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

    if (kind === 'notification' && state === 'collapsed') {
      actionsWrap.dataset.slsKind = 'notification';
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
    let shell = Array.from(card.children).find(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        child.getAttribute('data-sls-ui') === 'true' &&
        (child.classList.contains('sls-gate-shell') ||
          child.classList.contains('sls-gate-bar') ||
          child.classList.contains('sls-gate-overlay'))
    );

    if (!shell) {
      shell = doc.createElement('div');
      shell.setAttribute('data-sls-ui', 'true');
      card.prepend(shell);
    }

    shell.className =
      state === 'collapsed' ? 'sls-gate-shell sls-gate-overlay' : 'sls-gate-shell sls-gate-bar';

    this.barHandlers.set(shell, { onToggleOpen, onToggleWhitelist });

    const sig = `${kind}|${state}|${displayLabel}|${isPromoted}|${isRepost}|${isUnread}|${isWhitelisted}|${whitelistEntry?.id ?? ''}`;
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
