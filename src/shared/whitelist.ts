export interface WhitelistEntry {
  id: string;
  label: string;
  kind: 'slug' | 'name';
}

export interface AuthorDescriptor {
  name: string | null;
  slug: string | null;
  isPromoted: boolean;
}

const SLUG_PATH_RE = /^\/(?:mwlite\/)?(in|company|school)\/([^/?#]+)/i;
const BARE_SLUG_RE = /^(in|company|school)\/([^/?#]+)/i;

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Extracts a canonical LinkedIn slug like "in/jane-doe" or "company/acme-inc"
 * from a full or relative LinkedIn URL (desktop or /mwlite/ mobile paths).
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
    if (!rawSlug) return null;
    return `${prefix}/${rawSlug}`;
  } catch {
    return null;
  }
}

export const MAX_WHITELIST_LABEL_LENGTH = 64;

export function truncateLabel(
  text: string,
  max = MAX_WHITELIST_LABEL_LENGTH
): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Parses user input (LinkedIn profile URL, "in/slug", "company/slug", or display name)
 * into a canonical WhitelistEntry.
 */
export function parseWhitelistInput(raw: string): WhitelistEntry | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const bareMatch = BARE_SLUG_RE.exec(trimmed);
  if (bareMatch) {
    const slug = extractSlugFromUrl(`/${trimmed}`);
    if (slug) {
      return { id: slug, label: truncateLabel(slug), kind: 'slug' };
    }
  }

  if (
    /^https?:\/\//i.test(trimmed) ||
    /^www\./i.test(trimmed) ||
    /^\/(?:mwlite\/)?/i.test(trimmed) ||
    /linkedin\.com/i.test(trimmed)
  ) {
    const candidate =
      /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')
        ? trimmed
        : `https://${trimmed}`;
    const slug = extractSlugFromUrl(candidate);
    if (slug) {
      return { id: slug, label: truncateLabel(slug), kind: 'slug' };
    }
    return null;
  }

  const displayLabel = trimmed.replace(/\s+/g, ' ');
  const normalized = displayLabel.toLowerCase();
  if (!normalized) return null;

  return {
    id: `name:${normalized}`,
    label: truncateLabel(displayLabel),
    kind: 'name',
  };
}

export function normalizeWhitelist(raw: unknown): WhitelistEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: WhitelistEntry[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Partial<WhitelistEntry>;
    if (typeof record.id !== 'string' || typeof record.label !== 'string') continue;
    const kind = record.kind === 'slug' || record.kind === 'name' ? record.kind : null;
    if (!kind) continue;

    const id =
      kind === 'slug'
        ? record.id.trim().toLowerCase()
        : `name:${normalizeName(record.id.replace(/^name:/i, ''))}`;
    const cleanedLabel = record.label.trim().replace(/\s+/g, ' ');
    const label = cleanedLabel ? truncateLabel(cleanedLabel) : '';
    if (!id || !label || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, label, kind });
  }

  return result;
}

/**
 * Checks whether a post/notification author matches the whitelist.
 * Promoted items only match an explicit slug entry to avoid display-name ad spoofing.
 */
export function matchesWhitelist(
  author: AuthorDescriptor,
  whitelist: WhitelistEntry[]
): WhitelistEntry | null {
  if (whitelist.length === 0) return null;

  const normalizedSlug = author.slug ? author.slug.trim().toLowerCase() : null;
  if (normalizedSlug) {
    const slugMatch = whitelist.find(
      (entry) => entry.kind === 'slug' && entry.id === normalizedSlug
    );
    if (slugMatch) return slugMatch;
  }

  if (author.isPromoted) {
    return null;
  }

  if (author.name) {
    const targetNameId = `name:${normalizeName(author.name)}`;
    const nameMatch = whitelist.find(
      (entry) => entry.kind === 'name' && entry.id === targetNameId
    );
    if (nameMatch) return nameMatch;
  }

  return null;
}

export function createEntryFromAuthor(
  name: string | null,
  slug: string | null
): WhitelistEntry | null {
  const cleanedName = name?.trim().replace(/\s+/g, ' ') || '';
  if (slug) {
    const normalizedSlug = slug.trim().toLowerCase();
    let label: string;
    if (cleanedName) {
      const combined = `${cleanedName} (${normalizedSlug})`;
      label =
        combined.length <= MAX_WHITELIST_LABEL_LENGTH
          ? combined
          : truncateLabel(cleanedName);
    } else {
      label = truncateLabel(normalizedSlug);
    }
    return {
      id: normalizedSlug,
      label,
      kind: 'slug',
    };
  }
  if (cleanedName) {
    return {
      id: `name:${cleanedName.toLowerCase()}`,
      label: truncateLabel(cleanedName),
      kind: 'name',
    };
  }
  return null;
}
