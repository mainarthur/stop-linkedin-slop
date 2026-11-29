import { describe, expect, it } from 'vitest';
import { classifyRoute } from '../../src/shared/routes';

describe('classifyRoute', () => {
  it('treats root and /feed as home-feed', () => {
    expect(classifyRoute(new URL('https://www.linkedin.com/'))).toBe('home-feed');
    expect(classifyRoute(new URL('https://www.linkedin.com/feed'))).toBe('home-feed');
    expect(classifyRoute(new URL('https://www.linkedin.com/feed/'))).toBe('home-feed');
    expect(classifyRoute(new URL('https://www.linkedin.com/feed/?trk=nav_logo'))).toBe(
      'home-feed'
    );
  });

  it('treats direct post query links on /feed/ as other so notification click-throughs work', () => {
    expect(
      classifyRoute(
        new URL('https://www.linkedin.com/feed/?highlightedUpdateUrn=urn:li:activity:12345')
      )
    ).toBe('other');
    expect(
      classifyRoute(
        new URL('https://www.linkedin.com/feed/?updateEntityUrn=urn:li:fs_updateV2:12345')
      )
    ).toBe('other');
  });

  it('treats /notifications and /games routes distinctly', () => {
    expect(classifyRoute(new URL('https://www.linkedin.com/notifications/'))).toBe(
      'notifications'
    );
    expect(classifyRoute(new URL('https://www.linkedin.com/notifications/all/'))).toBe(
      'notifications'
    );
    expect(classifyRoute(new URL('https://www.linkedin.com/games/'))).toBe('games');
    expect(classifyRoute(new URL('https://www.linkedin.com/games/queens/'))).toBe('games');
  });

  it('treats /mwlite/ mobile routes consistently with desktop routes', () => {
    expect(classifyRoute(new URL('https://www.linkedin.com/mwlite/'))).toBe('home-feed');
    expect(classifyRoute(new URL('https://www.linkedin.com/mwlite/feed/'))).toBe('home-feed');
    expect(
      classifyRoute(
        new URL('https://www.linkedin.com/mwlite/feed/?highlightedUpdateUrn=urn:li:activity:1')
      )
    ).toBe('other');
    expect(classifyRoute(new URL('https://www.linkedin.com/mwlite/notifications/'))).toBe(
      'notifications'
    );
    expect(classifyRoute(new URL('https://www.linkedin.com/mwlite/games/queens/'))).toBe('games');
  });

  it('treats single posts, messaging, jobs, profiles, company pages, and search as other', () => {
    const urls = [
      'https://www.linkedin.com/feed/update/urn:li:activity:999/',
      'https://www.linkedin.com/posts/alice_great-post-activity-999/',
      'https://www.linkedin.com/messaging/',
      'https://www.linkedin.com/messaging/thread/2-abc/',
      'https://www.linkedin.com/jobs/',
      'https://www.linkedin.com/mynetwork/',
      'https://www.linkedin.com/in/alice/',
      'https://www.linkedin.com/in/alice/recent-activity/all/',
      'https://www.linkedin.com/company/acme/posts/',
      'https://www.linkedin.com/search/results/all/?keywords=rust',
    ];
    for (const raw of urls) {
      expect(classifyRoute(new URL(raw))).toBe('other');
    }
  });
});
