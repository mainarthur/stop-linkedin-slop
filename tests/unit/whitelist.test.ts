import { describe, expect, it } from 'vitest';
import {
  extractSlugFromUrl,
  normalizeWhitelist,
  parseWhitelistInput,
} from '../../src/shared/whitelist';

describe('pure-CSS slug whitelist helpers', () => {
  it('extracts CSS-safe canonical slugs from relative and absolute LinkedIn URLs', () => {
    expect(extractSlugFromUrl('/in/Jane-Doe/?miniProfileUrn=urn%3Ali')).toBe('in/jane-doe');
    expect(
      extractSlugFromUrl('https://www.linkedin.com/company/Acme-Corp/posts/?feedView=all')
    ).toBe('company/acme-corp');
    expect(extractSlugFromUrl('https://linkedin.com/school/mit/')).toBe('school/mit');
    expect(extractSlugFromUrl('https://example.com/in/jane-doe')).toBeNull();
    expect(extractSlugFromUrl('/messaging/')).toBeNull();
  });

  it('rejects unsafe CSS characters in slugs', () => {
    expect(extractSlugFromUrl('https://www.linkedin.com/in/evil"selector/')).toBeNull();
    expect(extractSlugFromUrl('https://www.linkedin.com/in/bad]attr/')).toBeNull();
  });

  it('parses LinkedIn URLs and bare slugs, rejecting plain display names', () => {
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
    expect(parseWhitelistInput('/school/stanford')).toEqual({
      id: 'school/stanford',
      label: 'school/stanford',
      kind: 'slug',
    });
    expect(parseWhitelistInput('Grace Hopper')).toBeNull();
    expect(parseWhitelistInput('   ')).toBeNull();
  });

  it('deduplicates valid slug entries and drops legacy name entries', () => {
    const cleaned = normalizeWhitelist([
      { id: 'in/Alice', label: 'Alice', kind: 'slug' },
      { id: 'IN/alice', label: 'Alice Dup', kind: 'slug' },
      { id: 'name:bob smith', label: 'Bob Smith', kind: 'name' },
      { id: 'in/bad"quote', label: 'Bad', kind: 'slug' },
      { bad: true },
      null,
    ]);
    expect(cleaned).toEqual([{ id: 'in/alice', label: 'Alice', kind: 'slug' }]);
  });
});
