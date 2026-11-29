import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { PopupController } from '../../src/popup/index';
import { DEFAULT_SETTINGS, STORAGE_KEY } from '../../src/shared/settings';

const popupHtml = fs.readFileSync(
  path.resolve(process.cwd(), 'src/popup/popup.html'),
  'utf8'
);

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

  it('renders defaults, switches mode, toggles options, validates slug whitelist, and removes entries', async () => {
    const controller = new PopupController(document);
    await controller.init();

    expect(document.getElementById('mode-pill')?.textContent).toBe('Full Block');
    expect((document.getElementById('opt-hide-news') as HTMLInputElement).checked).toBe(true);
    expect((document.getElementById('opt-hide-puzzles') as HTMLInputElement).checked).toBe(true);

    // Switch to Whitelist only
    const wlBtn = document.querySelector(
      '.seg-btn[data-mode="whitelist-only"]'
    ) as HTMLButtonElement;
    wlBtn.click();
    await new Promise((r) => setTimeout(r, 10));

    expect(document.getElementById('mode-pill')?.textContent).toBe('Whitelist only');
    expect((store[STORAGE_KEY] as { mode: string }).mode).toBe('whitelist-only');

    // Toggle Hide Puzzles off independently
    const hidePuzzles = document.getElementById('opt-hide-puzzles') as HTMLInputElement;
    hidePuzzles.checked = false;
    hidePuzzles.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 10));
    expect((store[STORAGE_KEY] as { hidePuzzles: boolean }).hidePuzzles).toBe(false);

    // Plain display name shows validation error instead of adding
    const input = document.getElementById('whitelist-input') as HTMLInputElement;
    const form = document.getElementById('whitelist-form') as HTMLFormElement;
    const errorEl = document.getElementById('whitelist-error') as HTMLElement;
    input.value = 'Plain Name';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(errorEl.hidden).toBe(false);
    expect(document.querySelectorAll('.wl-chip').length).toBe(0);

    // Valid LinkedIn URL clears error and adds slug chip
    input.value = 'https://www.linkedin.com/in/linus-torvalds/';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((r) => setTimeout(r, 10));

    expect(errorEl.hidden).toBe(true);
    expect(document.querySelectorAll('.wl-chip').length).toBe(1);
    expect(document.querySelector('.wl-chip-label')?.textContent).toBe('in/linus-torvalds');

    // Remove whitelist entry
    (document.querySelector('.wl-chip-remove') as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 10));
    expect(document.querySelectorAll('.wl-chip').length).toBe(0);

    controller.destroy();
  });
});
