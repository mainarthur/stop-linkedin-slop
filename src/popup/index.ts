import { getUiLanguage, isExtensionRuntime } from '../shared/browser-api';
import { parseBackupJson, serializeBackupJson } from '../shared/backup';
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
import {
  ExtensionStats,
  getFullBlockDays,
  loadStats,
  resetStats,
  saveStatsSnapshot,
  subscribeStats,
  syncStatsForMode,
} from '../shared/stats';
import { parseWhitelistInput } from '../shared/whitelist';

export class PopupController {
  private settings!: ExtensionSettings;
  private stats!: ExtensionStats;
  private unsubscribeSettings: (() => void) | null = null;
  private unsubscribeStats: (() => void) | null = null;
  private lastRenderKey: string | null = null;

  constructor(private readonly doc: Document) {}

  public async init(): Promise<void> {
    const [loadedSettings, loadedStats] = await Promise.all([loadSettings(), loadStats()]);
    this.settings = loadedSettings;
    this.stats =
      loadedSettings.mode !== 'off' && loadedStats.fullBlockStartedAt === null
        ? await syncStatsForMode(loadedSettings.mode)
        : loadedStats;

    this.populateLanguageOptions();
    this.bindEvents();
    this.render();

    this.unsubscribeSettings = subscribeSettings((next) => {
      this.settings = next;
      this.render();
    });
    this.unsubscribeStats = subscribeStats((nextStats) => {
      this.stats = nextStats;
      this.render();
    });
  }

  public destroy(): void {
    this.unsubscribeSettings?.();
    this.unsubscribeSettings = null;
    this.unsubscribeStats?.();
    this.unsubscribeStats = null;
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

  private showBackupStatus(text: string, isError = false): void {
    const statusEl = this.doc.getElementById('backup-status');
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = isError ? 'error-text' : 'hint-text';
    statusEl.hidden = false;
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

    this.bindCheckbox('opt-hide-notifs-per-post', 'hideNotificationsInPerPost');
    this.bindCheckbox('opt-hide-notifs-full', 'hideNotificationsInFullBlock');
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

    const exportBtn = this.doc.getElementById('btn-export-settings');
    exportBtn?.addEventListener('click', () => {
      this.handleExport();
    });

    const importBtn = this.doc.getElementById('btn-import-settings');
    const fileInput = this.doc.getElementById('import-file-input') as HTMLInputElement | null;
    importBtn?.addEventListener('click', () => {
      if (!fileInput) return;
      fileInput.value = '';
      fileInput.click();
    });

    fileInput?.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      void this.handleImportFile(file);
    });

