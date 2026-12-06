import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/primary-button';
import { colors, fonts } from '@/theme';

export type EmptyText = { title: string; body: string; button: string };

// Nothing left to deal (docs/design/swipe-game-ui/README.md, "Empty state"): the texts and where the
// button leads are the caller's — Settings on the Swipe tab, out of a review.
export function EmptyDeck({ text, onPress }: { text: EmptyText; onPress: () => void }) {
  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        {text.title}
      </Text>
      <Text style={styles.body}>{text.body}</Text>
      <PrimaryButton label={text.button} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    gap: 18,
    paddingHorizontal: 28,
    paddingBottom: 24,
  },
  title: {
    fontFamily: fonts.extraBold,
    fontSize: 30,
    lineHeight: 33,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 23,
    color: colors.bodyMuted,
  },
});
