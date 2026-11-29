import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LINKEDIN_DOM_TERMS } from '../../src/content/linkedin-dom-terms';
import { classifyRightRailModule } from '../../src/content/right-rail';
import { extractPostMeta, findFeedPosts } from '../../src/content/selectors';
import { CONTENT_MESSAGES } from '../../src/shared/i18n/content-messages';
import {
  LOCALE_INFO,
  SUPPORTED_LOCALES,
  SupportedLocale,
  getLocaleDir,
  resolveLocale,
  resolvePreferredLocale,
} from '../../src/shared/i18n/locales';
import { POPUP_MESSAGES } from '../../src/shared/i18n/popup-messages';

const manifestMessages = JSON.parse(
  fs.readFileSync(
    path.resolve(process.cwd(), 'src/shared/i18n/manifest-messages.json'),
    'utf8'
  )
) as Record<string, { extName: string; extDescription: string }>;

describe('36-language LinkedIn i18n coverage', () => {
  it('defines exactly 36 official LinkedIn locales with complete non-empty catalogs', () => {
    expect(SUPPORTED_LOCALES).toHaveLength(36);
    expect(Object.keys(LOCALE_INFO).sort()).toEqual([...SUPPORTED_LOCALES].sort());
    expect(Object.keys(CONTENT_MESSAGES).sort()).toEqual([...SUPPORTED_LOCALES].sort());
    expect(Object.keys(POPUP_MESSAGES).sort()).toEqual([...SUPPORTED_LOCALES].sort());
    expect(Object.keys(LINKEDIN_DOM_TERMS).sort()).toEqual([...SUPPORTED_LOCALES].sort());
    expect(Object.keys(manifestMessages).sort()).toEqual([...SUPPORTED_LOCALES].sort());

    for (const locale of SUPPORTED_LOCALES) {
      const content = CONTENT_MESSAGES[locale];
      const popup = POPUP_MESSAGES[locale];
      const dom = LINKEDIN_DOM_TERMS[locale];
      const manifest = manifestMessages[locale];

      for (const [key, val] of Object.entries(content)) {
        expect(val.trim().length, `content.${locale}.${key}`).toBeGreaterThan(0);
      }
      for (const [key, val] of Object.entries(popup)) {
        expect(val.trim().length, `popup.${locale}.${key}`).toBeGreaterThan(0);
      }
      for (const [key, arr] of Object.entries(dom)) {
        expect(arr.length, `dom.${locale}.${key}`).toBeGreaterThan(0);
      }

      expect(manifest.extName).toBe('Stop LinkedIn Slop');
      expect(manifest.extDescription.trim().length).toBeGreaterThan(10);
      expect(
        manifest.extDescription.length,
        `manifest.${locale}.extDescription length (${manifest.extDescription.length})`
      ).toBeLessThanOrEqual(132);

      if (locale !== 'en') {
        expect(content.btnShow).not.toBe(CONTENT_MESSAGES.en.btnShow);
        expect(content.placeholderTitle).not.toBe(CONTENT_MESSAGES.en.placeholderTitle);
        expect(popup.modeFullBlock).not.toBe(POPUP_MESSAGES.en.modeFullBlock);
      }
    }
  });

  it('resolves all 36 locale tags, regional BCP-47 variants, and legacy ISO codes', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(resolveLocale(locale)).toBe(locale);
    }

    const aliases: Array<[string, SupportedLocale]> = [
      ['zh-Hant-HK', 'zh-TW'],
      ['zh_TW', 'zh-TW'],
      ['zh-MO', 'zh-TW'],
      ['zh_CN', 'zh-CN'],
      ['zh-Hans-SG', 'zh-CN'],
      ['zh', 'zh-CN'],
      ['pt-BR', 'pt'],
      ['pt_PT', 'pt'],
      ['nb-NO', 'no'],
      ['nn', 'no'],
      ['iw', 'he'],
      ['he-IL', 'he'],
      ['fil-PH', 'tl'],
      ['in-ID', 'id'],
      ['pa-IN', 'pa'],
      ['ar-SA', 'ar'],
      ['fa-IR', 'fa'],
      ['unknown-XX', 'en'],
    ];
    for (const [raw, expected] of aliases) {
      expect(resolveLocale(raw)).toBe(expected);
    }

    expect(resolvePreferredLocale('auto', 'fr-FR', 'en-US')).toBe('fr');
    expect(resolvePreferredLocale('auto', '', 'ja-JP')).toBe('ja');
    expect(resolvePreferredLocale('de', 'fr-FR', 'en-US')).toBe('de');
  });

  it('marks Arabic, Hebrew, and Persian as RTL and all other 33 locales as LTR', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const expected = locale === 'ar' || locale === 'he' || locale === 'fa' ? 'rtl' : 'ltr';
      expect(getLocaleDir(locale)).toBe(expected);
      expect(LOCALE_INFO[locale].dir).toBe(expected);
    }
  });

  it('detects localized LinkedIn DOM terms across German, French, Japanese, Arabic, Hindi, and Punjabi', () => {
    document.body.innerHTML = `
      <main>
        <div data-testid="mainFeed">
          <div role="listitem" id="composer-de">
            <button type="button">Beitrag beginnen</button>
          </div>
          <div class="feed-shared-update-v2" data-urn="urn:li:activity:de-1" id="post-de">
            <div class="feed-shared-actor">
              <a href="/company/acme-de/"><span class="feed-shared-actor__name">Acme GmbH</span></a>
              <span class="feed-shared-actor__sub-description">Anzeige</span>
            </div>
            <p>Gesponserter Beitrag</p>
          </div>
          <div class="feed-shared-update-v2" data-urn="urn:li:activity:fr-1" id="post-fr">
            <div class="update-components-header__text-view">Claire a republié ceci</div>
            <div class="feed-shared-actor">
              <a href="/in/claire/"><span class="feed-shared-actor__name">Claire • 1er</span></a>
              <span class="feed-shared-actor__sub-description">Sponsorisé</span>
            </div>
          </div>
          <div class="feed-shared-update-v2" data-urn="urn:li:activity:ja-1" id="post-ja">
            <div class="update-components-header__text-view">太郎がリポスト</div>
            <div class="feed-shared-actor">
              <a href="/company/jp-ad/"><span class="feed-shared-actor__name">JP株式会社</span></a>
              <span class="feed-shared-actor__sub-description">プロモーション</span>
            </div>
          </div>
          <div class="feed-shared-update-v2" data-urn="urn:li:activity:ar-1" id="post-ar">
            <div class="feed-shared-actor">
              <a href="/company/ar-ad/"><span class="feed-shared-actor__name">شركة</span></a>
              <span class="feed-shared-actor__sub-description">مروّج</span>
            </div>
          </div>
          <div class="feed-shared-update-v2" data-urn="urn:li:activity:hi-1" id="post-hi">
            <div class="feed-shared-actor">
              <a href="/company/hi-ad/"><span class="feed-shared-actor__name">कंपनी</span></a>
              <span class="feed-shared-actor__sub-description">प्रमोटेड</span>
            </div>
          </div>
          <div class="feed-shared-update-v2" data-urn="urn:li:activity:pa-1" id="post-pa">
            <div class="feed-shared-actor">
              <a href="/company/pa-ad/"><span class="feed-shared-actor__name">ਕੰਪਨੀ</span></a>
              <span class="feed-shared-actor__sub-description">ਪ੍ਰਮੋਟ ਕੀਤਾ</span>
            </div>
          </div>
        </div>
      </main>
    `;

    const dePosts = findFeedPosts(document, 'de');
    expect(dePosts.some((p) => p.id === 'composer-de')).toBe(false);
    expect(extractPostMeta(document.getElementById('post-de')!, 'de').isPromoted).toBe(true);

    const frMeta = extractPostMeta(document.getElementById('post-fr')!, 'fr');
    expect(frMeta.isPromoted).toBe(true);
    expect(frMeta.isRepost).toBe(true);

    const jaMeta = extractPostMeta(document.getElementById('post-ja')!, 'ja');
    expect(jaMeta.isPromoted).toBe(true);
    expect(jaMeta.isRepost).toBe(true);

    expect(extractPostMeta(document.getElementById('post-ar')!, 'ar').isPromoted).toBe(true);
    expect(extractPostMeta(document.getElementById('post-hi')!, 'hi').isPromoted).toBe(true);
    expect(extractPostMeta(document.getElementById('post-pa')!, 'pa').isPromoted).toBe(true);

    const railRecs = document.createElement('section');
    railRecs.innerHTML = '<h2>Ajouter à votre fil</h2>';
    expect(classifyRightRailModule(railRecs, undefined, 'fr')).toBe('recommendations');
  });
});