    const resetBtn = this.doc.getElementById('btn-reset-stats');
    resetBtn?.addEventListener('click', () => {
      void this.handleResetStats();
    });
  }

  private handleExport(): void {
    const json = serializeBackupJson(this.settings, this.stats);
    const urlApi = this.doc.defaultView?.URL ?? globalThis.URL;
    if (typeof urlApi?.createObjectURL === 'function') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = urlApi.createObjectURL(blob);
      const link = this.doc.createElement('a');
      link.href = url;
      link.download = 'stop-linkedin-slop-settings.json';
      link.style.display = 'none';
      this.doc.body?.appendChild(link);
      link.click();
      link.remove();
      urlApi.revokeObjectURL?.(url);
    }
    const { messages } = this.getMessages();
    this.showBackupStatus(messages.backupExported);
  }

  private async handleImportFile(file: File): Promise<void> {
    const { messages } = this.getMessages();
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      if (!parsed) {
        this.showBackupStatus(messages.backupImportError, true);
        return;
      }
      this.settings = await saveSettings(parsed.settings);
      if (parsed.stats) {
        this.stats = await saveStatsSnapshot(parsed.stats);
      } else {
        this.stats = await syncStatsForMode(this.settings.mode);
      }
      this.render();
      this.showBackupStatus(this.getMessages().messages.backupImported);
    } catch {
      this.showBackupStatus(messages.backupImportError, true);
    }
  }

  private async handleResetStats(): Promise<void> {
    this.stats = await resetStats(this.settings.mode);
    this.render();
    const { messages } = this.getMessages();
    this.showBackupStatus(messages.statsResetDone);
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
    const prevMode = this.settings.mode;
    this.settings = await saveSettings(patch);
    if (this.settings.mode !== prevMode) {
      this.stats = await syncStatsForMode(this.settings.mode);
    }
    this.render();
  }

  private renderStats(activeLocale: string): void {
    const { messages } = this.getMessages();
    const numFmt = new Intl.NumberFormat(activeLocale);
    const card = this.doc.getElementById('section-stats');
    if (card) {
      card.dataset.mode = this.settings.mode;
    }

    const activeGrid = this.doc.getElementById('stats-active');
    const pausedBox = this.doc.getElementById('stats-paused');
    const isOff = this.settings.mode === 'off';

    if (activeGrid) activeGrid.hidden = isOff;
    if (pausedBox) pausedBox.hidden = !isOff;

    if (!isOff) {
      const days = getFullBlockDays(this.stats);
      this.setText('stat-days-value', numFmt.format(days));
      this.setText('stat-days-label', messages.statsDaysLabel);
      this.setText('stat-posts-value', numFmt.format(this.stats.hiddenPostsTotal));
      this.setText('stat-posts-label', messages.statsHiddenPostsLabel);

      const parts: string[] = [];
      if (this.settings.mode === 'full-block') {
        parts.push(days === 0 ? messages.statsDaysSubToday : messages.statsDaysSubStreak);
      }
      if (this.settings.mode === 'per-post' || this.stats.hiddenPostsToday > 0) {
        parts.push(
          formatMessage(messages.statsHiddenToday, {
            count: numFmt.format(this.stats.hiddenPostsToday),
          })
        );
      }
      if (this.settings.mode === 'per-post' && this.settings.whitelist.length > 0) {
        parts.push(
          formatMessage(messages.statsWhitelistedCount, {
            count: numFmt.format(this.settings.whitelist.length),
          })
        );
      }
      this.setText('stat-secondary', parts.join(' · '));
      return;
    }

    this.setText('stat-paused-value', '—');
    this.setText('stat-paused-label', messages.statsPausedLabel);
    const secondary =
      this.stats.hiddenPostsTotal > 0
        ? formatMessage(messages.statsTotalHidden, {
            count: numFmt.format(this.stats.hiddenPostsTotal),
          })
        : messages.statsPausedSub;
    this.setText('stat-secondary', secondary);
  }

  public render(): void {
    const { activeLocale, messages } = this.getMessages();
    const renderKey = `${activeLocale}|${JSON.stringify(this.settings)}|${JSON.stringify(this.stats)}`;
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
    this.setText('settings-drawer-label', messages.settingsDrawerLabel);
    this.setText('hiding-label', messages.hidingSectionLabel);
    this.setText('lbl-hide-notifs-per-post', messages.optHideNotifsPerPost);
    this.setText('lbl-hide-notifs-full', messages.optHideNotifsFull);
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
    this.setText('backup-label', messages.backupSectionLabel);
    this.setText('btn-export-settings', messages.btnExport);
    this.setText('btn-import-settings', messages.btnImport);
    this.setText('btn-reset-stats', messages.btnResetStats);

    this.setText('tip-hide-notifs-per-post', messages.tipHideNotifsPerPost);
    this.setText('tip-hide-notifs-full', messages.tipHideNotifsFull);
    this.setText('tip-hide-authors', messages.tipHideAuthors);
    this.setText('tip-hide-news', messages.tipHideNews);
    this.setText('tip-hide-recs', messages.tipHideRecs);
    this.setText('tip-hide-puzzles', messages.tipHidePuzzles);
    this.setText('tip-language', messages.tipLanguage);

    this.renderStats(activeLocale);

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
        btn.title = modeHints[mode];
      }
      const checked = mode === this.settings.mode;
      btn.setAttribute('aria-checked', checked ? 'true' : 'false');
      btn.tabIndex = checked ? 0 : -1;
    });

    const isOff = this.settings.mode === 'off';
    const isFullBlock = this.settings.mode === 'full-block';
    const isPerPost = this.settings.mode === 'per-post';
    const hideAuthorsEnabled =
      isPerPost || (isFullBlock && this.settings.hideNotificationsInFullBlock);

    const hidingHint = this.doc.getElementById('hiding-hint');
    if (hidingHint) {
      if (isOff) {
        hidingHint.textContent = messages.hidingHintOff;
      } else if (isFullBlock) {
        hidingHint.textContent = this.settings.hideNotificationsInFullBlock
          ? messages.hidingHintFullBlockActive
          : messages.hidingHintFullBlockInactive;
      } else {
        hidingHint.textContent = messages.hidingHintPerPost;
      }
    }

    this.setSectionDisabled('section-hiding', isOff);
    this.setSectionDisabled('section-distractions', isOff);
    this.setSectionDisabled('section-whitelist', !isPerPost);

    const whitelistSection = this.doc.getElementById('section-whitelist');
    if (whitelistSection) {
      whitelistSection.hidden = !isPerPost;
    }

    this.setCheckbox(
      'opt-hide-notifs-per-post',
      this.settings.hideNotificationsInPerPost,
      !isPerPost
    );
    this.setCheckbox(
      'opt-hide-notifs-full',
      this.settings.hideNotificationsInFullBlock,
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
    const item = el.closest('.setting-item');
    if (item) {
      item.classList.toggle('is-disabled', disabled);
      if (disabled) {
        item.setAttribute('aria-disabled', 'true');
      } else {
        item.removeAttribute('aria-disabled');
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
