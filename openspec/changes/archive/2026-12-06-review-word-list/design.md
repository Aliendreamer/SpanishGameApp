# Design

## Context

See proposal.md for the why; requirements are in `specs/word-review/spec.md`.

- The Swipe tab plays a saved batch: `main.batches` keeps one row per deck key
  (`deckKey(settings)` in `src/storage/batches.ts`) holding the batch's word keys and two swipe ids.
  `readBatch` derives learned words, the round, and what is left to answer from the swipe log, so
  rounds ("Continue with the {y} left"), resume, and the summary numbers all come from that.
- `src/vocabulary/batch.ts` (`openBatch`, `nextRound`, `dealNextBatch`) wraps it, dealing through
  `dealBatch(db, settings, number)` in `deck.ts`.
- `Swipe` (`src/screens/swipe/index.tsx`) is the game screen; the Swipe route feeds it a round and
  callbacks. Its summary and empty state are wired to "Change settings" / "Open settings".
- Known / still learning is each word's latest swipe (`LATEST_SWIPES`); `getWordList` reads a list.
- `DeckRefreshContext` is provided by `src/app/(tabs)/_layout.tsx`; Settings bumps it to make the
  Swipe route reload.

## Goals / Non-Goals

**Goals:** reuse the batch machinery unchanged in behaviour for the Swipe tab; one game screen.

**Non-Goals:** resuming a review across app launches (launch routing always opens the tabs, and a
review press always deals fresh); spaced repetition or picking words by age; reviewing a search
result.

## Decisions

### A deck is a key plus a dealer

`batches.ts` functions take a deck key string instead of `DeckSettings`; callers pass
`deckKey(settings)` or `reviewKey(list)` (`review|known`, `review|learning` — they can't collide
with settings keys, which start with a level). `batch.ts` takes a `Deck = { key; deal(db, number) }`:
the Swipe route builds one from the settings (`deal` = today's `dealBatch`), the review route from
the list. *Alternative:* a parallel set of review functions — duplicates the round/resume logic the
log-derived batch already gets right.

### Random dealer from the latest swipes

`getReviewDeck(db, list, limit = BATCH_SIZE)` in `deck.ts`: keys from `LATEST_SWIPES` with the
list's direction, joined to `vocab.vocabulary` (words a dictionary update removed drop out, as in
the lists), `ORDER BY random() LIMIT ?`, then the existing `addDetails`. Every review deal is
batch number 0; "Next batch" just deals again, so the number is unused. SQLite's `random()` is good
enough; tests assert membership and size, not order, plus one test that over 30 words a few
deals do not all come out in the same order.

### Review route at the root stack

`src/app/review.tsx` (`/review?list=known|learning`) sits beside `(tabs)` in the root Stack, so it
is full-screen without the tab bar and Android back pops it. On mount it calls `dealNextBatch`
(fresh deal, replacing any old review batch of that list) rather than `openBatch`. The Words
screen pushes it; "Done" calls `router.back()`. A bad `list` param falls back to `known`.

### Swipe screen props for review

`Swipe` gets the header line as today (`levelLine` → "Review · Known"), plus an `onDone`-style
pair for the end screens: the summary's third button label and action, and the empty state. Chosen
shape: `exit: { label: string; onPress: () => void }` used by the summary's last button, and an
`empty` node (or `EmptyDeck` taking title/body/button) so review passes "Nothing to review". The
Swipe route passes today's settings strings, so its behaviour is unchanged.

### Refreshing the Swipe tab after a review

Move the `DeckRefreshContext` provider from the tabs layout to the root layout (it holds only a
counter). The review route calls `invalidate()` when it closes if at least one answer was saved, so
the Swipe tab re-opens its saved batch and drops cards the review answered "I know it". Words
already re-reads its lists on focus.

## Risks / Trade-offs

- [A word in the current Swipe batch answered "I know it" in a review counts as learned there] →
  intended: one swipe log, one truth; the spec scenario "Normal batch untouched" states it.
- [Moving the context provider could re-render the tabs on every bump] → it already re-renders the
  tabs layout today; the value moves up one level only.
- [`random()` makes tests nondeterministic] → assert sets and sizes; never snapshot order.
- [A stale `review|…` row stays in `main.batches`] → one row per list, overwritten on the next
  review; cleared by "Reset progress" like the others.
