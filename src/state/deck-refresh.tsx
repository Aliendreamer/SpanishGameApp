import { createContext, type ReactNode, useCallback, useMemo, useState } from 'react';

// Tells the Swipe tab to open its batch again: Settings bumps `version` after a change to the level,
// the batch options, or the progress, a review after answers, and the Swipe route reloads when it
// changes. Provided by the root layout, above the tabs and the review.
export type DeckRefresh = { version: number; invalidate: () => void };

export const DeckRefreshContext = createContext<DeckRefresh>({ version: 0, invalidate: () => {} });

export function DeckRefreshProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  // One invalidate for good: the review calls it from an effect's cleanup that depends on it, which
  // would otherwise run (and bump again) on every render here.
  const invalidate = useCallback(() => setVersion((current) => current + 1), []);
  const value = useMemo(() => ({ version, invalidate }), [version, invalidate]);
  return <DeckRefreshContext value={value}>{children}</DeckRefreshContext>;
}
