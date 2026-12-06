const { releaseNotes, releasePreview } = require('./release-preview');

describe('releaseNotes', () => {
  test('groups feat under Features and fix under Bug Fixes, scope in bold', () => {
    expect(
      releaseNotes([
        'feat(review-word-list): review a My words list',
        'fix(start): open Expo Go from the QR code',
        'chore(deps): update expo',
      ]),
    ).toBe(
      [
        '## Features',
        '',
        '- **review-word-list:** review a My words list',
        '',
        '## Bug Fixes',
        '',
        '- **start:** open Expo Go from the QR code',
      ].join('\n'),
    );
  });

  test('lists a commit without a scope as its description alone', () => {
    expect(releaseNotes(['fix: crash on start'])).toBe('## Bug Fixes\n\n- crash on start');
  });

  test('lists ! breaking changes under Breaking Changes as well as their type', () => {
    expect(releaseNotes(['feat(storage)!: new progress format'])).toBe(
      [
        '## Breaking Changes',
        '',
        '- **storage:** new progress format',
        '',
        '## Features',
        '',
        '- **storage:** new progress format',
      ].join('\n'),
    );
  });

  test('says there are no user-facing changes when only housekeeping is left', () => {
    expect(
      releaseNotes(['chore(deps): update expo', 'test: more cases', 'docs: readme', 'Merge x']),
    ).toBe('No user-facing changes.');
    expect(releaseNotes([])).toBe('No user-facing changes.');
  });

  test('leaves out subjects that are not Conventional Commits', () => {
    expect(releaseNotes(['featured thing', 'Initial commit'])).toBe('No user-facing changes.');
  });
});

const SHA = 'abc1234def5678';
const BUILD = [
  {
    status: 'FINISHED',
    appVersion: '1.0.0',
    appBuildVersion: '12',
    gitCommitHash: SHA,
    artifacts: { buildUrl: 'https://expo.dev/artifacts/eas/build.apk' },
  },
];

// A fake shell: `overrides` maps a command line prefix to its result; everything else succeeds.
function fakeShell(overrides = {}) {
  const calls = [];
  const run = (cmd, args) => {
    const line = [cmd, ...args].join(' ');
    calls.push(line);
    const key = Object.keys(overrides).find((prefix) => line.startsWith(prefix));
    const result = key ? overrides[key] : {};
    return { status: 0, stdout: '', stderr: '', ...result };
  };
  return { run, calls };
}

const defaults = {
  'pnpm --silent eas build': { stdout: JSON.stringify(BUILD) },
  'git describe': { stdout: 'v1.0.0-build.11\n' },
  'git log': {
    stdout: 'feat(review-word-list): review a My words list\nchore(deps): update expo\n',
  },
  'gh release create': { stdout: 'https://github.com/me/app/releases/tag/v1.0.0-build.12\n' },
};

async function release(overrides = {}) {
  const shell = fakeShell({ ...defaults, ...overrides });
  const downloads = [];
  const download = async (url, file) => downloads.push([url, file]);
  const outcome = await releasePreview({ run: shell.run, download }).then(
    (url) => ({ url }),
    (error) => ({ error: error.message }),
  );
  const built = shell.calls.some((line) => line.startsWith('pnpm --silent eas build'));
  const released = shell.calls.find((line) => line.startsWith('gh release create'));
  return { ...outcome, calls: shell.calls, built, released, downloads };
}

