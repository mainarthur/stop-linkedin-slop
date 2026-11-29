import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { PopupController } from '../../src/popup/index';
import { DEFAULT_SETTINGS, STORAGE_KEY } from '../../src/shared/settings';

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
    store = { [STORAGE_KEY]: { ...DEFAULT_SETTINGS } };
    document.documentElement.innerHTML = popupHtml;

    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: {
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

  it('disables mode-irrelevant settings per mode while preserving saved values', async () => {
    const controller = new PopupController(document);
    await controller.init();

    const wlInput = document.getElementById('whitelist-input') as HTMLInputElement;
    const wlSubmit = document.querySelector(
      '#whitelist-form button[type="submit"]'
    ) as HTMLButtonElement;

    // 1. Default Full Block mode
    expect(document.getElementById('mode-pill')?.textContent).toBe('Full Block');
    expect(document.getElementById('mode-pill')?.getAttribute('data-mode')).toBe('full-block');
    expect(checkbox('opt-gate-notifs-full').disabled).toBe(false);
    expect(checkbox('opt-gate-notifs-per-post').disabled).toBe(true);
    expect(checkbox('opt-hide-authors').disabled).toBe(true);
    expect(checkbox('opt-hide-news').disabled).toBe(false);
    expect(checkbox('opt-hide-recs').disabled).toBe(false);
    expect(checkbox('opt-hide-puzzles').disabled).toBe(false);
    expect(wlInput.disabled).toBe(true);
    expect(wlSubmit.disabled).toBe(true);
    expect(document.getElementById('section-whitelist')?.classList.contains('is-disabled')).toBe(
      true
    );

    // Enabling Full Block notification gating unlocks Hide author names
    checkbox('opt-gate-notifs-full').checked = true;
    checkbox('opt-gate-notifs-full').dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 10));
    expect(checkbox('opt-hide-authors').disabled).toBe(false);

    // 2. Switch to Per-post gate via ArrowRight keyboard navigation
    const fullBtn = document.querySelector('.seg-btn[data-mode="full-block"]') as HTMLButtonElement;
    const gateBtn = document.querySelector('.seg-btn[data-mode="per-post"]') as HTMLButtonElement;
    fullBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await new Promise((r) => setTimeout(r, 10));

    expect(document.getElementById('mode-pill')?.textContent).toBe('Per-post gate');
    expect(document.getElementById('mode-pill')?.getAttribute('data-mode')).toBe('per-post');
    expect(gateBtn.tabIndex).toBe(0);
    expect(fullBtn.tabIndex).toBe(-1);
    expect((store[STORAGE_KEY] as { mode: string }).mode).toBe('per-post');
    expect(checkbox('opt-gate-notifs-per-post').disabled).toBe(false);
    expect(checkbox('opt-gate-notifs-full').disabled).toBe(true);
    expect(checkbox('opt-hide-authors').disabled).toBe(false);
    expect(wlInput.disabled).toBe(false);
    expect(wlSubmit.disabled).toBe(false);
    expect(document.getElementById('section-whitelist')?.classList.contains('is-disabled')).toBe(
      false
    );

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

    // 3. Switch to Off mode -> disables all sections & inputs while preserving saved settings
    (document.querySelector('.seg-btn[data-mode="off"]') as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 10));

    expect(document.getElementById('mode-pill')?.getAttribute('data-mode')).toBe('off');
    expect(document.getElementById('section-gate')?.classList.contains('is-disabled')).toBe(true);
    expect(
      document.getElementById('section-distractions')?.classList.contains('is-disabled')
    ).toBe(true);
    expect(document.getElementById('section-whitelist')?.classList.contains('is-disabled')).toBe(
      true
    );
    expect(checkbox('opt-gate-notifs-per-post').disabled).toBe(true);
    expect(checkbox('opt-gate-notifs-full').disabled).toBe(true);
    expect(checkbox('opt-hide-authors').disabled).toBe(true);
    expect(checkbox('opt-hide-news').disabled).toBe(true);
    expect(checkbox('opt-hide-recs').disabled).toBe(true);
    expect(checkbox('opt-hide-puzzles').disabled).toBe(true);
    expect(wlInput.disabled).toBe(true);
    expect(wlSubmit.disabled).toBe(true);
    expect((document.querySelector('.wl-chip-remove') as HTMLButtonElement).disabled).toBe(true);
    expect(document.querySelectorAll('.wl-chip')).toHaveLength(2);
    expect(checkbox('opt-hide-authors').checked).toBe(true);

    // Switch back to Per-post gate and remove first whitelist entry
    gateBtn.click();
    await new Promise((r) => setTimeout(r, 10));
    (document.querySelector('.wl-chip-remove') as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 10));
    expect(document.querySelectorAll('.wl-chip')).toHaveLength(1);

    // 4. Language selector: lists auto + 36 languages, switches to RTL Arabic, and restores LTR
    const langSelect = document.getElementById('opt-language') as HTMLSelectElement;
    expect(langSelect.options).toHaveLength(37);

    langSelect.value = 'ar';
    langSelect.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 10));

    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect((store[STORAGE_KEY] as { language: string }).language).toBe('ar');
    expect(document.getElementById('mode-pill')?.textContent).toBe('تغطية كل منشور');

    langSelect.value = 'auto';
    langSelect.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 10));

    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');

    controller.destroy();
  });
});
