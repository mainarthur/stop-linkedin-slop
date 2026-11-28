import { describe, expect, it } from 'vitest';
import {
  createEntryFromAuthor,
  extractSlugFromUrl,
  matchesWhitelist,
  normalizeWhitelist,
  parseWhitelistInput,
} from '../../src/shared/whitelist';

describe('whitelist helpers', () => {
  it('extracts canonical slugs from relative and absolute LinkedIn URLs', () => {
    expect(extractSlugFromUrl('/in/Jane-Doe/?miniProfileUrn=urn%3Ali')).toBe('in/jane-doe');
    expect(
      extractSlugFromUrl('https://www.linkedin.com/company/Acme-Corp/posts/?feedView=all')
    ).toBe('company/acme-corp');
    expect(extractSlugFromUrl('https://linkedin.com/school/mit/')).toBe('school/mit');
    expect(extractSlugFromUrl('https://example.com/in/jane-doe')).toBeNull();
    expect(extractSlugFromUrl('/messaging/')).toBeNull();
  });

  it('parses URLs, bare slugs, and display names cleanly', () => {
    expect(parseWhitelistInput('https://www.linkedin.com/in/ada-lovelace/')).toEqual({
      id: 'in/ada-lovelace',
      label: 'in/ada-lovelace',
      kind: 'slug',
    });
    expect(parseWhitelistInput('company/openai')).toEqual({
      id: 'company/openai',
      label: 'company/openai',
      kind: 'slug',
    });
    expect(parseWhitelistInput('  Grace   Hopper  ')).toEqual({
      id: 'name:grace hopper',
      label: 'Grace Hopper',
      kind: 'name',
    });
    expect(parseWhitelistInput('   ')).toBeNull();
  });

  it('deduplicates and sanitizes whitelist arrays', () => {
    const cleaned = normalizeWhitelist([
      { id: 'in/Alice', label: 'Alice', kind: 'slug' },
      { id: 'IN/alice', label: 'Alice Dup', kind: 'slug' },
      { id: 'name:  Bob  Smith ', label: 'Bob  Smith', kind: 'name' },
      { bad: true },
      null,
    ]);
    expect(cleaned).toEqual([
      { id: 'in/alice', label: 'Alice', kind: 'slug' },
      { id: 'name:bob smith', label: 'Bob Smith', kind: 'name' },
    ]);
  });

  it('matches by slug or name, and prevents display-name spoofing on Promoted posts', () => {
    const list = [
      parseWhitelistInput('Grace Hopper')!,
      parseWhitelistInput('https://www.linkedin.com/company/trusted-co/')!,
    ];

    // Regular post matching by display name
    expect(
      matchesWhitelist({ name: 'grace hopper', slug: 'in/ghopper', isPromoted: false }, list)
    )?.toMatchObject({ id: 'name:grace hopper' });

    // Promoted post with same display name must NOT auto-open
    expect(
      matchesWhitelist({ name: 'Grace Hopper', slug: 'in/ad-account', isPromoted: true }, list)
    ).toBeNull();

    // Promoted post explicitly whitelisted by slug DOES match
    expect(
      matchesWhitelist(
        { name: 'Trusted Co', slug: 'company/trusted-co', isPromoted: true },
        list
      )
    )?.toMatchObject({ id: 'company/trusted-co' });
  });

  it('creates whitelist entries from post/notification authors', () => {
    expect(createEntryFromAuthor('Alice', 'in/alice')).toEqual({
      id: 'in/alice',
      label: 'Alice (in/alice)',
      kind: 'slug',
    });
    expect(createEntryFromAuthor('Bob', null)).toEqual({
      id: 'name:bob',
      label: 'Bob',
      kind: 'name',
    });
    expect(createEntryFromAuthor(null, null)).toBeNull();
  });
});
