import { getUiLanguage, isExtensionRuntime } from '../shared/browser-api';
import {
  LOCALE_INFO,
  LanguagePreference,
  SUPPORTED_LOCALES,
  formatMessage,
  getLocaleDir,
  resolvePreferredLocale,
} from '../shared/i18n/locales';
import { getPopupMessages } from '../shared/i18n/popup-messages';
import {
  BlockingMode,
  ExtensionSettings,
  loadSettings,
  saveSettings,
  subscribeSettings,
} from '../shared/settings';
import { parseWhitelistInput } from '../shared/whitelist';

export class PopupController {
  private settings!: ExtensionSettings;
  private unsubscribe: (() => void) | null = null;
  private lastRenderKey: string | null = null;

  constructor(private readonly doc: Document) {}

  public async init(): Promise<void> {
    this.settings = await loadSettings();
    this.populateLanguageOptions();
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

  private populateLanguageOptions(): void {
    const select = this.doc.getElementById('opt-language') as HTMLSelectElement | null;
    if (!select) return;
    select.replaceChildren();

    const autoOpt = this.doc.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = getPopupMessages('en').languageAuto;
    select.appendChild(autoOpt);

    for (const code of SUPPORTED_LOCALES) {
      const info = LOCALE_INFO[code];
      const opt = this.doc.createElement('option');
      opt.value = code;
      opt.textContent =
        code === 'en' ? info.nativeName : `${info.nativeName} · ${info.englishName}`;
      select.appendChild(opt);
    }
  }

  private getMessages() {
    const activeLocale = resolvePreferredLocale(this.settings.language, getUiLanguage());
    return { activeLocale, messages: getPopupMessages(activeLocale) };
  }

  private setText(id: string, value: string): void {
    const el = this.doc.getElementById(id);
    if (el) el.textContent = value;
  }

  private bindEvents(): void {
    const modeButtons = Array.from(
      this.doc.querySelectorAll<HTMLButtonElement>('.seg-btn[data-mode]')
    );
    modeButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode as BlockingMode | undefined;
        if (!mode) return;
        void this.update({ mode });
      });

