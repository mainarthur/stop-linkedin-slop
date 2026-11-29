import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();

describe('built Chrome & Firefox MV3 manifests', () => {
  it('emits valid Chrome and Firefox MV3 manifests with content_scripts and zero DNR', () => {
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
    expect(chromeManifest.version).toBe('1.1.1');
    expect(chromeManifest.background).toEqual({ service_worker: 'background.js' });
    expect(chromeManifest.permissions).toEqual(['storage']);
    expect(chromeManifest.host_permissions).toEqual(['https://*.linkedin.com/*']);
    expect(chromeManifest.content_scripts).toEqual(expectedContentScripts);
    expect(chromeManifest.declarative_net_request).toBeUndefined();

    expect(firefoxManifest.manifest_version).toBe(3);
    expect(firefoxManifest.version).toBe('1.1.1');
    expect(firefoxManifest.background).toEqual({ scripts: ['background.js'] });
    expect(firefoxManifest.permissions).toEqual(['storage']);
    expect(firefoxManifest.host_permissions).toEqual(['https://*.linkedin.com/*']);
    expect(firefoxManifest.content_scripts).toEqual(expectedContentScripts);
    expect(firefoxManifest.declarative_net_request).toBeUndefined();
    expect(firefoxManifest.browser_specific_settings.gecko.id).toBeTruthy();
    expect(firefoxManifest.browser_specific_settings.gecko.strict_min_version).toBe('121.0');
    expect(firefoxManifest.browser_specific_settings.gecko_android.strict_min_version).toBe('121.0');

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
