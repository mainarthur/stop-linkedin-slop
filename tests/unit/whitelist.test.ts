import { describe, expect, it } from 'vitest';
import {
  createEntryFromAuthor,
  extractSlugFromUrl,
  matchesWhitelist,
  normalizeWhitelist,
  parseWhitelistInput,
} from '../../src/shared/whitelist';

describe('author whitelist helpers', () => {
  it('extracts canonical slugs from desktop, relative, and /mwlite/ mobile LinkedIn URLs', () => {
    expect(extractSlugFromUrl('/in/Jane-Doe/?miniProfileUrn=urn%3Ali')).toBe('in/jane-doe');
    expect(extractSlugFromUrl('/mwlite/in/Mobile-User/')).toBe('in/mobile-user');
    expect(
      extractSlugFromUrl('https://www.linkedin.com/company/Acme-Corp/posts/?feedView=all')
    ).toBe('company/acme-corp');
    expect(extractSlugFromUrl('https://linkedin.com/school/mit/')).toBe('school/mit');
    expect(extractSlugFromUrl('https://example.com/in/jane-doe')).toBeNull();
    expect(extractSlugFromUrl('/messaging/')).toBeNull();
  });

  it('parses LinkedIn URLs, bare slugs, /mwlite/ paths, and display names', () => {
    expect(parseWhitelistInput('https://www.linkedin.com/in/ada-lovelace/')).toEqual({
      id: 'in/ada-lovelace',
      label: 'in/ada-lovelace',
      kind: 'slug',
    });
    expect(parseWhitelistInput('/mwlite/in/mobile-dev')).toEqual({
      id: 'in/mobile-dev',
      label: 'in/mobile-dev',
      kind: 'slug',
    });
    expect(parseWhitelistInput('company/openai')).toEqual({
      id: 'company/openai',
      label: 'company/openai',
      kind: 'slug',
    });
    expect(parseWhitelistInput('Grace   Hopper')).toEqual({
      id: 'name:grace hopper',
      label: 'Grace Hopper',
      kind: 'name',
    });
    expect(parseWhitelistInput('   ')).toBeNull();
    expect(parseWhitelistInput('https://example.com/in/jane-doe')).toBeNull();
    expect(parseWhitelistInput('https://www.linkedin.com/feed/')).toBeNull();
    expect(parseWhitelistInput('www.linkedin.com/jobs/')).toBeNull();
  });

  it('matches slug or display name while blocking display-name spoofing on Promoted ads', () => {
    const whitelist = normalizeWhitelist([
      { id: 'in/alice', label: 'Alice', kind: 'slug' },
      { id: 'name:alice engineer', label: 'Alice Engineer', kind: 'name' },
      { id: 'in/alice', label: 'Dup', kind: 'slug' },
      { bad: true },
    ]);
    expect(whitelist).toHaveLength(2);

    expect(
      matchesWhitelist({ name: 'Alice', slug: 'in/alice', isPromoted: false }, whitelist)?.id
    ).toBe('in/alice');
    expect(
      matchesWhitelist({ name: 'Alice Engineer', slug: null, isPromoted: false }, whitelist)?.id
    ).toBe('name:alice engineer');
    expect(
      matchesWhitelist({ name: 'Alice Engineer', slug: null, isPromoted: true }, whitelist)
    ).toBeNull();
    expect(
      matchesWhitelist(
        { name: 'Alice Engineer', slug: 'in/alice', isPromoted: true },
        whitelist
      )?.id
    ).toBe('in/alice');
  });

  it('creates whitelist entries from author metadata preferring canonical slugs and capping long labels', () => {
    expect(createEntryFromAuthor('Alice Engineer', 'in/Alice-Engineer')).toEqual({
      id: 'in/alice-engineer',
      label: 'Alice Engineer (in/alice-engineer)',
      kind: 'slug',
    });

    const longName = 'Dr. Alexandrina Constantinopolitanovich-Montgomery';
    const longSlug = 'in/dr-alexandrina-constantinopolitanovich-montgomery-phd-12345';
    const longSlugEntry = createEntryFromAuthor(longName, longSlug);
    expect(longSlugEntry?.id).toBe(longSlug);
    expect(longSlugEntry?.label).toBe(longName);
    expect(longSlugEntry?.label.length).toBeLessThanOrEqual(64);

    const normalized = normalizeWhitelist([
      {
        id: 'in/legacy-long',
        label: 'Very Long Legacy Whitelist Entry Label That Exceeds Sixty Four Characters Easily',
        kind: 'slug',
      },
    ]);
    expect(normalized[0].id).toBe('in/legacy-long');
    expect(normalized[0].label.length).toBeLessThanOrEqual(64);
    expect(normalized[0].label.endsWith('…')).toBe(true);

    expect(createEntryFromAuthor('Bob Builder', null)).toEqual({
      id: 'name:bob builder',
      label: 'Bob Builder',
      kind: 'name',
    });
    expect(createEntryFromAuthor(null, null)).toBeNull();
  });
});
