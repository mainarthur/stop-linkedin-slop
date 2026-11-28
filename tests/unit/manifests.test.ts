import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();

describe('built Chrome & Firefox MV3 manifests and DNR rules', () => {
  it('emits valid Chrome and Firefox MV3 manifests with matching content scripts and icons', () => {
    const chromeManifest = JSON.parse(
      fs.readFileSync(path.join(root, 'dist/chrome/manifest.json'), 'utf8')
    );
    const firefoxManifest = JSON.parse(
      fs.readFileSync(path.join(root, 'dist/firefox/manifest.json'), 'utf8')
    );

    expect(chromeManifest.manifest_version).toBe(3);
    expect(chromeManifest.background).toEqual({ service_worker: 'background.js' });
    expect(chromeManifest.content_scripts[0].run_at).toBe('document_start');

    expect(firefoxManifest.manifest_version).toBe(3);
    expect(firefoxManifest.background).toEqual({ scripts: ['background.js'] });
    expect(firefoxManifest.browser_specific_settings.gecko.id).toBeTruthy();

    for (const target of ['chrome', 'firefox']) {
      for (const size of [16, 32, 48, 128]) {
        expect(
          fs.existsSync(path.join(root, 'dist', target, 'icons', `icon-${size}.png`))
        ).toBe(true);
      }
      expect(
        fs.existsSync(path.join(root, 'dist', target, 'rules/feed-block-rules.json'))
      ).toBe(true);
    }
  });

  it('keeps DNR rules strictly scoped to home-feed endpoints without breaking single posts or messaging', () => {
    const rules = JSON.parse(
      fs.readFileSync(path.join(root, 'rules/feed-block-rules.json'), 'utf8')
    ) as Array<{ condition: { urlFilter: string; requestDomains: string[] } }>;

    expect(Array.isArray(rules)).toBe(true);
    expect(rules.length).toBeGreaterThanOrEqual(2);

    for (const rule of rules) {
      expect(rule.condition.requestDomains).toEqual(['linkedin.com']);
      expect(rule.condition.urlFilter).not.toContain('*graphql*feed*');
      expect(rule.condition.urlFilter).not.toContain('voyagerFeedDashFeedUpdate');
      expect(rule.condition.urlFilter).not.toContain('messaging');
    }
  });
});
