# Tasks

## 1. Decks by key

- [x] 1.1 Test first (`storage/batches.test.ts`): saving, reading, and starting a round under a review key (`review|known`) leaves the settings deck's batch untouched; then make `saveBatch`/`readBatch`/`startRound` take a deck key, add `reviewKey`, and update callers, with existing tests green
- [x] 1.2 Test first (`vocabulary/batch.test.ts` or `deck.test.ts`): `openBatch`/`nextRound`/`dealNextBatch` work on a `Deck { key, deal }`; then refactor `batch.ts` and the Swipe route to build a settings deck, with the Swipe tab tests unchanged and green

## 2. Random review dealer

- [x] 2.1 Test first (`deck.test.ts`): `getReviewDeck` returns only words whose latest swipe matches the list, each once, at most 100 of 250, none removed from the dictionary, and not always in the same order; then implement it

## 3. Swipe screen for review

- [x] 3.1 Test first (`strings.test.ts`): "Review known words", "Review words still learning", "Review · Known", "Review · Still learning", "Done", "Nothing to review" and its body, in `en.ts` and `bg.ts`; then add them
- [x] 3.2 Test first (`screens/swipe/summary.test.tsx`, `index.test.tsx`): the summary's last button and the empty state take their label/text and action from props; the Swipe tab still shows "Change settings" / the current empty state; then implement

## 4. Review route and button

- [x] 4.1 Test first (`screens/words/index.test.tsx`): the button reads per active list, hides on an empty list, ignores the search, and calls back with the list; then implement it in the Words screen
- [x] 4.2 Move the `DeckRefreshContext` provider to the root layout; verify `src/__tests__/app/_layout.test.tsx` and the Settings → Swipe refresh tests still pass
- [x] 4.3 Test first (`src/__tests__/app/index.test.tsx`, "review" block, reusing its app setup): from My words, Review opens a full-screen review of the list's words with the "Review · Known" header; answers are saved and move words between lists; "Continue with the {y} left", "Next batch" (new random deal), "Done" and back return to My words with fresh counts; "Nothing to review" when the list empties; the Swipe tab's batch survives and reloads after a review; then add `src/app/review.tsx` and wire the Words route
- [x] 4.4 Verify the bundle: `EXPO_NO_TELEMETRY=1 CI=1 pnpm exec expo export --platform android --output-dir <tmp dir>` succeeds
- [x] 4.5 Update `openspec/ROADMAP.md` with the review feature; verify it matches the spec

## 5. Verify

- [x] 5.1 Run `NODE_USE_ENV_PROXY=1 EXPO_NO_TELEMETRY=1 pnpm check`; verify every gate is green

## Workflow follow-up

- The user checks on a phone: Review from Known and Still learning, a forgotten word moves lists, "Done" and back return to My words, and the Swipe tab's batch is where it was.
