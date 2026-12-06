import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { use, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { StartupError } from '@/screens/startup-error';
import { Swipe } from '@/screens/swipe';
import { DeckRefreshContext } from '@/state/deck-refresh';
import { getUsername } from '@/storage/prefs';
import { logSwipe } from '@/storage/swipes';
import { dealAfresh, EMPTY_ROUND, nextRound, type OpenBatch, reviewDeck } from '@/vocabulary/batch';
import { isMatch } from '@/vocabulary/queue';
import type { WordState } from '@/vocabulary/word-lists';

type Loaded = { username: string | null } & OpenBatch;

const DECKS = { known: reviewDeck('known'), learning: reviewDeck('learning') };

// A review of a My words list (`/review?list=known|learning`): up to 100 of its words at random,
// played like the Swipe tab, over the tabs. Each visit deals afresh.
export default function ReviewRoute() {
  const db = useSQLiteContext();
  const t = useT();
  const { list: param } = useLocalSearchParams<{ list?: string }>();
  const list: WordState = param === 'learning' ? 'learning' : 'known';
  const deck = DECKS[list];
  const { invalidate } = use(DeckRefreshContext);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  // Whether an answer was saved here, so the Swipe tab opens its batch again once the review closes.
  const answered = useRef(false);

  // Syncs with progress.db and AsyncStorage: deals a new review of the list, and reads the username.
  useEffect(() => {
    let active = true;
    (async () => {
      const [batch, username] = await Promise.all([dealAfresh(db, deck), getUsername()]);
      if (active) setLoaded({ username, ...batch });
    })().catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [db, deck]);

  // Tells the Swipe tab about the answers given here when the review closes, however it closes.
  useEffect(
    () => () => {
      if (answered.current) invalidate();
    },
    [invalidate],
  );

  if (failed) return <StartupError />;
  if (!loaded) return <SafeAreaView style={styles.screen} />;

  const open = async (load: typeof dealAfresh) => {
    try {
      const batch = await load(db, deck);
      setLoaded((now) => now && { ...now, ...batch });
      return batch.round;
    } catch {
      setFailed(true);
      return EMPTY_ROUND;
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <Swipe
        levelLine={t.review.line(t.words.lists[list].label)}
        username={loaded.username}
        initialRound={loaded.round}
        onAnswer={async (word, knowIt) => {
          const previous = await logSwipe(db, word.key, knowIt);
          answered.current = true;
          return isMatch(knowIt, previous, loaded.dealtAt);
        }}
        onNextRound={() => open(nextRound)}
        onNextBatch={() => open(dealAfresh)}
        exitLabel={t.review.done}
        empty={{ title: t.review.emptyTitle, body: t.review.emptyBody, button: t.review.done }}
        onExit={() => router.back()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
