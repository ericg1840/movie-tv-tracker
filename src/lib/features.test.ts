import { describe, it, expect } from 'vitest';
import { nextEpisode } from './upNext';
import { outNow } from './outNow';
import { matchingServices } from './services';
import type { Title } from '../types';

const seasons = [
  { season_number: 1, name: 'Season 1', episode_count: 2 },
  { season_number: 2, name: 'Season 2', episode_count: 2 },
];

describe('nextEpisode', () => {
  it('starts at the beginning', () => {
    expect(nextEpisode(seasons, {})).toEqual({ season: 1, episode: 1 });
  });
  it('moves into the next season', () => {
    expect(nextEpisode(seasons, { '1': [1, 2] })).toEqual({ season: 2, episode: 1 });
  });
  it('returns null when everything is watched', () => {
    expect(nextEpisode(seasons, { '1': [1, 2], '2': [1, 2] })).toBeNull();
  });
});

describe('outNow', () => {
  const title = (over: Partial<Title>) =>
    ({
      id: 'a',
      status: 'want_to_watch',
      released_on: '2026-06-10',
      added_at: '2026-05-01T12:00:00',
      ...over,
    }) as Title;

  it('includes a saved title that has since come out', () => {
    expect(outNow([title({})], '2026-06-12', [])).toHaveLength(1);
  });
  it('skips ones added after release, too old, unreleased or dismissed', () => {
    expect(outNow([title({ added_at: '2026-06-11T12:00:00' })], '2026-06-12', [])).toEqual([]);
    expect(outNow([title({})], '2026-08-01', [])).toEqual([]);
    expect(outNow([title({})], '2026-06-09', [])).toEqual([]);
    expect(outNow([title({})], '2026-06-12', ['a'])).toEqual([]);
  });
});

describe('matchingServices', () => {
  const providers = {
    link: '',
    flatrate: [{ provider_id: 1, provider_name: 'Netflix Standard with Ads', logo_path: '' }],
  };
  it('treats an ad tier as the same service', () => {
    expect(matchingServices(providers, ['Netflix'])).toHaveLength(1);
  });
  it('ignores services you do not have', () => {
    expect(matchingServices(providers, ['Hulu'])).toEqual([]);
    expect(matchingServices(null, ['Netflix'])).toEqual([]);
  });
});
