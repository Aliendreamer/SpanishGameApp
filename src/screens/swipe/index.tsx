import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useT } from '@/i18n';
import { PrimaryButton } from '@/components/primary-button';
import { ProgressRing } from '@/components/progress-ring';
import { SecondaryButton } from '@/components/secondary-button';
import { EmptyDeck, type EmptyText } from '@/screens/swipe/empty';
import { MatchOverlay } from '@/screens/swipe/match';
import { BatchSummary } from '@/screens/swipe/summary';
import { SwipeCard, type SwipeCardHandle } from '@/screens/swipe/swipe-card';
import { colors, fonts, radii, spacing } from '@/theme';
import type { DeckWord } from '@/vocabulary/deck';
import { answerCard, answeredCount, batchSummary, type Round } from '@/vocabulary/queue';

type Props = {
  levelLine: string;
  username: string | null;
  initialRound: Round;
  // Saves an answer and resolves true for a match (a "Still learning" word now known); a
  // rejection shows the save-failure banner, and the game carries on.
  onAnswer: (word: DeckWord, knowIt: boolean) => Promise<boolean>;
  // A round of the batch's words not learned yet, and a new batch's first round.
  onNextRound: () => Promise<Round>;
  onNextBatch: () => Promise<Round>;
  // The way out: the summary's last button and the empty state's, with the empty state's texts.
  exitLabel: string;
  empty: EmptyText;
  onExit: () => void;
};

// The Swipe tab (docs/design/swipe-game-ui/README.md, "Swipe tab"): one card at a time — tap it
// or ↻ to flip, swipe or use the buttons to answer — one pass per round, then a choice.
export function Swipe({
  levelLine,
  username,
  initialRound,
  onAnswer,
  onNextRound,
  onNextBatch,
  exitLabel,
  empty,
  onExit,
}: Props) {
  const t = useT();
  const [round, setRound] = useState(initialRound);
  // Counts answers, so each card mounts fresh even when the same word comes straight back.
  const [turn, setTurn] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  // The word being celebrated with "It's a match!", if any.
  const [match, setMatch] = useState<DeckWord | null>(null);
  // The turn whose card shows its back, if any: tied to the turn, so a new card starts front-up.
  const [flippedTurn, setFlippedTurn] = useState<number | null>(null);
  const flipped = flippedTurn === turn;
  const card = useRef<SwipeCardHandle>(null);
  // The latest answer's save: the next round or batch waits for it, so a word just answered is never
  // dealt again because its swipe wasn't stored yet.
  const lastSave = useRef<Promise<void>>(Promise.resolve());

  const word = round.queue[0];
  // Progress through the round: every answer counts, so it ends at size / size.
  const answered = answeredCount(round);

  // Called once the card has flown out.
  const answer = (knowIt: boolean) => {
    setRound(answerCard(round, knowIt));
    setTurn(turn + 1);
    lastSave.current = onAnswer(word, knowIt).then(
      (isMatch) => {
        setSaveFailed(false);
        if (isMatch) setMatch(word);
      },
      () => setSaveFailed(true),
    );
  };

  const open = async (load: () => Promise<Round>) => {
    await lastSave.current;
    setRound(await load());
    setTurn(turn + 1);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text numberOfLines={1} style={styles.levelLine}>
            {levelLine}
          </Text>
          <Text numberOfLines={1} style={styles.hello}>
            {username ? `Hola, ${username}` : 'Hola'}
          </Text>
        </View>
        <View style={styles.progress}>
          <Text style={styles.progressText}>{`${answered} / ${round.size}`}</Text>
          <ProgressRing value={answered} max={round.size} />
        </View>
      </View>
      {saveFailed && (
        <View accessibilityRole="alert" style={styles.banner}>
          <Text style={styles.bannerText}>{t.swipe.saveFailed}</Text>
        </View>
      )}

      {round.batchSize === 0 ? (
        <EmptyDeck text={empty} onPress={onExit} />
      ) : !word ? (
        <BatchSummary
          summary={batchSummary(round)}
          onNext={() => open(onNextBatch)}
          onContinue={() => open(onNextRound)}
          exitLabel={exitLabel}
          onExit={onExit}
        />
      ) : (
        <>
          <View style={styles.cardArea}>
            {round.queue.length > 1 && <View testID="next-card" style={styles.nextCard} />}
            <SwipeCard
              ref={card}
              key={turn}
              word={word}
              onAnswer={answer}
              onFlip={(isFlipped) => setFlippedTurn(isFlipped ? turn : null)}
            />
          </View>
          <View style={styles.buttons}>
            <View style={styles.button}>
              <SecondaryButton label={t.swipe.learn} onPress={() => card.current?.answer(false)} />
            </View>
            <SecondaryButton
              icon="↻"
              label={flipped ? t.swipe.flipToWord : t.swipe.flipToMeaning}
              onPress={() => card.current?.flip()}
            />
            <View style={styles.button}>
              <PrimaryButton label={t.swipe.know} onPress={() => card.current?.answer(true)} />
            </View>
          </View>
        </>
      )}
      {match && <MatchOverlay word={match} onClose={() => setMatch(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 14,
    paddingHorizontal: spacing.screen,
    paddingBottom: 4,
    gap: 12,
  },
  greeting: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  levelLine: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.label,
  },
  hello: {
    fontFamily: fonts.extraBold,
    fontSize: 24,
    color: colors.ink,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressText: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.ink,
  },
  cardArea: {
    flex: 1,
    marginTop: 16,
    marginHorizontal: 14,
  },
  nextCard: {
    ...StyleSheet.absoluteFill,
    borderRadius: radii.card,
    backgroundColor: colors.roseLight,
    transform: [{ rotate: '-3deg' }, { scale: 0.96 }],
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 20,
    paddingHorizontal: spacing.screen,
    paddingBottom: 14,
  },
  button: {
    flex: 1,
  },
  banner: {
    marginTop: 10,
    marginHorizontal: spacing.screen,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: radii.row,
    backgroundColor: colors.ink,
  },
  bannerText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.surface,
  },
});
