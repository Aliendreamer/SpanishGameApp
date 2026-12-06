import {
  type DeckSettings,
  deckKey,
  readBatch,
  reviewKey,
  saveBatch,
  startRound,
} from '@/storage/batches';
import type { ProgressDb } from '@/storage/progress-db';
import { dealBatch, type DeckWord, getReviewDeck, getWords } from '@/vocabulary/deck';
import type { Round } from '@/vocabulary/queue';
import type { WordState } from '@/vocabulary/word-lists';

// A round to play, and when its batch was dealt: misses before that can make a match.
export type OpenBatch = { round: Round; dealtAt: number };

// No words to swipe: the Swipe tab's empty state.
export const EMPTY_ROUND: Round = { queue: [], size: 0, batchSize: 0, learned: 0 };

// Where a batch is saved, and how batch number `number` (0-based) is dealt: from the settings on the
// Swipe tab, from a My words list in a review.
export type Deck = {
  key: string;
  deal: (db: ProgressDb, number: number) => Promise<{ batch: number; words: DeckWord[] }>;
};

export function settingsDeck(settings: DeckSettings): Deck {
  return { key: deckKey(settings), deal: (db, number) => dealBatch(db, settings, number) };
}

// A review of a My words list: every batch is a fresh random pick from the list as it is then.
export function reviewDeck(list: WordState): Deck {
  return {
    key: reviewKey(list),
    deal: async (db) => ({ batch: 0, words: await getReviewDeck(db, list) }),
  };
}

// The saved batch for this deck, where the user left it; deals one if there is none.
export async function openBatch(db: ProgressDb, deck: Deck): Promise<OpenBatch> {
  return (await resume(db, deck)) ?? deal(db, deck, 0);
}

// Starts and opens a round of the batch's words not learned yet.
export async function nextRound(db: ProgressDb, deck: Deck): Promise<OpenBatch> {
  await startRound(db, deck.key);
  return openBatch(db, deck);
}

// Deals the batch after the saved one, leaving behind any words not learned.
export async function dealNextBatch(db: ProgressDb, deck: Deck): Promise<OpenBatch> {
  const saved = await readBatch(db, deck.key);
  return deal(db, deck, saved ? saved.number + 1 : 0);
}

// Deals a first batch, replacing any saved one: a review starts afresh each time.
export function dealAfresh(db: ProgressDb, deck: Deck): Promise<OpenBatch> {
  return deal(db, deck, 0);
}

async function resume(db: ProgressDb, deck: Deck): Promise<OpenBatch | null> {
  const saved = await readBatch(db, deck.key);
  if (!saved) return null;
  const { size, learned, roundSize, queue, dealtAt } = saved;
  return {
    round: { queue: await getWords(db, queue), size: roundSize, batchSize: size, learned },
    dealtAt,
  };
}

// With nothing to deal (every word is known), the saved batch stays as it was.
async function deal(db: ProgressDb, deck: Deck, number: number): Promise<OpenBatch> {
  const { batch, words } = await deck.deal(db, number);
  const dealtAt = Date.now();
  if (words.length === 0) return { round: EMPTY_ROUND, dealtAt };

  const keys = words.map((word) => word.key);
  await saveBatch(db, deck.key, { keys, number: batch }, dealtAt);
  return {
    round: { queue: words, size: words.length, batchSize: words.length, learned: 0 },
    dealtAt,
  };
}
