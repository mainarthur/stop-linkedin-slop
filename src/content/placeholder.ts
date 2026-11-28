import { RouteKind } from '../shared/routes';
import { ExtensionSettings } from '../shared/settings';
import { FEED_CONTAINER_SELECTORS } from './selectors';

const COMPOSER_SELECTORS = [
  '.share-box-feed-entry__closed-share-box',
  '[data-view-name*="share-box"]',
  '[data-testid*="share-box"]',
  '.share-box-feed-entry__top-bar',
].join(', ');

export function syncFullBlockPlaceholder(
  doc: Document,
  settings: ExtensionSettings,
  route: RouteKind,
  onSwitchToGate: () => void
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
  const stateKey = settings.networkBlocking ? 'net-1' : 'net-0';

  if (!existing) {
    card.className = 'sls-placeholder-card';
    card.setAttribute('data-sls-ui', 'true');
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', 'LinkedIn feed blocked');
  }

  if (card.dataset.slsState !== stateKey) {
    card.dataset.slsState = stateKey;
    card.replaceChildren();

    const info = doc.createElement('div');
    info.className = 'sls-placeholder-info';

    const title = doc.createElement('span');
    title.className = 'sls-placeholder-title';
    title.textContent = 'Feed blocked';
    info.appendChild(title);

    const meta = doc.createElement('span');
    meta.className = 'sls-placeholder-meta';
    meta.textContent = settings.networkBlocking
      ? 'Network blocked · Search, messaging, and profiles active'
      : 'Search, messaging, and profiles active';
    info.appendChild(meta);

    const actions = doc.createElement('div');
    actions.className = 'sls-placeholder-actions';

    const switchBtn = doc.createElement('button');
    switchBtn.type = 'button';
    switchBtn.className = 'sls-btn sls-btn-secondary';
    switchBtn.title = 'Switch to Per-post gate';
    switchBtn.textContent = 'Per-post gate';
    switchBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onSwitchToGate();
    });
    actions.appendChild(switchBtn);

    card.appendChild(info);
    card.appendChild(actions);
  }

  const composer = mainEl.querySelector<HTMLElement>(COMPOSER_SELECTORS);
  if (composer && composer.parentElement) {
    if (composer.nextElementSibling !== card) {
      composer.insertAdjacentElement('afterend', card);
    }
    return;
  }

  const feedContainer = doc.querySelector<HTMLElement>(FEED_CONTAINER_SELECTORS.join(', '));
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
