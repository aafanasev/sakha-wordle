# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex and others) when working with code in this repository. If a change makes something in this file wrong, update it in the same PR.

## About the Project

This is a Wordle clone localized for the **Yakut (Sakha) language** (`Сахалыы`), branded **Буордулу**. The game picks a daily 5-letter Yakut word and a daily 6-letter one, and gives players 6 attempts to guess each. A `5 | 6` switch in the header chooses the mode. The UI strings are in Yakut; the codebase is in TypeScript + React.

**Logo:** four game tiles in a 2×2 grid spelling С А Х А, in white Inter ExtraBold (as outlines) on green `#22c55e`, yellow `#eab308`, slate `#64748b` and green. The green and yellow are the game's own tile colours (Tailwind `green-500`, `yellow-500`). On a 32-unit grid the tiles are 15 wide with a gap of 2 and corners of 3. `public/logo.svg` is the master. Below 48 px the letters can't be read, so the 16 and 32 px images inside `public/favicon.ico` are the coloured squares alone, drawn on whole pixels; don't regenerate them by plainly downscaling the master. `apple-touch-icon.png` and `logo-maskable512.png` put the grid on a full white square, because iOS shows transparency as black and Android crops icons to its own shape.

## Commands

```bash
npm start          # Dev server
npm test           # Run tests (watch mode by default)
npm run lint       # Check formatting with Prettier
npm run fix        # Auto-fix formatting with Prettier
npm run build      # Production build
npm run pack       # Full release: fix + test + bump version + build → output to /docs
npm run e2e        # Browser tests (Playwright) against build/: run `npm run build` first
```

Run a single test file:
```bash
npm test -- --testPathPattern=App.test
```

Run the browser tests in one browser, or one file:
```bash
npm run e2e -- --project=desktop-chromium
npm run e2e -- e2e/modes.spec.ts
```

The lint, test, browser test and bundle size workflows start only for the files in their `paths` lists. When a check starts to depend on a new file, such as a config file, add it there.

## Browser Tests

`e2e/` holds Playwright tests that play the production build, served by `e2e/server.js`, in the projects of `playwright.config.ts`: Chromium, Firefox and WebKit on a desktop, and Pixel 7, iPhone 14 and iPhone SE profiles (screen size, touch, user agent). `.github/workflows/e2e.yml` runs each project as its own job and uploads the HTML report when one fails. The tests:
- fix the clock on December 20, 2026 in `Asia/Yakutsk`, and work out the day's words with `getWordOfDay`, so new words don't break them; wrong guesses come from the word lists
- play as someone who has opened the game before, so How to play stays closed; `test.use({ isFirstVisit: true })` starts with nothing saved
- block every request that isn't to the local server (analytics), and fail on any uncaught page error
- find tiles by `data-testid="row"` / `"cell"` and their colour by `data-status`, and keys by their names (Enter and Delete have `aria-label`s)
- tap keys with `force`, since on iOS an invisible switch covers each key (see `Key.tsx`); Playwright can't press Cyrillic keys, so the physical keyboard test sends their `keyup` events

`e2e/game.ts` has the shared helpers. Only Chromium is installed in Claude's cloud sessions: run the other projects in CI.

## Bundle Size

For pull requests that change the build, `.github/workflows/bundle-size.yml` builds the PR merged into its base branch, and the base itself, and comments on the PR with the size of each (gzipped, as the site serves it; images as they are), split into what loads on opening (`index.html` with the entry JS and CSS), JS chunks loaded later and other files. It updates the one comment on later pushes; a PR from a fork gets the report in the run's summary only. `.github/bundle-size.js` does the measuring: `node .github/bundle-size.js measure build > size.json`, then `compare base.json pr.json`. Files are matched by name without the content hash.

## Architecture

`src/App.tsx` holds the settings and the mode, and renders `src/Game.tsx` keyed by mode: `Game` holds all the game logic of one mode (a single stateful component), so switching modes mounts it afresh. There is no Redux or global state management — everything is local React state passed down as props.

**Modes:** each mode (`Mode` = `5` | `6`) has its own word lists, schedule, saved game and statistics; settings are shared. The 5-letter mode keeps the storage keys from before modes (`gameState`, `gameStats`); the 6-letter one adds the mode to them (`gameState6`, `gameStats6`). `mode` in localStorage remembers the last mode, and `#5` / `#6` in the URL opens one. The result screen links to the other mode until that mode's word of the day is won or lost (`isFinishedToday`). Every board saves its game as soon as it opens, so a player with nothing in localStorage (`hasSavedData`) is on their first visit, and `Game` opens How to play for them. So nothing may write to localStorage before the first render.

