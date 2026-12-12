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
- `src/constants/wordlist5.ts` — `ANSWERS`, the answer words mapped to their definitions; `WORDS` is its keys in order (daily word is derived from epoch offset)
- `src/lib/definitions.ts` — `getDefinition()` for the result screen's word card
- `src/constants/validGuesses5.ts` — additional accepted guesses that aren't answers
- `src/constants/wordlist6.ts` (`ANSWERS_6`, `WORDS_6`) and `validGuesses6.ts` (`VALID_GUESSES_6`) — the same pair for the planned 6-letter mode; nothing imports them yet, so they stay out of the bundle
- `src/lib/words.ts` — `getWordOfDay()` selects today's solution by index from the word list; epoch is January 1, 2022
- `src/lib/statuses.ts` — `getGuessStatuses()` / `getStatuses()` compute per-character `CharStatus` (`absent` | `present` | `correct`)
- `src/lib/stats.ts` + `src/lib/localStorage.ts` — persistence of game state and statistics in `localStorage`
- `src/lib/analytics.ts` — Firebase Analytics wrapper (`log(eventName, params?)`)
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

## Adding New Words

Add answer words to `ANSWERS` in `src/constants/wordlist5.ts`, each with its definition (an empty string shows no definition). Append new words at the end: the key order is the daily schedule, so inserting or removing a word changes every later day's word. The schedule has already wrapped round (`index % WORDS.length`), so appending a word changes today's word too, and every later one. Use `src/constants/validGuesses5.ts` for additional accepted-but-not-answer words. Words must be exactly 5 characters (Yakut alphabet).

`data/` holds candidates, not part of the app. `5LetterWords.ts` and `6LetterWords.ts` map every 5- and 6-letter headword of «Саха тылын быһаарыылаах тылдьыта» that the keyboard can type to its attribution (part of speech and usage labels) and definition. `5LetterCandidates.ts` holds their nouns that are in neither 5-letter list, and `6LetterCandidates.ts` all their nouns. `5LetterSelected.ts` and `6LetterSelected.ts` are the nouns the owner chose from those, already split into the `src/constants` lists. Copy chosen words into `src/constants`; keep these lists out of `src`.
