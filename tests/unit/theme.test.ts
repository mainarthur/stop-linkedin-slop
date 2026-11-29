import { beforeEach, describe, expect, it } from 'vitest';
import { ContentEngine } from '../../src/content/index';
import {
  detectPageTheme,
  parseRgbLuminance,
  syncPageTheme,
} from '../../src/content/theme';
import { DEFAULT_SETTINGS } from '../../src/shared/settings';

describe('LinkedIn page theme detection', () => {
  beforeEach(() => {
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-sls-page-theme');
    document.documentElement.style.backgroundColor = '';
    document.body.className = '';
    document.body.removeAttribute('data-theme');
    document.body.style.backgroundColor = '';
  });

  it('parses rgb/rgba luminance and ignores transparent colors', () => {
    expect(parseRgbLuminance('rgba(0, 0, 0, 0)')).toBeNull();
    expect(parseRgbLuminance('transparent')).toBeNull();
    expect(parseRgbLuminance('rgb(0, 0, 0)')).toBe(0);
    expect(parseRgbLuminance('rgb(255, 255, 255)')).toBeCloseTo(255, 1);
    expect(parseRgbLuminance('rgb(27, 31, 35)')).toBeLessThan(128);
    expect(parseRgbLuminance('rgb(244, 242, 238)')).toBeGreaterThan(128);
  });

  it('detects LinkedIn theme--dark and theme--light classes and data-theme attributes', () => {
    expect(detectPageTheme(document)).toBe('light');

    document.documentElement.className = 'artdeco theme--dark';
    expect(detectPageTheme(document)).toBe('dark');
    expect(syncPageTheme(document)).toBe('dark');
    expect(document.documentElement.getAttribute('data-sls-page-theme')).toBe('dark');

    document.documentElement.className = 'theme--light';
    expect(syncPageTheme(document)).toBe('light');
    expect(document.documentElement.getAttribute('data-sls-page-theme')).toBe('light');

    document.documentElement.className = '';
    document.body.setAttribute('data-theme', 'dark');
    expect(detectPageTheme(document)).toBe('dark');
  });

  it('falls back to computed body background luminance when no theme class is present', () => {
    document.body.style.backgroundColor = 'rgb(0, 0, 0)';
    expect(detectPageTheme(document)).toBe('dark');

    document.body.style.backgroundColor = 'rgb(244, 242, 238)';
    expect(detectPageTheme(document)).toBe('light');
  });

  it('observes document.body theme changes even when body is created after start()', async () => {
    const doc = document.implementation.createHTMLDocument('Test');
    doc.body.remove();

    const engine = new ContentEngine(doc, { ...DEFAULT_SETTINGS, mode: 'off' });
    engine.start();
    expect(doc.documentElement.getAttribute('data-sls-page-theme')).toBe('light');

    const body = doc.createElement('body');
    doc.documentElement.appendChild(body);
    engine.reconcile();

    body.className = 'theme--dark';
    await new Promise((r) => setTimeout(r, 10));
    expect(doc.documentElement.getAttribute('data-sls-page-theme')).toBe('dark');
    engine.stop();
  });
});
