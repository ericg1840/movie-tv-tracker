const apiKey = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';
const REGION = 'US';

if (!apiKey) {
  throw new Error(
    'Missing VITE_TMDB_API_KEY. Copy .env.example to .env and fill it in.',
  );
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface WatchProviders {
  link: string;
  flatrate?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
}

export function providerLogoUrl(logoPath: string): string {
  return `https://image.tmdb.org/t/p/w92${logoPath}`;
}

async function findTmdbTarget(
  imdbId: string,
): Promise<{ id: number; mediaType: 'movie' | 'tv' } | null> {
  const res = await fetch(
    `${BASE_URL}/find/${imdbId}?api_key=${apiKey}&external_source=imdb_id`,
  );
  if (!res.ok) return null;
  const data = await res.json();
  if (data.movie_results?.length) return { id: data.movie_results[0].id, mediaType: 'movie' };
  if (data.tv_results?.length) return { id: data.tv_results[0].id, mediaType: 'tv' };
  return null;
}

export async function getWatchProviders(imdbId: string): Promise<WatchProviders | null> {
  const target = await findTmdbTarget(imdbId);
  if (!target) return null;

  const res = await fetch(
    `${BASE_URL}/${target.mediaType}/${target.id}/watch/providers?api_key=${apiKey}`,
  );
  if (!res.ok) return null;

  const data = await res.json();
  const region = data.results?.[REGION];
  if (!region) return null;

  return {
    link: region.link,
    flatrate: region.flatrate,
    rent: region.rent,
    buy: region.buy,
  };
}

export interface TrendingItem {
  id: number;
  media_type: 'movie' | 'tv';
  title: string;
  year: string | null;
  poster_path: string | null;
  rating: number | null;
}

function roundRating(voteAverage: number | undefined): number | null {
  return voteAverage ? Math.round(voteAverage * 10) / 10 : null;
}

export function posterUrl(path: string): string {
  return `https://image.tmdb.org/t/p/w342${path}`;
}

interface TmdbTrendingResult {
  id: number;
  media_type: string;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
  vote_average?: number;
}

export async function getTrending(mediaType?: 'movie' | 'tv'): Promise<TrendingItem[]> {
  const path = mediaType ? `trending/${mediaType}/week` : 'trending/all/week';
  const res = await fetch(`${BASE_URL}/${path}?api_key=${apiKey}`);
  if (!res.ok) throw new Error('Failed to load trending titles');
  const data = await res.json();
  const results: TmdbTrendingResult[] = data.results ?? [];

  return results
    .filter((r) => mediaType || r.media_type === 'movie' || r.media_type === 'tv')
    .map((r) => ({
      id: r.id,
      media_type: mediaType ?? (r.media_type as 'movie' | 'tv'),
      title: r.title ?? r.name ?? 'Untitled',
      year: (r.release_date ?? r.first_air_date ?? '').slice(0, 4) || null,
      poster_path: r.poster_path,
      rating: roundRating(r.vote_average),
    }));
}

export async function getSimilarTitles(imdbId: string): Promise<TrendingItem[]> {
  const target = await findTmdbTarget(imdbId);
  if (!target) return [];

  const res = await fetch(
    `${BASE_URL}/${target.mediaType}/${target.id}/recommendations?api_key=${apiKey}`,
  );
  if (!res.ok) return [];

  const data = await res.json();
  const results: TmdbTrendingResult[] = data.results ?? [];

  return results.slice(0, 12).map((r) => ({
    id: r.id,
    media_type: target.mediaType,
    title: r.title ?? r.name ?? 'Untitled',
    year: (r.release_date ?? r.first_air_date ?? '').slice(0, 4) || null,
    poster_path: r.poster_path,
    rating: roundRating(r.vote_average),
  }));
}

export async function getImdbId(
  tmdbId: number,
  mediaType: 'movie' | 'tv',
): Promise<string | null> {
  const res = await fetch(`${BASE_URL}/${mediaType}/${tmdbId}/external_ids?api_key=${apiKey}`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.imdb_id || null;
}

export interface Trailer {
  key: string;
  name: string;
}

interface TmdbVideo {
  key: string;
  name: string;
  site: string;
  type: string;
  official?: boolean;
}

export async function getTrailer(imdbId: string): Promise<Trailer | null> {
  const target = await findTmdbTarget(imdbId);
  if (!target) return null;

  const res = await fetch(`${BASE_URL}/${target.mediaType}/${target.id}/videos?api_key=${apiKey}`);
  if (!res.ok) return null;

  const data = await res.json();
  const videos: TmdbVideo[] = (data.results ?? []).filter((v: TmdbVideo) => v.site === 'YouTube');

  const trailer =
    videos.find((v) => v.type === 'Trailer' && v.official) ??
    videos.find((v) => v.type === 'Trailer') ??
    videos.find((v) => v.type === 'Teaser') ??
    videos[0];

  return trailer ? { key: trailer.key, name: trailer.name } : null;
}

export interface Season {
  season_number: number;
  name: string;
  episode_count: number;
}

export interface Episode {
  episode_number: number;
  name: string;
  air_date: string | null;
}

export async function getSeasons(imdbId: string): Promise<Season[]> {
  const target = await findTmdbTarget(imdbId);
  if (!target || target.mediaType !== 'tv') return [];

  const res = await fetch(`${BASE_URL}/tv/${target.id}?api_key=${apiKey}`);
  if (!res.ok) return [];

  const data = await res.json();
  const seasons: Season[] = data.seasons ?? [];
  // Season 0 is "Specials" on TMDB, not a real season of the show.
  return seasons.filter((s) => s.season_number > 0);
}

export interface Person {
  id: number;
  name: string;
  profile_path: string | null;
}

export interface Credits {
  director: Person | null;
  cast: Person[];
}

export function profileUrl(path: string): string {
  return `https://image.tmdb.org/t/p/w185${path}`;
}

interface TmdbCastMember {
  id: number;
  name: string;
  profile_path: string | null;
  order: number;
}

interface TmdbCrewMember {
  id: number;
  name: string;
  profile_path: string | null;
  job: string;
}

const MAX_CAST = 10;

export async function getCredits(imdbId: string): Promise<Credits> {
  const target = await findTmdbTarget(imdbId);
  if (!target) return { director: null, cast: [] };

  const res = await fetch(`${BASE_URL}/${target.mediaType}/${target.id}/credits?api_key=${apiKey}`);
  if (!res.ok) return { director: null, cast: [] };

  const data = await res.json();
  const crew: TmdbCrewMember[] = data.crew ?? [];
  const cast: TmdbCastMember[] = data.cast ?? [];

  const directorCrew = crew.find((c) => c.job === 'Director') ?? null;
  const director = directorCrew
    ? { id: directorCrew.id, name: directorCrew.name, profile_path: directorCrew.profile_path }
    : null;

  return {
    director,
    cast: cast
      .slice()
      .sort((a, b) => a.order - b.order)
      .slice(0, MAX_CAST)
      .map((c) => ({ id: c.id, name: c.name, profile_path: c.profile_path })),
  };
}

interface TmdbCombinedCreditItem {
  id: number;
  media_type: 'movie' | 'tv';
  title?: string;
  name?: string;
  character?: string;
  job?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
  popularity: number;
  vote_average?: number;
}

// Talk-show/awards-show cameos where someone appears "as themselves" clutter
// a person's credits without being an actual role, so they're filtered out.
const SELF_CHARACTER = /^\s*(himself|herself|self|themselves)\b/i;

export async function getPersonCredits(personId: number): Promise<TrendingItem[]> {
  const res = await fetch(`${BASE_URL}/person/${personId}/combined_credits?api_key=${apiKey}`);
  if (!res.ok) return [];

  const data = await res.json();
  const cast: TmdbCombinedCreditItem[] = data.cast ?? [];
  // A director's own filmography lives in `crew`, not `cast` (which for them
  // is just rare acting cameos) — narrowed to their actual directing job so
  // this doesn't pull in every minor crew credit (casting, sound, etc).
  const directing: TmdbCombinedCreditItem[] = (data.crew ?? []).filter(
    (c: TmdbCombinedCreditItem) => c.job === 'Director',
  );
  const results = [...cast, ...directing];

  const seen = new Set<string>();
  return results
    .filter(
      (r) =>
        r.poster_path &&
        (r.media_type === 'movie' || r.media_type === 'tv') &&
        !SELF_CHARACTER.test(r.character ?? ''),
    )
    .sort((a, b) => b.popularity - a.popularity)
    .filter((r) => {
      const key = `${r.media_type}-${r.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 20)
    .map((r) => ({
      id: r.id,
      media_type: r.media_type,
      title: r.title ?? r.name ?? 'Untitled',
      year: (r.release_date ?? r.first_air_date ?? '').slice(0, 4) || null,
      poster_path: r.poster_path,
      rating: roundRating(r.vote_average),
    }));
}

export async function getSeasonEpisodes(
  imdbId: string,
  seasonNumber: number,
): Promise<Episode[]> {
  const target = await findTmdbTarget(imdbId);
  if (!target || target.mediaType !== 'tv') return [];

  const res = await fetch(
    `${BASE_URL}/tv/${target.id}/season/${seasonNumber}?api_key=${apiKey}`,
  );
  if (!res.ok) return [];

  const data = await res.json();
  const episodes: { episode_number: number; name: string; air_date: string | null }[] =
    data.episodes ?? [];
  return episodes.map((e) => ({
    episode_number: e.episode_number,
    name: e.name,
    air_date: e.air_date || null,
  }));
}

/** The most popular streaming services in the region. */
export async function getStreamingServices(): Promise<WatchProvider[]> {
  const res = await fetch(
    `${BASE_URL}/watch/providers/tv?api_key=${apiKey}&watch_region=${REGION}`,
  );
  if (!res.ok) throw new Error('Failed to load streaming services');
  const data = await res.json();
  const results: (WatchProvider & { display_priorities?: Record<string, number> })[] =
    data.results ?? [];

  const rank = (p: (typeof results)[number]) => p.display_priorities?.[REGION] ?? 999;
  return results
    .sort((a, b) => rank(a) - rank(b))
    .filter((p) => !/with ads$|amazon channel|apple tv channel|roku premium/i.test(p.provider_name))
    .slice(0, 24);
}
