import { RouteKind } from '../shared/routes';
import { ExtensionSettings } from '../shared/settings';

const COMPOSER_SELECTORS = [
  '.share-box-feed-entry__closed-share-box',
  '[data-view-name="share-box"]',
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

    const header = doc.createElement('div');
    header.className = 'sls-placeholder-header';

    const title = doc.createElement('h2');
    title.className = 'sls-placeholder-title';
    title.textContent = 'Feed blocked';
    header.appendChild(title);

    if (settings.networkBlocking) {
      const pill = doc.createElement('span');
      pill.className = 'sls-badge sls-badge-net';
      pill.textContent = 'Network blocked';
      header.appendChild(pill);
    }

    const body = doc.createElement('p');
    body.className = 'sls-placeholder-subtitle';
    body.textContent =
      'Search, messaging, notifications, jobs, profiles, and Start a post remain active.';

    const actions = doc.createElement('div');
    actions.className = 'sls-placeholder-actions';

    const switchBtn = doc.createElement('button');
    switchBtn.type = 'button';
    switchBtn.className = 'sls-btn sls-btn-open';
    switchBtn.textContent = 'Switch to Per-post gate';
    switchBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onSwitchToGate();
    });
    actions.appendChild(switchBtn);

    card.appendChild(header);
    card.appendChild(body);
    card.appendChild(actions);
  }

  const composer = mainEl.querySelector<HTMLElement>(COMPOSER_SELECTORS);
  if (composer && composer.parentElement) {
    if (composer.nextElementSibling !== card) {
      composer.insertAdjacentElement('afterend', card);
    }
  } else if (!card.isConnected) {
    mainEl.prepend(card);
  }
}
