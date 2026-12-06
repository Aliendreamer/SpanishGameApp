# Proposal

## Why

Words answered "I know it" leave the deck for good unless "include known words" is on, and even then
they come back only in level order. There is no way to re-test a chosen group on demand — "do I
still know the words I marked known?" — or to drill only the words still being learned.

## What Changes

- The Words tab gets a "Review" button under the list pills. It follows the active pill ("Review
  known words" / "Review words still learning") and is hidden when that list is empty.
- It opens a full-screen review: up to 100 words picked at random from that list, played with the
  same card, swipes, buttons, rounds, summary, and "It's a match!" as the Swipe tab.
- Review answers are ordinary swipes: they count for the streak and stats and move words between
  the lists. The words are picked when the review is dealt; a word that changes list stays in it.
- The summary's "Next batch" deals a fresh random 100 from the list as it is then; "Done" replaces
  "Change settings" and goes back to the Words tab. A list with nothing left shows its own empty
  state with "Done".
- Pressing Review always starts a fresh review. The Swipe tab's own batch is never touched; it
  reloads after a review so it sees the new answers.

## Capabilities

### New Capabilities

- `word-review`: reviewing a My words list — the Review button, dealing a random batch from the
  list, the review screen, its summary and empty state.

### Modified Capabilities

None. The Words tab lists, search, and freshness (`word-lists`) and the Swipe tab's deck and batch
(`swipe-deck`) behave as before.

## Impact

- New route `src/app/review.tsx` (route test in `src/__tests__/app/`), Words screen and route.
- `src/vocabulary/batch.ts`, `deck.ts`, `src/storage/batches.ts`: batches saved under a deck key
  that is either the settings' or a review list's; a random dealer for a list.
- `src/screens/swipe`: header line, summary, and empty state configurable for review.
- `DeckRefreshContext` provided by the root layout instead of the tabs layout, so the review can
  tell the Swipe tab to reload.
- New strings in `en.ts` and `bg.ts`. No new dependencies, no data migration.
