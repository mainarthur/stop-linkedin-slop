import { getContentMessages } from '../shared/i18n/content-messages';
import { SupportedLocale, getLocaleDir } from '../shared/i18n/locales';
import { RouteKind } from '../shared/routes';
import { ExtensionSettings } from '../shared/settings';
import { FEED_CONTAINER_SELECTOR_STR, SHARE_BOX_SELECTORS } from './selectors';

const placeholderHandlers = new WeakMap<HTMLElement, () => void>();

export function syncFullBlockPlaceholder(
  doc: Document,
  settings: ExtensionSettings,
  route: RouteKind,
  onSwitchToPerPost: () => void,
  locale: SupportedLocale = 'en'
): void {
  const existing = doc.querySelector<HTMLElement>('.sls-placeholder-card[data-sls-ui="true"]');
  const shouldShow = route === 'home-feed' && settings.mode === 'full-block';

  if (!shouldShow) {
    existing?.remove();
    return;
  }

  const mainEl =
    doc.querySelector<HTMLElement>('main.scaffold-layout__main') ||
    doc.querySelector<HTMLElement>('main') ||
    doc.body;

  if (!mainEl) return;

  const card = existing ?? doc.createElement('section');
  placeholderHandlers.set(card, onSwitchToPerPost);
  const msg = getContentMessages(locale);

  if (!existing) {
    card.className = 'sls-placeholder-card';
    card.setAttribute('data-sls-ui', 'true');
    card.setAttribute('role', 'region');

    const info = doc.createElement('div');
    info.className = 'sls-placeholder-info';

    const title = doc.createElement('span');
    title.className = 'sls-placeholder-title';
    info.appendChild(title);

    const meta = doc.createElement('span');
    meta.className = 'sls-placeholder-meta';
    info.appendChild(meta);

    const actions = doc.createElement('div');
    actions.className = 'sls-placeholder-actions';

    const switchBtn = doc.createElement('button');
    switchBtn.type = 'button';
    switchBtn.className = 'sls-btn';
    switchBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      placeholderHandlers.get(card)?.();
    });
    actions.appendChild(switchBtn);

    card.appendChild(info);
    card.appendChild(actions);
  }

  if (card.dataset.slsLocale !== locale) {
    card.dataset.slsLocale = locale;
    card.setAttribute('dir', getLocaleDir(locale));
    card.setAttribute('lang', locale);
    card.setAttribute('aria-label', msg.placeholderRegionAria);

    const titleEl = card.querySelector('.sls-placeholder-title');
    if (titleEl) titleEl.textContent = msg.placeholderTitle;

    const metaEl = card.querySelector('.sls-placeholder-meta');
    if (metaEl) metaEl.textContent = msg.placeholderMeta;

    const switchBtn = card.querySelector<HTMLButtonElement>('.sls-btn');
    if (switchBtn) {
      switchBtn.title = msg.placeholderSwitchTitle;
      switchBtn.textContent = msg.placeholderSwitchBtn;
    }
  }

  const composer = mainEl.querySelector<HTMLElement>(SHARE_BOX_SELECTORS);
  if (composer) {
    const composerAnchor = composer.closest<HTMLElement>('[role="listitem"]') ?? composer;
    if (composerAnchor.parentElement) {
      if (composerAnchor.nextElementSibling !== card) {
        composerAnchor.insertAdjacentElement('afterend', card);
      }
      return;
    }
  }

  const feedContainer = doc.querySelector<HTMLElement>(FEED_CONTAINER_SELECTOR_STR);
  if (feedContainer && feedContainer.parentElement) {
    if (feedContainer.previousElementSibling !== card) {
      feedContainer.insertAdjacentElement('beforebegin', card);
    }
    return;
  }

  if (!card.isConnected) {
    mainEl.prepend(card);
  }
}
