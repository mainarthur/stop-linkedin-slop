import {
  BlockingMode,
  ExtensionSettings,
  loadSettings,
  saveSettings,
  shouldBlockNetwork,
  subscribeSettings,
} from '../shared/settings';
import { parseWhitelistInput } from '../shared/whitelist';

const MODE_LABELS: Record<BlockingMode, string> = {
  'full-block': 'Full Block',
  'per-post': 'Per-post gate',
  off: 'Off',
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
    this.bindCheckbox('opt-gate-notifs-full-block', 'gateNotificationsInFullBlock');
    this.bindCheckbox('opt-hide-authors', 'hideAuthorNames');
    this.bindCheckbox('opt-hide-news', 'hideNews');
    this.bindCheckbox('opt-hide-puzzles', 'hidePuzzles');
    this.bindCheckbox('opt-hide-recs', 'hideSidebarRecommendations');
    this.bindCheckbox('opt-network-blocking', 'networkBlocking');

    const form = this.doc.getElementById('whitelist-form') as HTMLFormElement | null;
    const input = this.doc.getElementById('whitelist-input') as HTMLInputElement | null;
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!input) return;
      const entry = parseWhitelistInput(input.value);
      if (!entry) return;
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

    const modeButtons = this.doc.querySelectorAll<HTMLButtonElement>('.seg-btn[data-mode]');
    modeButtons.forEach((btn) => {
      const checked = btn.dataset.mode === this.settings.mode;
      btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    });

    this.setCheckbox('opt-gate-notifs-per-post', this.settings.gateNotificationsInPerPost);
    this.setCheckbox('opt-gate-notifs-full-block', this.settings.gateNotificationsInFullBlock);
    this.setCheckbox('opt-hide-authors', this.settings.hideAuthorNames);
    this.setCheckbox('opt-hide-news', this.settings.hideNews);
    this.setCheckbox('opt-hide-puzzles', this.settings.hidePuzzles);
    this.setCheckbox('opt-hide-recs', this.settings.hideSidebarRecommendations);
    this.setCheckbox('opt-network-blocking', this.settings.networkBlocking);

    const netStatus = this.doc.getElementById('network-status');
    if (netStatus) {
      if (!this.settings.networkBlocking) {
        netStatus.textContent = 'Disabled — feed requests allowed';
      } else if (shouldBlockNetwork(this.settings)) {
        netStatus.textContent = 'Active — voyagerFeedDashMainFeed blocked';
      } else {
        netStatus.textContent = 'Standby — only active in Full Block mode';
      }
    }

    this.renderWhitelist();
  }

  private setCheckbox(id: string, checked: boolean): void {
    const el = this.doc.getElementById(id) as HTMLInputElement | null;
    if (el) {
      el.checked = checked;
    }
  }

  private renderWhitelist(): void {
    const listEl = this.doc.getElementById('whitelist-list');
    const emptyEl = this.doc.getElementById('whitelist-empty');
    if (!listEl) return;

    listEl.replaceChildren();
    const items = this.settings.whitelist;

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
      removeBtn.setAttribute('aria-label', `Remove ${entry.label}`);
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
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
