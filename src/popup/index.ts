import {
  BlockingMode,
  ExtensionSettings,
  loadSettings,
  saveSettings,
  subscribeSettings,
} from '../shared/settings';
import { parseWhitelistInput } from '../shared/whitelist';

const MODE_LABELS: Record<BlockingMode, string> = {
  'full-block': 'Full Block',
  'per-post': 'Per-post gate',
  off: 'Off',
};

const MODE_HINTS: Record<BlockingMode, string> = {
  'full-block':
    'Hides all home feed posts while keeping search, messaging, notifications, jobs, and profiles working.',
  'per-post':
    'Covers each post with a skeleton overlay and Show / Hide + Whitelist buttons; whitelisted authors open automatically.',
  off: 'All Stop LI Slop blockers and overlays are paused.',
};

export class PopupController {
  private settings!: ExtensionSettings;
  private unsubscribe: (() => void) | null = null;

  constructor(private readonly doc: Document) {}

  public async init(): Promise<void> {
    this.settings = await loadSettings();
    this.bindEvents();
    this.render();
    this.unsubscribe = subscribeSettings((next) => {
      this.settings = next;
      this.render();
    });
  }

  public destroy(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
  }

  private bindEvents(): void {
    const modeButtons = this.doc.querySelectorAll<HTMLButtonElement>('.seg-btn[data-mode]');
    modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode as BlockingMode | undefined;
        if (!mode) return;
        void this.update({ mode });
      });
    });

    this.bindCheckbox('opt-gate-notifs-per-post', 'gateNotificationsInPerPost');
    this.bindCheckbox('opt-gate-notifs-full', 'gateNotificationsInFullBlock');
    this.bindCheckbox('opt-hide-authors', 'hideAuthorNames');
    this.bindCheckbox('opt-hide-news', 'hideNews');
    this.bindCheckbox('opt-hide-puzzles', 'hidePuzzles');
    this.bindCheckbox('opt-hide-recs', 'hideSidebarRecommendations');

    const form = this.doc.getElementById('whitelist-form') as HTMLFormElement | null;
    const input = this.doc.getElementById('whitelist-input') as HTMLInputElement | null;
    const errorEl = this.doc.getElementById('whitelist-error');

    input?.addEventListener('input', () => {
      if (errorEl) {
        errorEl.hidden = true;
        errorEl.textContent = '';
      }
    });

    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      if (this.settings.mode !== 'per-post' || !input) return;
      const entry = parseWhitelistInput(input.value);
      if (!entry) {
        if (errorEl) {
          errorEl.textContent =
            'Enter an author name, slug (e.g. in/jane-doe), or LinkedIn profile URL.';
          errorEl.hidden = false;
        }
        return;
      }
      if (errorEl) {
        errorEl.hidden = true;
        errorEl.textContent = '';
      }
      const nextList = [
        ...this.settings.whitelist.filter((w) => w.id !== entry.id),
        entry,
      ];
      input.value = '';
      void this.update({ whitelist: nextList });
    });
  }

  private bindCheckbox(
    elementId: string,
    key: keyof Omit<ExtensionSettings, 'mode' | 'whitelist'>
  ): void {
    const el = this.doc.getElementById(elementId) as HTMLInputElement | null;
    el?.addEventListener('change', () => {
      void this.update({ [key]: el.checked });
    });
  }

  private async update(patch: Partial<ExtensionSettings>): Promise<void> {
    this.settings = await saveSettings(patch);
    this.render();
  }

  public render(): void {
    const pill = this.doc.getElementById('mode-pill');
    if (pill) {
      pill.textContent = MODE_LABELS[this.settings.mode];
    }

    const hint = this.doc.getElementById('mode-hint');
    if (hint) {
      hint.textContent = MODE_HINTS[this.settings.mode];
    }

    const modeButtons = this.doc.querySelectorAll<HTMLButtonElement>('.seg-btn[data-mode]');
    modeButtons.forEach((btn) => {
      const checked = btn.dataset.mode === this.settings.mode;
      btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    });

    const isOff = this.settings.mode === 'off';
    const isFullBlock = this.settings.mode === 'full-block';
    const isPerPost = this.settings.mode === 'per-post';
    const hideAuthorsEnabled =
      isPerPost || (isFullBlock && this.settings.gateNotificationsInFullBlock);

    this.setSectionDisabled('section-gate', isOff);
    this.setSectionDisabled('section-rail', isOff);
    this.setSectionDisabled('section-puzzles', isOff);
    this.setSectionDisabled('section-whitelist', !isPerPost);

    this.setCheckbox(
      'opt-gate-notifs-per-post',
      this.settings.gateNotificationsInPerPost,
      !isPerPost
    );
    this.setCheckbox(
      'opt-gate-notifs-full',
      this.settings.gateNotificationsInFullBlock,
      !isFullBlock
    );
    this.setCheckbox('opt-hide-authors', this.settings.hideAuthorNames, !hideAuthorsEnabled);
    this.setCheckbox('opt-hide-news', this.settings.hideNews, isOff);
    this.setCheckbox('opt-hide-puzzles', this.settings.hidePuzzles, isOff);
    this.setCheckbox('opt-hide-recs', this.settings.hideSidebarRecommendations, isOff);

    const wlInput = this.doc.getElementById('whitelist-input') as HTMLInputElement | null;
    if (wlInput) {
      wlInput.disabled = !isPerPost;
    }
    const wlSubmit = this.doc.querySelector<HTMLButtonElement>(
      '#whitelist-form button[type="submit"]'
    );
    if (wlSubmit) {
      wlSubmit.disabled = !isPerPost;
    }

    this.renderWhitelist();
  }

  private setSectionDisabled(id: string, disabled: boolean): void {
    const section = this.doc.getElementById(id);
    if (!section) return;
    section.classList.toggle('is-disabled', disabled);
    if (disabled) {
      section.setAttribute('aria-disabled', 'true');
    } else {
      section.removeAttribute('aria-disabled');
    }
  }

  private setCheckbox(id: string, checked: boolean, disabled: boolean): void {
    const el = this.doc.getElementById(id) as HTMLInputElement | null;
    if (!el) return;
    el.checked = checked;
    el.disabled = disabled;
    const row = el.closest('.toggle-row');
    if (row) {
      row.classList.toggle('is-disabled', disabled);
      if (disabled) {
        row.setAttribute('aria-disabled', 'true');
      } else {
        row.removeAttribute('aria-disabled');
      }
    }
  }

  private renderWhitelist(): void {
    const listEl = this.doc.getElementById('whitelist-list');
    const emptyEl = this.doc.getElementById('whitelist-empty');
    if (!listEl) return;

    listEl.replaceChildren();
    const items = this.settings.whitelist;
    const isPerPost = this.settings.mode === 'per-post';

    if (emptyEl) {
      emptyEl.style.display = items.length === 0 ? 'block' : 'none';
    }

    for (const entry of items) {
      const chip = this.doc.createElement('span');
      chip.className = 'wl-chip';
      chip.title = entry.id;

      const label = this.doc.createElement('span');
      label.className = 'wl-chip-label';
      label.textContent = entry.label;

      const removeBtn = this.doc.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'wl-chip-remove';
      removeBtn.disabled = !isPerPost;
      removeBtn.setAttribute('aria-label', `Remove ${entry.label}`);
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        if (this.settings.mode !== 'per-post') return;
        const nextList = this.settings.whitelist.filter((w) => w.id !== entry.id);
        void this.update({ whitelist: nextList });
      });

      chip.appendChild(label);
      chip.appendChild(removeBtn);
      listEl.appendChild(chip);
    }
  }
}

const runtimeId =
  (globalThis as { browser?: { runtime?: { id?: string } } }).browser?.runtime?.id ??
  (globalThis as { chrome?: { runtime?: { id?: string } } }).chrome?.runtime?.id;

if (typeof document !== 'undefined' && runtimeId) {
  const controller = new PopupController(document);
  void controller.init();
}
