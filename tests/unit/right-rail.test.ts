import { beforeEach, describe, expect, it } from 'vitest';
import {
  classifyRightRailModule,
  tagRightRailModules,
} from '../../src/content/right-rail';

describe('Right-rail module classifier & tagger', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('splits News and Puzzles even inside a single-child wrapper and classifies recommendations', () => {
    document.body.innerHTML = `
      <aside class="scaffold-layout__aside">
        <section id="feed-news-module">
          <div class="inner-wrapper">
            <div class="news-block"><h2>LinkedIn News</h2></div>
            <div class="puzzles-block">
              <h2>Today's puzzle</h2>
              <a href="/games/queens">Play</a>
            </div>
          </div>
        </section>
        <section class="ad-banner-container" id="ad-card">
          <iframe class="ad-banner"></iframe>
        </section>
        <section id="recs-card">
          <h2>Add to your feed</h2>
        </section>
      </aside>
    `;

    tagRightRailModules(document, true);

    expect(document.getElementById('feed-news-module')?.getAttribute('data-sls-rail')).toBe(
      'news-and-puzzles'
    );
    expect(document.querySelector('.news-block')?.getAttribute('data-sls-rail')).toBe('news');
    expect(document.querySelector('.puzzles-block')?.getAttribute('data-sls-rail')).toBe('puzzles');
    expect(document.getElementById('ad-card')?.getAttribute('data-sls-rail')).toBe(
      'recommendations'
    );
    expect(document.getElementById('recs-card')?.getAttribute('data-sls-rail')).toBe(
      'recommendations'
    );
    expect(classifyRightRailModule(document.getElementById('recs-card')!)).toBe('recommendations');
  });

  it('clears stale data-sls-rail attributes when modules change or leave home-feed', () => {
    document.body.innerHTML = `
      <aside class="scaffold-layout__aside">
        <section id="rail-card"><h2>LinkedIn News</h2></section>
      </aside>
    `;

    tagRightRailModules(document, true);
    const card = document.getElementById('rail-card')!;
    expect(card.getAttribute('data-sls-rail')).toBe('news');

    card.innerHTML = '<h2>Your profile viewers</h2>';
    tagRightRailModules(document, true);
    expect(card.getAttribute('data-sls-rail')).toBeNull();

    tagRightRailModules(document, true);
    card.setAttribute('data-sls-rail', 'news');
    tagRightRailModules(document, false);
    expect(card.getAttribute('data-sls-rail')).toBeNull();
  });
});
