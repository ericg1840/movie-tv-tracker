import type { Season } from './tmdb';

export interface EpisodeRef {
  season: number;
  episode: number;
}

/** The first episode, in airing order, that hasn't been ticked off. */
export function nextEpisode(
  seasons: Season[],
  watched: Record<string, number[]>,
): EpisodeRef | null {
  for (const season of [...seasons].sort((a, b) => a.season_number - b.season_number)) {
    const seen = new Set(watched[String(season.season_number)] ?? []);
    for (let episode = 1; episode <= season.episode_count; episode++) {
      if (!seen.has(episode)) return { season: season.season_number, episode };
    }
  }
  return null;
}
