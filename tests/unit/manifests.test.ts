import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALE_INFO, SUPPORTED_LOCALES } from '../../src/shared/i18n/locales';

const root = process.cwd();

describe('built Chrome & Firefox MV3 manifests', () => {
  it('emits valid localized Chrome and Firefox MV3 manifests with _locales and zero DNR', () => {
    const chromeManifest = JSON.parse(
      fs.readFileSync(path.join(root, 'dist/chrome/manifest.json'), 'utf8')
    );
    const firefoxManifest = JSON.parse(
      fs.readFileSync(path.join(root, 'dist/firefox/manifest.json'), 'utf8')
    );

    const expectedContentScripts = [
      {
        matches: ['https://*.linkedin.com/*'],
        js: ['content.js'],
        css: ['content.css'],
        run_at: 'document_start',
      },
    ];

    expect(chromeManifest.manifest_version).toBe(3);
    expect(chromeManifest.version).toBe('1.4.0');
    expect(chromeManifest.author).toBe('Arthur Kh');
    expect(chromeManifest.homepage_url).toBe('https://dev.to/arthurkh');
    expect(chromeManifest.developer).toBeUndefined();
    expect(chromeManifest.default_locale).toBe('en');
    expect(chromeManifest.name).toBe('__MSG_extName__');
    expect(chromeManifest.description).toBe('__MSG_extDescription__');
    expect(chromeManifest.action.default_title).toBe('__MSG_extName__');
    expect(chromeManifest.background).toEqual({ service_worker: 'background.js' });
    expect(chromeManifest.permissions).toEqual(['storage']);
    expect(chromeManifest.host_permissions).toEqual(['https://*.linkedin.com/*']);
    expect(chromeManifest.content_scripts).toEqual(expectedContentScripts);
    expect(chromeManifest.declarative_net_request).toBeUndefined();

    expect(firefoxManifest.manifest_version).toBe(3);
    expect(firefoxManifest.version).toBe('1.4.0');
    expect(firefoxManifest.author).toBe('Arthur Kh');
    expect(firefoxManifest.homepage_url).toBe('https://dev.to/arthurkh');
    expect(firefoxManifest.developer).toEqual({
      name: 'Arthur Kh',
      url: 'https://dev.to/arthurkh',
    });
    expect(firefoxManifest.default_locale).toBe('en');
    expect(firefoxManifest.name).toBe('__MSG_extName__');
    expect(firefoxManifest.description).toBe('__MSG_extDescription__');
    expect(firefoxManifest.action.default_title).toBe('__MSG_extName__');
    expect(firefoxManifest.background).toEqual({ scripts: ['background.js'] });
    expect(firefoxManifest.permissions).toEqual(['storage']);
    expect(firefoxManifest.host_permissions).toEqual(['https://*.linkedin.com/*']);
    expect(firefoxManifest.content_scripts).toEqual(expectedContentScripts);
    expect(firefoxManifest.declarative_net_request).toBeUndefined();
    expect(firefoxManifest.browser_specific_settings.gecko.id).toBe(
      'stop-linkedin-slop@mainarthur.github.io'
    );
    expect(firefoxManifest.browser_specific_settings.gecko.strict_min_version).toBe('121.0');
    expect(firefoxManifest.browser_specific_settings.gecko_android.strict_min_version).toBe('121.0');

    const expectedChromeFolders = SUPPORTED_LOCALES.flatMap(
      (code) => LOCALE_INFO[code].chromeLocales
    ).sort();
    const expectedFirefoxFolders = SUPPORTED_LOCALES.flatMap(
      (code) => LOCALE_INFO[code].firefoxLocales
    ).sort();

    expect(expectedChromeFolders).toHaveLength(36);
    expect(expectedFirefoxFolders).toHaveLength(37);
    expect(fs.readdirSync(path.join(root, 'dist/chrome/_locales')).sort()).toEqual(
      expectedChromeFolders
    );
    expect(fs.readdirSync(path.join(root, 'dist/firefox/_locales')).sort()).toEqual(
      expectedFirefoxFolders
    );

    for (const folder of expectedFirefoxFolders) {
      const msgPath = path.join(root, 'dist/firefox/_locales', folder, 'messages.json');
      const msgs = JSON.parse(fs.readFileSync(msgPath, 'utf8')) as {
        extName?: { message?: string };
        extDescription?: { message?: string };
      };
      expect(msgs.extName?.message).toBe('Stop LinkedIn Slop');
      expect(msgs.extDescription?.message?.length).toBeGreaterThan(10);
    }

    for (const target of ['chrome', 'firefox']) {
      for (const size of [16, 32, 48, 128]) {
        expect(
          fs.existsSync(path.join(root, 'dist', target, 'icons', `icon-${size}.png`))
        ).toBe(true);
      }
      expect(fs.existsSync(path.join(root, 'dist', target, 'content.js'))).toBe(true);
      expect(fs.existsSync(path.join(root, 'dist', target, 'content.css'))).toBe(true);
      expect(fs.existsSync(path.join(root, 'dist', target, 'rules'))).toBe(false);
    }
  });
});