      btn.addEventListener('keydown', (event) => {
        const isRtl = this.doc.documentElement.dir === 'rtl';
        let nextIdx = -1;
        if (event.key === 'ArrowDown') {
          nextIdx = (idx + 1) % modeButtons.length;
        } else if (event.key === 'ArrowUp') {
          nextIdx = (idx - 1 + modeButtons.length) % modeButtons.length;
        } else if (event.key === 'ArrowRight') {
          nextIdx = isRtl
            ? (idx - 1 + modeButtons.length) % modeButtons.length
            : (idx + 1) % modeButtons.length;
        } else if (event.key === 'ArrowLeft') {
          nextIdx = isRtl
            ? (idx + 1) % modeButtons.length
            : (idx - 1 + modeButtons.length) % modeButtons.length;
        }
        if (nextIdx === -1) return;
        event.preventDefault();
        const nextBtn = modeButtons[nextIdx];
        const nextMode = nextBtn.dataset.mode as BlockingMode | undefined;
        if (!nextMode) return;
        nextBtn.focus();
        void this.update({ mode: nextMode });
      });
    });

    this.bindCheckbox('opt-gate-notifs-per-post', 'gateNotificationsInPerPost');
    this.bindCheckbox('opt-gate-notifs-full', 'gateNotificationsInFullBlock');
    this.bindCheckbox('opt-hide-authors', 'hideAuthorNames');
    this.bindCheckbox('opt-hide-news', 'hideNews');
    this.bindCheckbox('opt-hide-puzzles', 'hidePuzzles');
    this.bindCheckbox('opt-hide-recs', 'hideSidebarRecommendations');

    const langSelect = this.doc.getElementById('opt-language') as HTMLSelectElement | null;
    langSelect?.addEventListener('change', () => {
      const value = langSelect.value as LanguagePreference;
      void this.update({ language: value });
    });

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
      const { messages } = this.getMessages();
      const entry = parseWhitelistInput(input.value);
      if (!entry) {
        if (errorEl) {
          errorEl.textContent = messages.whitelistErrInvalid;
          errorEl.hidden = false;
        }
        return;
      }
      if (this.settings.whitelist.some((w) => w.id === entry.id)) {
        if (errorEl) {
          errorEl.textContent = messages.whitelistErrDuplicate;
          errorEl.hidden = false;
        }
        return;
      }
      if (errorEl) {
        errorEl.hidden = true;
        errorEl.textContent = '';
      }
      input.value = '';
      void this.update((current) => {
        if (current.whitelist.some((w) => w.id === entry.id)) {
          return {};
        }
        return { whitelist: [...current.whitelist, entry] };
      });
    });
  }

  private bindCheckbox(
    elementId: string,
    key: keyof Omit<ExtensionSettings, 'mode' | 'language' | 'whitelist'>
  ): void {
    const el = this.doc.getElementById(elementId) as HTMLInputElement | null;
    el?.addEventListener('change', () => {
      void this.update({ [key]: el.checked });
    });
  }

  private async update(
    patch:
      | Partial<ExtensionSettings>
      | ((current: ExtensionSettings) => Partial<ExtensionSettings>)
  ): Promise<void> {
    this.settings = await saveSettings(patch);
    this.render();
  }

  public render(): void {
    const { activeLocale, messages } = this.getMessages();
    const renderKey = `${activeLocale}|${JSON.stringify(this.settings)}`;
    if (this.lastRenderKey === renderKey) {
      return;
    }
    this.lastRenderKey = renderKey;

    this.doc.documentElement.lang = activeLocale;
    this.doc.documentElement.dir = getLocaleDir(activeLocale);
    this.doc.title = messages.popupTitle;

    this.setText('popup-title', messages.popupTitle);
    this.setText('popup-subtitle', messages.popupSubtitle);
    this.setText('mode-label', messages.modeSectionLabel);
    this.setText('gate-label', messages.gateSectionLabel);
    this.setText('lbl-gate-notifs-per-post', messages.optGateNotifsPerPost);
    this.setText('lbl-gate-notifs-full', messages.optGateNotifsFull);
    this.setText('lbl-hide-authors', messages.optHideAuthors);
    this.setText('distractions-label', messages.distractionsSectionLabel);
    this.setText('lbl-hide-news', messages.optHideNews);
    this.setText('lbl-hide-recs', messages.optHideRecs);
    this.setText('lbl-hide-puzzles', messages.optHidePuzzles);
    this.setText('distractions-hint', messages.distractionsHint);
    this.setText('whitelist-label', messages.whitelistSectionLabel);
    this.setText('whitelist-add-btn', messages.whitelistAddBtn);
    this.setText('whitelist-empty', messages.whitelistEmptyHint);
    this.setText('lbl-language', messages.languageLabel);
    this.setText('footer-note', messages.footerNote);

    const modeLabels: Record<BlockingMode, string> = {
      'full-block': messages.modeFullBlock,
      'per-post': messages.modePerPost,
      off: messages.modeOff,
    };
    const modeHints: Record<BlockingMode, string> = {
      'full-block': messages.modeHintFullBlock,
      'per-post': messages.modeHintPerPost,
      off: messages.modeHintOff,
    };

    const pill = this.doc.getElementById('mode-pill');
    if (pill) {
      pill.textContent = modeLabels[this.settings.mode];
      pill.dataset.mode = this.settings.mode;
    }

    const hint = this.doc.getElementById('mode-hint');
    if (hint) {
      hint.textContent = modeHints[this.settings.mode];
    }

    const modeButtons = this.doc.querySelectorAll<HTMLButtonElement>('.seg-btn[data-mode]');
    modeButtons.forEach((btn) => {
      const mode = btn.dataset.mode as BlockingMode | undefined;
      if (mode) {
        btn.textContent = modeLabels[mode];
      }
      const checked = mode === this.settings.mode;
      btn.setAttribute('aria-checked', checked ? 'true' : 'false');
      btn.tabIndex = checked ? 0 : -1;
    });

    const isOff = this.settings.mode === 'off';
    const isFullBlock = this.settings.mode === 'full-block';
    const isPerPost = this.settings.mode === 'per-post';
    const hideAuthorsEnabled =
      isPerPost || (isFullBlock && this.settings.gateNotificationsInFullBlock);

    const gateHint = this.doc.getElementById('gate-hint');
    if (gateHint) {
      if (isOff) {
        gateHint.textContent = messages.gateHintOff;
      } else if (isFullBlock) {
        gateHint.textContent = this.settings.gateNotificationsInFullBlock
          ? messages.gateHintFullBlockActive
          : messages.gateHintFullBlockInactive;
      } else {
        gateHint.textContent = messages.gateHintPerPost;
      }
    }

    this.setSectionDisabled('section-gate', isOff);
    this.setSectionDisabled('section-distractions', isOff);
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
      wlInput.placeholder = messages.whitelistPlaceholder;
      wlInput.setAttribute('aria-label', messages.whitelistInputAria);
    }
    const wlSubmit = this.doc.querySelector<HTMLButtonElement>(
      '#whitelist-form button[type="submit"]'
    );
    if (wlSubmit) {
      wlSubmit.disabled = !isPerPost;
    }

    const langSelect = this.doc.getElementById('opt-language') as HTMLSelectElement | null;
    if (langSelect) {
      const autoOption = langSelect.querySelector<HTMLOptionElement>('option[value="auto"]');
      if (autoOption) {
        autoOption.textContent = messages.languageAuto;
      }
      langSelect.value = this.settings.language;
    }

    this.renderWhitelist(messages.whitelistRemoveAria);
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

  private renderWhitelist(removeAriaTemplate: string): void {
    const listEl = this.doc.getElementById('whitelist-list');
    const emptyEl = this.doc.getElementById('whitelist-empty');
    const countEl = this.doc.getElementById('whitelist-count');
    if (!listEl) return;

    listEl.replaceChildren();
    const items = this.settings.whitelist;
    const isPerPost = this.settings.mode === 'per-post';

    if (emptyEl) {
      emptyEl.style.display = items.length === 0 ? 'block' : 'none';
    }
    if (countEl) {
      countEl.hidden = items.length === 0;
      countEl.textContent = items.length > 0 ? `(${items.length})` : '';
    }

    for (const entry of items) {
      const chip = this.doc.createElement('span');
      chip.className = 'wl-chip';
      chip.title = entry.label === entry.id ? entry.id : `${entry.label} · ${entry.id}`;

      const label = this.doc.createElement('span');
      label.className = 'wl-chip-label';
      label.textContent = entry.label;

      const removeBtn = this.doc.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'wl-chip-remove';
      removeBtn.disabled = !isPerPost;
      removeBtn.setAttribute(
        'aria-label',
        formatMessage(removeAriaTemplate, { label: entry.label })
      );
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        if (this.settings.mode !== 'per-post') return;
        void this.update((current) => ({
          whitelist: current.whitelist.filter((w) => w.id !== entry.id),
        }));
      });

      chip.appendChild(label);
      chip.appendChild(removeBtn);
      listEl.appendChild(chip);
    }
  }
}

if (typeof document !== 'undefined' && isExtensionRuntime()) {
  const controller = new PopupController(document);
  void controller.init();
}
