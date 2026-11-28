export type PageTheme = 'light' | 'dark';

const DARK_CLASS_RE = /(^|\s)theme--dark([^\s]*)?(\s|$)/i;
const LIGHT_CLASS_RE = /(^|\s)theme--light([^\s]*)?(\s|$)/i;

export function parseRgbLuminance(color: string): number | null {
  const match =
    /rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i.exec(
      color
    );
  if (!match) return null;

  const alpha = match[4] !== undefined ? Number(match[4]) : 1;
  if (!Number.isFinite(alpha) || alpha === 0) {
    return null;
  }

  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return null;
  }

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function checkExplicitThemeMarker(el: Element | null | undefined): PageTheme | null {
  if (!el) return null;
  const cls = el.getAttribute('class') || '';
  if (DARK_CLASS_RE.test(cls)) return 'dark';
  if (LIGHT_CLASS_RE.test(cls)) return 'light';

  const dataTheme = el.getAttribute('data-theme')?.trim().toLowerCase();
  if (dataTheme === 'dark') return 'dark';
  if (dataTheme === 'light') return 'light';

  return null;
}

export function detectPageTheme(doc: Document): PageTheme {
  const explicit =
    checkExplicitThemeMarker(doc.documentElement) ?? checkExplicitThemeMarker(doc.body);
  if (explicit) return explicit;

  const win = doc.defaultView;
  if (win && typeof win.getComputedStyle === 'function') {
    const candidates: Array<Element | null> = [
      doc.body,
      doc.documentElement,
      doc.querySelector('main'),
    ];
    for (const el of candidates) {
      if (!el) continue;
      const style = win.getComputedStyle(el);
      if (style.colorScheme?.trim().toLowerCase() === 'dark') {
        return 'dark';
      }
      const lum = parseRgbLuminance(style.backgroundColor);
      if (lum !== null) {
        return lum < 128 ? 'dark' : 'light';
      }
    }
  }

  return 'light';
}

export function syncPageTheme(doc: Document): PageTheme {
  const theme = detectPageTheme(doc);
  const root = doc.documentElement;
  if (root && root.getAttribute('data-sls-page-theme') !== theme) {
    root.setAttribute('data-sls-page-theme', theme);
  }
  return theme;
}
