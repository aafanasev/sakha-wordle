# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## About the Project

This is a Wordle clone localized for the **Yakut (Sakha) language** (`Сахалыы`), branded **Буордулу**. The game picks a daily 5-letter Yakut word and gives players 6 attempts to guess it. The UI strings are in Yakut; the codebase is in TypeScript + React.

**Logo:** four game tiles in a 2×2 grid spelling С А Х А, in white Inter ExtraBold (as outlines) on green `#22c55e`, yellow `#eab308`, slate `#64748b` and green. The green and yellow are the game's own tile colours (Tailwind `green-500`, `yellow-500`). On a 32-unit grid the tiles are 15 wide with a gap of 2 and corners of 3. `public/logo.svg` is the master. Below 48 px the letters can't be read, so the 16 and 32 px images inside `public/favicon.ico` are the coloured squares alone, drawn on whole pixels; don't regenerate them by plainly downscaling the master. `apple-touch-icon.png` and `logo-maskable512.png` put the grid on a full white square, because iOS shows transparency as black and Android crops icons to its own shape.

## Commands

```bash
npm start          # Dev server
npm test           # Run tests (watch mode by default)
npm run lint       # Check formatting with Prettier
npm run fix        # Auto-fix formatting with Prettier
npm run build      # Production build
npm run pack       # Full release: fix + test + build → output to /docs
```

Run a single test file:
```bash
npm test -- --testPathPattern=App.test
```

## Architecture

All game logic lives in `src/App.tsx` (a single stateful component). There is no Redux or global state management — everything is local React state passed down as props.

**Key data flow:**
- `src/constants/wordlist.ts` — `ANSWERS`, the answer words mapped to their definitions; `WORDS` is its keys in order (daily word is derived from epoch offset)
- `src/lib/definitions.ts` — `getDefinition()` for the result screen's word card
- `src/constants/validGuesses.ts` — additional accepted guesses that aren't answers
- `src/lib/words.ts` — `getWordOfDay()` selects today's solution by index from the word list; epoch is January 1, 2022
- `src/lib/statuses.ts` — `getGuessStatuses()` / `getStatuses()` compute per-character `CharStatus` (`absent` | `present` | `correct`)
- `src/lib/stats.ts` + `src/lib/localStorage.ts` — persistence of game state and statistics in `localStorage`
- `src/lib/analytics.ts` — Firebase Analytics wrapper (`log(eventName, params?)`)
- `src/lib/performance.ts` — real players' load timings for Firebase Performance Monitoring, sent from the live site only; the `app_start` trace's `main_js` attribute says how `main.js` was fetched (`worker`, `cache`, `revalidated`, `network`)
- `src/constants/settings.ts` — game constants (`MAX_WORD_LENGTH=5`, `MAX_CHALLENGES=6`, timing values)
- `src/constants/strings.ts` — all UI strings in Yakut; edit here for any copy changes

**Component structure:**
- `Grid` → `CompletedRow` / `CurrentRow` / `EmptyRow` → `Cell` — renders the guess board
- `Keyboard` → `Key` — on-screen keyboard; receives `guesses` to color-code keys
- `InfoModal`, `StatsModal`, `SettingsModal` → `BaseModal` — modal dialogs via `@headlessui/react`
- `Alert` — transient flash messages

**Settings persisted to localStorage:**
- `theme` (`dark` | `light`)
- `keyboard` — keyboard layout (`default` or alternate)
- `vibration` — key haptics (`on` | `off`, on by default)

**Deployment:** The production build is committed to `/docs` and served via GitHub Pages. Run `npm run pack` to rebuild it.

## Service worker

`src/service-worker.ts` caches the whole build, so that a return visit loads with no network. CRA builds it with Workbox into `service-worker.js`, for production only. `src/lib/serviceWorker.ts` registers it and decides when a new version takes over. The answer list has wrapped around, so adding a word changes today's word, and a player must not play today's game on an outdated copy. A new version therefore takes over, with a reload, only while the player hasn't started today's game (no guess for today's word, no letter typed); otherwise it waits for a later visit.

- Never rename `service-worker.js`: browsers look for new versions at that address.
- `npm start` doesn't register it. To try it, serve `build/` on localhost, for example `python3 -m http.server -d build`, and use Chrome DevTools → Application → Service workers.
- **To switch it off** after a bad release: delete `src/service-worker.ts`, put the code below in `public/service-worker.js`, then `npm run pack` and push. Each player's browser installs it on their next visit; it deletes the cache, removes itself and reloads the page, which then loads from the network as before.

```js
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll())
      .then((clients) => clients.forEach((client) => client.navigate(client.url)))
  )
})
```

## Adding New Words

Add answer words to `ANSWERS` in `src/constants/wordlist.ts`, each with its definition (an empty string shows no definition). Append new words at the end: the key order is the daily schedule, so inserting or removing a word changes every later day's word. Use `src/constants/validGuesses.ts` for additional accepted-but-not-answer words. Words must be exactly 5 characters (Yakut alphabet).
