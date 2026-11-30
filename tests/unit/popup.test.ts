import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PopupController } from '../../src/popup/index';
import { DEFAULT_SETTINGS, STORAGE_KEY } from '../../src/shared/settings';
import { STATS_STORAGE_KEY } from '../../src/shared/stats';

const popupHtml = fs.readFileSync(
  path.resolve(process.cwd(), 'src/popup/popup.html'),
  'utf8'
);

function checkbox(id: string): HTMLInputElement {
  return document.getElementById(id) as HTMLInputElement;
}

describe('PopupController', () => {
  let store: Record<string, unknown>;

  beforeEach(() => {
    store = {
      [STORAGE_KEY]: { ...DEFAULT_SETTINGS },
      [STATS_STORAGE_KEY]: {
        fullBlockStartedAt: Date.now() - 3 * 86_400_000,
        hiddenPostsTotal: 12,
        hiddenPostsToday: 4,
        todayDate: new Date().toISOString().slice(0, 10),
      },
    };
    document.documentElement.innerHTML = popupHtml;

    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: {
        local: {
          get: async (key: string) => ({ [key]: store[key] }),
          set: async (payload: Record<string, unknown>) => {
            Object.assign(store, payload);
          },
        },
        sync: {
          get: async (key: string) => ({ [key]: store[key] }),
          set: async (payload: Record<string, unknown>) => {
            Object.assign(store, payload);
          },
        },
        onChanged: {
          addListener: () => {},
          removeListener: () => {},
        },
      },
    };
  });

  it('renders focus analytics, toggles drawer settings per mode, exports/imports JSON, and supports RTL', async () => {
    const controller = new PopupController(document);
    await controller.init();

    const wlInput = document.getElementById('whitelist-input') as HTMLInputElement;
    const wlSubmit = document.querySelector(
      '#whitelist-form button[type="submit"]'
    ) as HTMLButtonElement;
    const wlSection = document.getElementById('section-whitelist') as HTMLElement;
    const drawer = document.getElementById('settings-drawer') as HTMLDetailsElement;

    // 1. Default Full Block mode: analytics shows both days streak & posts hidden, whitelist hidden, drawer collapsed
    expect(document.getElementById('mode-pill')?.textContent).toBe('Full Block');
    expect(document.getElementById('mode-pill')?.getAttribute('data-mode')).toBe('full-block');
    expect((document.getElementById('stats-active') as HTMLElement).hidden).toBe(false);
    expect((document.getElementById('stats-paused') as HTMLElement).hidden).toBe(true);
    expect(document.getElementById('stat-days-value')?.textContent).toBe('3');
    expect(document.getElementById('stat-days-label')?.textContent).toBe(
      'Days without LinkedIn slop'
    );
    expect(document.getElementById('stat-posts-value')?.textContent).toBe('12');
    expect(document.getElementById('stat-posts-label')?.textContent).toBe('Posts hidden');
    expect(wlSection.hidden).toBe(true);
    expect(drawer.open).toBe(false);

    expect(checkbox('opt-hide-notifs-full').disabled).toBe(false);
    expect(checkbox('opt-hide-notifs-per-post').disabled).toBe(true);
    expect(checkbox('opt-hide-authors').disabled).toBe(true);
    expect(checkbox('opt-hide-news').disabled).toBe(false);
    expect(checkbox('opt-hide-recs').disabled).toBe(false);
    expect(checkbox('opt-hide-puzzles').disabled).toBe(false);
    expect(wlInput.disabled).toBe(true);
    expect(wlSubmit.disabled).toBe(true);

    // Enabling Full Block notification hiding unlocks Hide author names
    checkbox('opt-hide-notifs-full').checked = true;
    checkbox('opt-hide-notifs-full').dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 10));
    expect(checkbox('opt-hide-authors').disabled).toBe(false);

    // 2. Switch to Per-post hiding via ArrowRight keyboard navigation
    const fullBtn = document.querySelector('.seg-btn[data-mode="full-block"]') as HTMLButtonElement;
    const perPostBtn = document.querySelector('.seg-btn[data-mode="per-post"]') as HTMLButtonElement;
    fullBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await new Promise((r) => setTimeout(r, 10));

    expect(document.getElementById('mode-pill')?.textContent).toBe('Per-post hiding');
    expect((document.getElementById('stats-active') as HTMLElement).hidden).toBe(false);
    expect(document.getElementById('stat-days-value')?.textContent).toBe('3');
    expect(document.getElementById('stat-days-label')?.textContent).toBe(
      'Days without LinkedIn slop'
    );
    expect(document.getElementById('stat-posts-value')?.textContent).toBe('12');
    expect(document.getElementById('stat-posts-label')?.textContent).toBe('Posts hidden');
    expect(wlSection.hidden).toBe(false);
    expect(perPostBtn.tabIndex).toBe(0);
    expect(fullBtn.tabIndex).toBe(-1);
    expect((store[STORAGE_KEY] as { mode: string }).mode).toBe('per-post');
    expect(checkbox('opt-hide-notifs-per-post').disabled).toBe(false);
    expect(checkbox('opt-hide-notifs-full').disabled).toBe(true);
    expect(checkbox('opt-hide-authors').disabled).toBe(false);
    expect(wlInput.disabled).toBe(false);
    expect(wlSubmit.disabled).toBe(false);

    // Toggle Hide author names on & Hide Puzzles off concurrently without waiting between clicks
    checkbox('opt-hide-authors').checked = true;
    checkbox('opt-hide-authors').dispatchEvent(new Event('change'));
    checkbox('opt-hide-puzzles').checked = false;
    checkbox('opt-hide-puzzles').dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 20));

    expect((store[STORAGE_KEY] as { hideAuthorNames: boolean }).hideAuthorNames).toBe(true);
    expect((store[STORAGE_KEY] as { hidePuzzles: boolean }).hidePuzzles).toBe(false);

    // Add both display name and LinkedIn URL to whitelist
    const form = document.getElementById('whitelist-form') as HTMLFormElement;
    wlInput.value = 'Ada Lovelace';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((r) => setTimeout(r, 10));

    wlInput.value = 'https://www.linkedin.com/in/linus-torvalds/';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((r) => setTimeout(r, 10));

    // Duplicate entry shows inline feedback without duplicating
    wlInput.value = 'Ada Lovelace';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    const errorEl = document.getElementById('whitelist-error');
    expect(errorEl?.hidden).toBe(false);
    expect(errorEl?.textContent).toBe('Already in whitelist.');
    expect(document.getElementById('whitelist-count')?.textContent).toBe('(2)');

    const chips = Array.from(document.querySelectorAll('.wl-chip-label')).map(
      (el) => el.textContent
    );
    expect(chips).toEqual(['Ada Lovelace', 'in/linus-torvalds']);
    expect((document.querySelector('.wl-chip-remove') as HTMLButtonElement).disabled).toBe(false);

    // 3. Switch to Off mode -> shows paused analytics card, hides whitelist, disables drawer settings
    (document.querySelector('.seg-btn[data-mode="off"]') as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 10));

    expect(document.getElementById('mode-pill')?.getAttribute('data-mode')).toBe('off');
    expect((document.getElementById('stats-active') as HTMLElement).hidden).toBe(true);
    expect((document.getElementById('stats-paused') as HTMLElement).hidden).toBe(false);
    expect(document.getElementById('stat-paused-value')?.textContent).toBe('—');
    expect(document.getElementById('stat-paused-label')?.textContent).toBe('Protection paused');
    expect(wlSection.hidden).toBe(true);
    expect(document.getElementById('section-hiding')?.classList.contains('is-disabled')).toBe(true);
    expect(
      document.getElementById('section-distractions')?.classList.contains('is-disabled')
    ).toBe(true);
    expect(checkbox('opt-hide-authors').checked).toBe(true);

    // 4. Backup & Data: Export JSON, Reset stats, and Import JSON
    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });

    (document.getElementById('btn-export-settings') as HTMLButtonElement).click();
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(document.getElementById('backup-status')?.textContent).toBe('Settings exported.');

    (document.getElementById('btn-reset-stats') as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 10));
    expect((store[STATS_STORAGE_KEY] as { hiddenPostsTotal: number }).hiddenPostsTotal).toBe(0);
    expect(document.getElementById('backup-status')?.textContent).toBe('Stats reset.');

    const fileInput = document.getElementById('import-file-input') as HTMLInputElement;
    const importPayload = JSON.stringify({
      schemaVersion: 1,
      app: 'stop-linkedin-slop',
      settings: { ...DEFAULT_SETTINGS, mode: 'per-post', hideNews: false },
      stats: { hiddenPostsTotal: 42, hiddenPostsToday: 9, todayDate: new Date().toISOString().slice(0, 10), fullBlockStartedAt: null },
    });
    const fakeFile = { text: async () => importPayload } as unknown as File;
    Object.defineProperty(fileInput, 'files', { configurable: true, value: [fakeFile] });
    fileInput.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 20));

    expect((store[STORAGE_KEY] as { mode: string }).mode).toBe('per-post');
    expect(document.getElementById('stat-posts-value')?.textContent).toBe('42');
    expect(document.getElementById('backup-status')?.textContent).toBe('Settings imported.');

    // 5. Setting descriptions: inline under each setting with aria-describedby wiring and localization
    expect(document.querySelectorAll('.info-tip-btn')).toHaveLength(0);
    const controlToDesc: Array<[string, string]> = [
      ['opt-hide-notifs-per-post', 'tip-hide-notifs-per-post'],
      ['opt-hide-notifs-full', 'tip-hide-notifs-full'],
      ['opt-hide-authors', 'tip-hide-authors'],
      ['opt-hide-news', 'tip-hide-news'],
      ['opt-hide-recs', 'tip-hide-recs'],
      ['opt-hide-puzzles', 'tip-hide-puzzles'],
      ['opt-language', 'tip-language'],
    ];
    for (const [controlId, descId] of controlToDesc) {
      const control = document.getElementById(controlId);
      const desc = document.getElementById(descId);
      expect(control?.getAttribute('aria-describedby')).toBe(descId);
      expect(desc?.classList.contains('setting-desc')).toBe(true);
      expect(desc?.textContent?.trim().length).toBeGreaterThan(10);
    }

    // 6. Language selector: lists auto + 36 languages, switches to RTL Arabic, and restores LTR
    const langSelect = document.getElementById('opt-language') as HTMLSelectElement;
    expect(langSelect.options).toHaveLength(37);

    langSelect.value = 'ar';
    langSelect.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 10));

    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect((store[STORAGE_KEY] as { language: string }).language).toBe('ar');
    expect(document.getElementById('mode-pill')?.textContent).toBe('تغطية كل منشور');
    expect(document.getElementById('tip-hide-news')?.textContent).not.toContain('Trending Now');

    langSelect.value = 'auto';
    langSelect.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 10));

    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');

    controller.destroy();
  });
});
