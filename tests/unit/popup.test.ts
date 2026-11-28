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

  it('renders defaults, switches mode, toggles options, and manages author whitelist', async () => {
    const controller = new PopupController(document);
    await controller.init();

    expect(document.getElementById('mode-pill')?.textContent).toBe('Full Block');
    expect(
      (document.getElementById('opt-network-blocking') as HTMLInputElement).checked
    ).toBe(true);

    // Switch to Per-post gate
    const gateBtn = document.querySelector('.seg-btn[data-mode="per-post"]') as HTMLButtonElement;
    gateBtn.click();
    await new Promise((r) => setTimeout(r, 10));

    expect(document.getElementById('mode-pill')?.textContent).toBe('Per-post gate');
    expect((store[STORAGE_KEY] as { mode: string }).mode).toBe('per-post');

    // Toggle Hide author names
    const hideAuthors = document.getElementById('opt-hide-authors') as HTMLInputElement;
    hideAuthors.checked = true;
    hideAuthors.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 10));
    expect((store[STORAGE_KEY] as { hideAuthorNames: boolean }).hideAuthorNames).toBe(true);

    // Add whitelist entry via URL
    const input = document.getElementById('whitelist-input') as HTMLInputElement;
    const form = document.getElementById('whitelist-form') as HTMLFormElement;
    input.value = 'https://www.linkedin.com/in/linus-torvalds/';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((r) => setTimeout(r, 10));

    expect(document.querySelectorAll('.wl-chip').length).toBe(1);
    expect(document.querySelector('.wl-chip-label')?.textContent).toBe('in/linus-torvalds');

    // Remove whitelist entry
    (document.querySelector('.wl-chip-remove') as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 10));
    expect(document.querySelectorAll('.wl-chip').length).toBe(0);

    controller.destroy();
  });
});
