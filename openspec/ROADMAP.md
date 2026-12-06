# Roadmap

Android app (React Native + Expo + TypeScript): Tinder-style swipe cards for Spanish vocabulary.
Fully local on the phone — no backend, no accounts, no network at runtime.

Each step is its own OpenSpec change, approved and committed before the next starts.

1. **`app-skeleton`** — done (archived 2026-09-22).
2. **`android-builds`** — done (archived 2026-09-22).
3. **`vocabulary-import`** — done (archived 2026-09-23). Spanish → English only; CEFR is an
   optional input behind `--cefr` (without it, levels fall back to Doozan frequency bands).
   Data licence: vocabulary CC-BY-SA (Wiktionary via Doozan), example sentences CC-BY (Tatoeba).
   Ask the CEFR dataset author for a licence before any Play Store upload.
4. **`swipe-game-ui`** — done (2026-09-23), built from the Claude Design handoff in
   `docs/design/swipe-game-ui/` as separate changes: `welcome-screen`, `username-screen`,
   `onboarding-forward-only`, `level-screen`, `how-it-works-screen`, `swipe-card`, `swipe-gestures`,
   `game-rules`, `match-overlay`, `settings-screen`, `words-screen`, `progress-screen`. Streaks and
   statistics (listed as later below) came with the Progress tab.

Later: undo, English → Spanish, hints, topics. Example sentences: browsing a word's up-to-3
sentences on the flipped card is done (`example-sentences`, 2026-11-26); Bulgarian translations,
sentences in My words, and fill-in-the-gap exercises are not planned yet.

Review: a "Review" button in My words replays the Known or Still learning list — up to 100 of its
words at random, played like a batch, answers counting as ordinary swipes (`review-word-list`,
2026-12-06).

Releases: `pnpm build:preview:release` publishes every EAS preview build as a GitHub release with
its APK and notes from the Conventional Commits since the previous one (`preview-release`,
2026-12-06). No release pull requests, no `CHANGELOG.md`, no version bumps per build.

Upkeep: the app moved to Expo SDK 58 (`upgrade-sdk-58`, 2026-11-27). The swipe card still uses
Gesture Handler's builder API (`Gesture.Pan()`, `Gesture.Tap()`), which version 3 deprecates; moving
it to the hook API (`usePanGesture`, `useTapGesture`) is a change of its own, due before a Gesture
Handler release drops the builder API.

## Decisions agreed for step 4

- **Card:** Spanish lemma (with article for nouns); tap to reveal up to 3 English meanings and
  up to 3 examples, one at a time — tap the example box for the next (changed 2026-11-26; was 1
  example). Swipe right = know it, left = don't; ✓/✗ buttons do the same.
- **Session:** batches of 100, learned in rounds: a round shows each card once, and the next round is
  the words not learned yet, until none are left (changed 2026-11-25; before that, one pass and an
  optional practise round). No re-queueing within a round — missed words ~4 cards later was too
  frequent and batches never finished (2026-09-23). Between rounds: "Continue with the {n} left", or
  "Next batch" (new words first, then ones still being learned), leaving the rest. The batch is saved per choice of
  settings and resumes after a restart. "It's a match!" only for words missed before the current
  batch.
- **Known** = the word's most recent swipe was right. Every swipe is logged (word, direction, time).
- **Settings:** level Beginner (A1+A2) / Intermediate (B1) / Advanced (B2) / Full (everything,
  including no CEFR); "include lower levels" checkbox (n/a for Full); "include known words" toggle.
  No topic picker (sources have no topics).
- **Order:** CEFR level, then frequency rank ascending; no-CEFR words last.
- **Vocabulary DB:** ship `assets/vocabulary/vocabulary.db` as a bundled asset opened with
  `SQLiteProvider assetSource`; on launch, if its `metadata.dataset_version` differs from the
  installed copy, overwrite it (`forceOverwrite`). Progress lives in a separate `progress.db`, so
  dictionary updates never touch statistics.
- **Storage:** dictionary is read-only data; progress (swipe log, settings) in its own SQLite DB,
  keyed by `lemma|pos` so regenerating the dictionary keeps progress.
- **Errors:** bad data → full-screen error; failed swipe save → non-blocking banner; every word
  known → empty state linking to Settings.
- **Credits screen** — attribution required by Doozan (Wiktionary CC-BY-SA, Tatoeba CC-BY).
  The CEFR dataset has no licence file ("free for personal and educational use") — check with the
  author before any Play Store release.
- No spaced repetition — refresh is the "include known words" toggle, or a review of a My words
  list (added 2026-12-06).
