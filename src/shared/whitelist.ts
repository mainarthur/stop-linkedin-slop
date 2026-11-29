export interface WhitelistEntry {
  id: string;
  label: string;
  kind: 'slug';
}

const SLUG_PATH_RE = /^\/(in|company|school)\/([^/?#]+)/i;
const BARE_SLUG_RE = /^(in|company|school)\/([^/?#]+)/i;
const SAFE_SLUG_PART_RE = /^[a-z0-9._%-]+$/i;
const CANONICAL_SLUG_ID_RE = /^(in|company|school)\/[a-z0-9._%-]+$/i;

/**
 * Extracts a CSS-safe canonical LinkedIn slug like "in/jane-doe" or "company/acme-inc"
 * from a full or relative LinkedIn URL.
 */
export function extractSlugFromUrl(href: string): string | null {
  const trimmed = href.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed, 'https://www.linkedin.com');
    const host = url.hostname.toLowerCase();
    if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) {
      return null;
    }
    const match = SLUG_PATH_RE.exec(url.pathname);
    if (!match) return null;
    const prefix = match[1].toLowerCase();
    const rawSlug = decodeURIComponent(match[2]).trim().toLowerCase().replace(/\/+$/, '');
    if (!rawSlug || !SAFE_SLUG_PART_RE.test(rawSlug)) {
      return null;
    }
    return `${prefix}/${rawSlug}`;
  } catch {
    return null;
  }
}

/**
 * Parses user input (LinkedIn profile/company/school URL or "in/slug", "company/slug")
 * into a canonical WhitelistEntry for pure-CSS href matching.
 */
export function parseWhitelistInput(raw: string): WhitelistEntry | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let slug: string | null = null;

  if (BARE_SLUG_RE.test(trimmed)) {
    slug = extractSlugFromUrl(`/${trimmed}`);
  } else if (
    trimmed.startsWith('/in/') ||
    trimmed.startsWith('/company/') ||
    trimmed.startsWith('/school/') ||
    /linkedin\.com/i.test(trimmed)
  ) {
    const candidate =
      /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')
        ? trimmed
        : `https://${trimmed}`;
    slug = extractSlugFromUrl(candidate);
  }

  if (!slug) return null;

  return {
    id: slug,
    label: slug,
    kind: 'slug',
  };
}

export function normalizeWhitelist(raw: unknown): WhitelistEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: WhitelistEntry[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { id?: unknown; label?: unknown; kind?: unknown };
    if (record.kind !== 'slug' || typeof record.id !== 'string') continue;

    const id = record.id.trim().toLowerCase();
    if (!CANONICAL_SLUG_ID_RE.test(id) || seen.has(id)) continue;

    const label =
      typeof record.label === 'string' && record.label.trim()
        ? record.label.trim().replace(/\s+/g, ' ')
        : id;

    seen.add(id);
    result.push({ id, label, kind: 'slug' });
  }

  return result;
}