**Key data flow:**
- `src/constants/wordlist5.ts` — `WORDS_5`, the answer words in the order they are played; `SCHEDULE_5`, the dated eras that say how many of them the daily word cycles through
- `src/constants/definitions5.ts` — `DEFINITIONS_5`, each answer word mapped to its definition, in the same order as `WORDS_5`
- `src/constants/validGuesses5.ts` — additional accepted guesses that aren't answers
- `src/constants/wordlist6.ts` (`WORDS_6`, `SCHEDULE_6`), `definitions6.ts` (`DEFINITIONS_6`) and `validGuesses6.ts` (`VALID_GUESSES_6`) — the same for the 6-letter mode
- `src/lib/words.ts` — `GAMES[mode]`: each mode's solution, puzzle number and word-list check; `getWordOfDay(mode)` selects today's solution from the mode's word list with `getSchedulePosition`. Puzzle numbers count days from the first era's date: January 1, 2022 for 5 letters (numbered from 0), and launch day, December 12, 2026, for 6 letters (numbered №1)
- `src/lib/definitions.ts` — definitions are only shown on the result screen, so each mode's file is a separate chunk (`definitions5` / `definitions6`, about 11 KB gzipped each) kept out of `main.js`. `Game` starts loading it once the board is on screen; `useDefinition` shows the definition when it arrives, and nothing if loading fails. Never import `definitions5.ts` or `definitions6.ts` statically from app code: that puts them back into `main.js`
- `src/lib/statuses.ts` — `getGuessStatuses(guess, solution)` / `getStatuses(guesses, solution)` compute per-character `CharStatus` (`absent` | `present` | `correct`)
- `src/lib/stats.ts` + `src/lib/localStorage.ts` — persistence of game state and statistics in `localStorage`
- `src/lib/analytics.ts` — Firebase Analytics wrapper (`log(eventName, params?)`). The `page_view` of each visit sets the user property `display_mode`, which Google Analytics keeps for the player's later events: `standalone` when the game was opened from a Home Screen icon, `browser` otherwise
- `src/lib/performance.ts` — real players' load timings for Firebase Performance Monitoring, sent from the live site only, and to Analytics as the `app_start` event (`seconds`, `main_js`); the `app_start` trace's `main_js` attribute says how `main.js` was fetched (`worker`, `cache`, `revalidated`, `network`)
- `src/constants/settings.ts` — game constants (`MAX_CHALLENGES=6`, timing values); the word length is the mode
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
- `reminders` — the daily reminder (`on` | `off`, off by default)
- `mode` — the last mode played (`5` | `6`)

**Deployment:** The production build is committed to `/docs` and served via GitHub Pages. Run `npm run pack` to rebuild it.

**Version:** `version` in `package.json`, shown at the bottom of the Settings popup (`.env` passes it to the build as `REACT_APP_VERSION`). `npm run pack` raises the minor number, so every release has its own: commit `package.json` and `package-lock.json` together with `docs/`. When a change to `docs/` reaches `main`, `.github/workflows/release.yml` tags the commit `v<version>` and publishes a GitHub release listing the PRs merged since the last one. It fails if that version already has a release.

`.github/workflows/live.yml` runs `scripts/live.js` after each Pages deployment and daily: it fetches every file of `docs/` from the live site and fails unless each one is served byte for byte as committed. A deployment once reported success but served some files empty, `index.html` among them, and the site loaded as a blank page; re-running the `pages-build-deployment` workflow publishes the files again. `--wait 15` retries for 15 minutes, since the CDN can serve the previous files for up to 10 minutes after a deployment. In Claude's cloud sessions, run it with `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt` so `fetch` goes through the proxy.

## Analytics data

`scripts/analytics.js` reads Google Analytics through its official API, with no dependencies. It runs in GitHub Actions, where `google-github-actions/auth` signs in to Google with short-lived access, so no key is stored: Google trusts this repository's workflows to act as `analytics-reader@wordle-9c4d8.iam.gserviceaccount.com`, which can only view the Analytics property. Start either workflow with "Run workflow" in the Actions tab:
- `.github/workflows/load-time.yml` prints how long the game took to open in each of the last weeks, from the `app_start` event. `seconds` and `main_js` are custom dimensions in Analytics; a new event parameter needs one too before the API can read it.
- `.github/workflows/weekly-words.yml` fetches last week's rejected words, looks them up in the dictionary files kept in the Git history, and Claude adds the good ones in one PR (skill `weekly-words`). `scripts/skippedWords.txt` lists the words already turned down or shown to the owner, so they don't come back.

The repository is public, and so are the workflows' logs: print only counts and totals, never the words players typed.

## Service worker

