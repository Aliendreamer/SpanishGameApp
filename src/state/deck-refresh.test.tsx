import { act, render } from '@testing-library/react-native';
import { use } from 'react';

import { type DeckRefresh, DeckRefreshContext, DeckRefreshProvider } from '@/state/deck-refresh';

describe('<DeckRefreshProvider />', () => {
  test('bumps the version, keeping one invalidate for good', async () => {
    const seen: DeckRefresh[] = [];
    function Probe() {
      seen.push(use(DeckRefreshContext));
      return null;
    }
    await render(
      <DeckRefreshProvider>
        <Probe />
      </DeckRefreshProvider>,
    );

    await act(() => seen[0].invalidate());

    expect(seen.map(({ version }) => version)).toEqual([0, 1]);
    expect(seen[1].invalidate).toBe(seen[0].invalidate);
  });
});