describe('releasePreview checks', () => {
  test('stops before building on uncommitted changes', async () => {
    const result = await release({ 'git status': { stdout: ' M app.json\n' } });
    expect(result.error).toMatch('Commit your changes first');
    expect(result.built).toBe(false);
  });

  test('ignores untracked files', async () => {
    const result = await release();
    expect(result.calls).toContain('git status --porcelain --untracked-files=no');
  });

  test('stops before building when the commit is not on origin/main', async () => {
    const result = await release({
      'git merge-base --is-ancestor HEAD origin/main': { status: 1 },
    });
    expect(result.error).toMatch('Push to main first');
    expect(result.calls).toContain('git fetch origin main');
    expect(result.built).toBe(false);
  });

  test('stops before building when origin/main cannot be fetched', async () => {
    const result = await release({ 'git fetch origin main': { status: 1 } });
    expect(result.error).toMatch('git fetch origin main failed');
    expect(result.built).toBe(false);
  });

  test('stops before building when gh is logged out', async () => {
    const result = await release({ 'gh auth status': { status: 1 } });
    expect(result.error).toMatch('Log in with gh auth login first');
    expect(result.built).toBe(false);
  });
});

describe('releasePreview release', () => {
  test('builds the preview profile and waits for it', async () => {
    const { calls } = await release();
    expect(calls).toContain(
      'pnpm --silent eas build -p android --profile preview --wait --json --non-interactive',
    );
  });

  test('downloads the APK and releases it at the built commit', async () => {
    const result = await release();
    expect(result.error).toBeUndefined();
    expect(result.downloads).toEqual([
      [BUILD[0].artifacts.buildUrl, 'build/palabras-de-tina-1.0.0-build.12.apk'],
    ]);
    expect(result.released).toMatch(
      /^gh release create v1\.0\.0-build\.12 build\/palabras-de-tina-1\.0\.0-build\.12\.apk --target abc1234def5678 --title v1\.0\.0-build\.12 --notes /,
    );
    expect(result.url).toBe('https://github.com/me/app/releases/tag/v1.0.0-build.12');
  });

  test('notes cover the commits since the previous build tag', async () => {
    const result = await release();
    expect(result.calls).toContain('git fetch --tags');
    expect(result.calls).toContain(`git describe --tags --abbrev=0 --match v*-build.* ${SHA}^`);
    expect(result.calls).toContain(`git log --format=%s v1.0.0-build.11..${SHA}`);
    expect(result.released).toContain(
      '## Features\n\n- **review-word-list:** review a My words list',
    );
    expect(result.released).not.toContain('update expo');
  });

  test('notes cover all history when there is no previous build tag', async () => {
    const result = await release({ 'git describe': { status: 128 } });
    expect(result.calls).toContain(`git log --format=%s ${SHA}`);
    expect(result.released).toBeDefined();
  });

  test('reads the build JSON after any banner printed before it', async () => {
    const stdout = `Packages: +1\n${JSON.stringify(BUILD, null, 2)}\n`;
    const result = await release({ 'pnpm --silent eas build': { stdout } });
    expect(result.error).toBeUndefined();
  });

  test('unreadable build output stops with no release and shows the output', async () => {
    const result = await release({ 'pnpm --silent eas build': { stdout: 'oops' } });
    expect(result.error).toMatch('oops');
    expect(result.released).toBeUndefined();
  });

  test('stops with no release when the tags cannot be fetched', async () => {
    const result = await release({ 'git fetch --tags': { status: 1 } });
    expect(result.error).toMatch('git fetch --tags failed');
    expect(result.released).toBeUndefined();
  });

  test('a failed build stops with no release', async () => {
    const result = await release({ 'pnpm --silent eas build': { status: 1 } });
    expect(result.error).toMatch('EAS build failed');
    expect(result.downloads).toEqual([]);
    expect(result.released).toBeUndefined();
  });

  test('a build without an APK stops with no release, naming the missing field', async () => {
    const noApk = [{ ...BUILD[0], artifacts: {} }];
    const result = await release({ 'pnpm --silent eas build': { stdout: JSON.stringify(noApk) } });
    expect(result.error).toMatch('artifacts.buildUrl');
    expect(result.released).toBeUndefined();
  });

  test('a failed release prints the command to re-run', async () => {
    const result = await release({ 'gh release create': { status: 1, stderr: 'network down' } });
    expect(result.error).toMatch('network down');
    expect(result.error).toMatch('gh release create v1.0.0-build.12');
  });
});