`src/service-worker.ts` caches the whole build, so that a return visit loads with no network. CRA builds it with Workbox into `service-worker.js`, for production only. `src/lib/serviceWorker.ts` registers it and decides when a new version takes over: with a reload, only while the board on screen hasn't started today's puzzle (no guess saved for it, no letter typed); otherwise it waits until that is safe, on a later visit or when the app comes back to the foreground. A new version also takes over once the last tab of the old one closes. Schedule eras keep today's word the same across releases, but as a safety net the saved game records its puzzle number (`day`), and `getGame` keeps a started puzzle's word for the rest of that day, in each mode.

- Never rename `service-worker.js`: browsers look for new versions at that address.
- The precache list is every file of the build, so new chunks (such as the definitions) are cached with no change here.
- `src/lib/precache.ts` refuses empty files, error statuses and an `index.html` that doesn't load the new version's `main.js` and `main.css`, which fails the new version's installation. GitHub Pages once served empty files after a deployment, and a cached empty `index.html` would keep the game blank; while the CDN catches up it can also serve the previous release's `index.html`, whose bundles the new version doesn't cache. The previous version keeps serving, and the browser tries again on a later visit.
- Switching to an untouched board retries a version held back by a started game in the other mode.
- A version asked to take over that hasn't done so within 10 seconds is asked again, and a newer waiting version replaces it.
- Every address on the site without a file extension gets the cached game, so a new page needs an address ending in a file name (such as `help.html`), or an entry in the `NavigationRoute` denylist.
- If a release crashes the game before `serviceWorker.ts` runs, nothing asks the fixed version to take over, so it waits until every tab of the game closes, which on a Home Screen app can take days. Use the switch-off below for a release like that.
- A player still on an old version shows it in Settings; the `main_js` attribute in Firebase Performance shows how many loads came from the worker.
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

## Daily reminder

A push notification at 08:00 in Yakutsk. There is no server: Firebase Cloud Messaging keeps the players who turned it on, and a recurring campaign in the Firebase console (Messaging) sends the text, so the time and the words change there without a release.

