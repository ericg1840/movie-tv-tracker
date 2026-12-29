# 🎬 AfterCredits

A mobile-friendly personal tracker for movies/shows you want to watch, are
watching, or have watched — plus a view for upcoming releases you're
looking forward to. Titles are pulled in from [OMDb](https://www.omdbapi.com/),
streaming availability from [TMDB](https://www.themoviedb.org/)/JustWatch,
and everything is stored in [Neon](https://neon.com/). No login:
it's just for you.

Built with React + TypeScript + Vite + Tailwind CSS, and deployed to GitHub
Pages via GitHub Actions.

## 1. Create a Neon project

1. Create a free project at [neon.com](https://neon.com/).
2. Enable **Auth**, then the **Data API** using Neon Auth as its provider.
   Leave the default grants to signed-in users switched off.
3. In the **SQL Editor**, run [`db/schema.sql`](db/schema.sql). This creates
   the `titles` table and lets anonymous visitors use it.
4. In the Auth settings, add your site's address (for example
   `https://<user>.github.io`) as a trusted domain, and turn off sign-ups.
5. Copy the **Auth URL** and the **Data API URL** — you'll need both below.

> This app has no login and talks to Neon directly from the browser, so don't
> put anything sensitive in it. Anyone who finds those two URLs could
> read/write your watchlist — that's the tradeoff for keeping this a simple,
> single-user, backend-free app.

## 2. Get an OMDb API key

Sign up for a free key at [omdbapi.com/apikey.aspx](https://www.omdbapi.com/apikey.aspx)
(1,000 requests/day on the free tier).

## 3. Get a TMDB API key

Used only for the "Where to watch" streaming availability lookup. Create a
free account at [themoviedb.org](https://www.themoviedb.org), then go to
**Settings -> API**, request a key (choose "Developer"), and copy the
**API Key (v3 auth)** value.

## 4. Configure environment variables (local dev)

```bash
cp .env.example .env
```

Fill in `.env` with your Neon Auth and Data API URLs, OMDb API key, and TMDB API key.

## 5. Run locally

```bash
npm install
npm run dev
```

Open the printed local URL. To try it on your phone while developing, run
`npm run dev -- --host` and open `http://<your-computer's-LAN-IP>:5173` on
your phone (same Wi-Fi network).

## 6. Deploy to GitHub Pages

1. Push this repo to GitHub.
2. In the repo, go to **Settings -> Pages** and set **Source** to
   **GitHub Actions**.
3. Go to **Settings -> Secrets and variables -> Actions** and add four
   repository secrets:
   - `VITE_NEON_AUTH_URL`
   - `VITE_NEON_DATA_API_URL`
   - `VITE_OMDB_API_KEY`
   - `VITE_TMDB_API_KEY`
4. Push to `main` (or run the "Deploy to GitHub Pages" workflow manually
   from the **Actions** tab). The site builds and deploys automatically —
   the URL will be shown on the **Settings -> Pages** screen and in the
   workflow run summary.

Since the built site is static, these keys end up visible in the shipped
JavaScript bundle. That's expected for a backend-free app like this — avoid
putting anything more sensitive than a personal watchlist behind it.

Once deployed, open the site on your phone and use **Share -> Add to Home
Screen** (iOS) or the browser's **Install app** option (Android/Chrome) for
a quick, app-like way to add titles on the go.

## How it works

- **Add**: search OMDb by title, tap **Add** to save it to Neon with
  status `want_to_watch`.
- **Watchlist**: everything you want to watch or are currently watching,
  for titles that have already been released.
- **Upcoming**: anything with a release date in the future — OMDb has
  entries (and release dates) for many not-yet-released movies/shows, so
  searching for something before it's out still works.
- **Watched**: things you've marked watched, with an optional 1–10 rating.
- **Where to watch**: tap any title to open its details, including streaming/
  rental/purchase availability in the US (via TMDB/JustWatch).

## Project structure

```
src/
  lib/omdb.ts        OMDb API calls
  lib/tmdb.ts          TMDB watch-providers lookup
  lib/db.ts            Neon client
  lib/titles.ts        Neon reads/writes for the titles table
  context/TitlesContext.tsx  shared app state
  components/          UI (search, lists, cards, bottom nav)
db/schema.sql          run once in the Neon SQL editor
.github/workflows/deploy.yml  GitHub Pages deploy
```