- `src/lib/reminders.ts` turns it on and off in Settings, and on from the popup after a win (only for players who can turn it on and haven't). Each visit renews the registration. `firebase/messaging` is a separate chunk that runs only for players who use reminders; the service worker caches it for everyone, like every chunk.
- `src/service-worker.ts` shows the notification, and a tap on it opens the game with `utm_source=reminder`, which tells these visits apart in Analytics.
- `vapidKey` in `src/lib/firebase.ts` is the public half of the project's Web Push key pair. Never replace the pair: everyone who turned reminders on would stop getting them.
- iPhones and iPads allow notifications only in a game opened from the Home Screen, on iOS 16.4 or later. In Safari the switch is disabled and says so; in browsers with no push it is hidden.

## Adding New Words

Add answer words to `WORDS_5` in `src/constants/wordlist5.ts`, and each one's definition to `DEFINITIONS_5` in `definitions5.ts`, in the same order (an empty string shows no definition; a test checks the two lists match). Use `src/constants/validGuesses5.ts` for additional accepted-but-not-answer words. Words must be exactly 5 characters (Yakut alphabet). The 6-letter mode works the same way with `WORDS_6` and `SCHEDULE_6` in `wordlist6.ts`, `DEFINITIONS_6` in `definitions6.ts` and `validGuesses6.ts`, with words of exactly 6 characters.

The daily word comes from `SCHEDULE_5` (or `SCHEDULE_6`), a list of eras `{ from: 'YYYY-MM-DD', words: N }`: from each era's date, the daily word cycles through the first N answers. On an era's first day the cycle carries on from where it had got to, so the rest of the current pass is played, then the new words. Days before an era keep their words. So:
- **Append new answers at the end, and add one era** with the new total, dated after the release will be on the live site (at least the day after `npm run pack` is merged). Without it, the new words are never played, and a test fails.
- **Never insert, remove or reorder answers, and never change an era that has begun.** Either changes the words of past days, and of today for players who already started.
- Unit tests in `src/lib/words.test.ts` check the eras and keep the words of some past days fixed.

To look a word up, use the explanatory dictionary's 5- and 6-letter headwords, with their part of speech and definition, which were removed from the repository: `git show 9cd27f4^:data/5LetterWords.ts` and `6LetterWords.ts`. Don't use dictionary websites. Leave a word that isn't there to the owner.

Before eras, the daily word was `WORDS_5[day % WORDS_5.length]`, and the 5-letter list had already been played through 6 times, so appending one word changed today's word and every later one.

## Browser support

`browserslist` in `package.json` sets the oldest browsers the production build runs on: Chrome 87, Edge 88, Firefox 78, Safari and iOS 14, Samsung Internet 14 and Opera 73. These all support ES2020, so Babel leaves modern syntax as it is; the earlier `>0.2%` targets reached IE 11 and made `main.js` about 9 KB bigger gzipped. Every browser on an iPhone uses the system's Safari, so on iOS the iOS version is what counts. In Analytics for October 12 – December 11, 2026, 4 of 1,702 active users were below this floor, and 3 of them looked like bots. Check Analytics (Explore → Free form: OS version, Browser, Browser version, Active users) before raising it.

- After changing `browserslist`, delete `node_modules/.cache` before building. CRA's build caches don't notice the change, and would reuse code built for the old targets.
- `npx update-browserslist-db@latest` refreshes the browser data (`caniuse-lite`). With fixed versions it doesn't change which browsers are supported.

## Agent workflow

Issues and PRs go through these steps. The instructions for each are in `.claude/skills`.

| Step | Started by | Skill |
|---|---|---|
| Plan | `plan` label, then `/plan <feedback>` comments on the issue | `plan-issue` |
| Implement | `implement` label | `implement-issue` |
| Review | a push to a PR that isn't a draft | `review-pr` |
| Add words | Mondays at 9 AM in Seattle, or "Run workflow" in the Actions tab | `weekly-words` |
| Learn | Mondays at 3 PM in Seattle, or "Run workflow" in the Actions tab | `weekly-lessons` |

### All work

- When you notice a flaky test or a possible bug you aren't fixing, open an issue for it, or ask for one if you can't. Two that were only mentioned in PRs #80 and #83 became #86 and #87.
- Don't write code comments that say what was left out or why. Put that in the PR description.
- Prefer less code over handling rare, harmless cases.
- For a small UI problem, reproduce it first, then fix it only in the component that has it, rather than adding props to shared ones. If it doesn't reproduce, drop the fix.
- When a PR changes the UI and you already made a screenshot of the change, show it in the PR description too, without adding the image file to `main`. Don't make a screenshot only for this.

### Planning a change

Before building any new channel, service or repository, send the owner a five-line check and wait for their OK (in an unattended run, post it as a comment on the issue and stop):
- **Goal:** the number it should move.
- **Simplest option:** including what the game already does.
- **Riskiest assumption:** checked with a source or a quick test, not a guess.
- **What the player does:** every tap, with limits stated first.
- **Stop rule:** when we drop it. If it needs a second rebuild, stop and rethink the goal with the owner first.

Small fixes and word updates skip this check.

### Unattended runs

When nobody is in the conversation to answer (`weekly-lessons` may change tests, lint rules and this file without an issue, and `weekly-words` may add valid guesses and skipped words):
- Don't wait for approval. If something essential is unclear, comment on the issue with the question and stop.
- Run these before opening a PR: `npm run lint`, `CI=true npm test`, `npm run build`, then `npm run e2e -- --project=desktop-chromium`.
- Never delete or weaken a test to make it pass. If a test is wrong, say why in the PR.
- Don't change `.github/`, `.claude/`, dependencies, the word lists in `src/constants` or `docs/` unless the issue asks for it. Changing a word list changes the daily word, and `docs/` is the live site.
- Don't write or reword Yakut text yourself. Ask the owner for the wording.
- After 3 failed attempts at the same problem, open a draft PR that says what failed, and stop.
- Never merge a PR or push to `main`.

### Review checklist

The `review-pr` skill checks these, in this order. The list is here rather than in the skill because `weekly-lessons` adds to it, and Claude Code refuses edits under `.claude/` in the workflows.

1. Does it do what the issue or plan asks, and nothing unrelated?
2. Bugs: wrong results, crashes, races, leaks, broken callers.
3. Failure cases of code that loads, caches or waits for something: what happens when a file is empty, is an error page or comes from another release, when the player is offline, and when a step never finishes? The review passed PR #49 twice with bugs of this kind.
4. Rules in this file that it breaks, and statements here that it makes wrong.
5. Changed behaviour without a test, where a test is practical.
6. Tests that were deleted or weakened without a stated reason.
7. Changes to the answer lists in `src/constants/wordlist*.ts`: words only appended, a new era in `SCHEDULE_5` / `SCHEDULE_6` with the new total, dated after the release reaches the live site, no change to an era that has begun, and each new word's definition added to `definitions5.ts` / `definitions6.ts` (see "Adding New Words").

### Responding to review

- Before changing code, read the PR description, the issue it links to and the latest "Plan vN" comment there. If a review comment conflicts with the plan, say so instead of changing it, unless the owner wrote it.
- Before pushing a fix, run the checks listed under "Unattended runs" that you're able to run.
- The repository owner's comments are decisions. If you disagree, say so once and wait for an answer.
- Cloud sessions post under the owner's account. A comment marked as written by Claude Code isn't the owner's decision.
- A reviewer agent's comments are suggestions. Check each one first, then fix it or reply with the reason it's wrong.
- Fix only what the comment asks. Suggest other findings as a new issue.
- For a bug, add a test that fails without the fix.
- After 3 rounds of fixes, stop and summarize what is still open.
