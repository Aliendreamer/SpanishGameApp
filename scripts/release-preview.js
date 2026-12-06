// Builds a preview APK on EAS and publishes it as a GitHub release: `pnpm build:preview:release`.
// See openspec/specs/preview-release/spec.md.

const CONVENTIONAL = /^(\w+)(?:\(([^)]+)\))?(!)?: (.+)$/;

const SECTIONS = [
  { title: 'Breaking Changes', includes: (c) => c.breaking },
  { title: 'Features', includes: (c) => c.type === 'feat' },
  { title: 'Bug Fixes', includes: (c) => c.type === 'fix' },
];

// Markdown release notes from commit subjects (Conventional Commits).
function releaseNotes(subjects) {
  const commits = subjects.flatMap((subject) => {
    const match = CONVENTIONAL.exec(subject);
    if (!match) return [];
    const [, type, scope, bang, description] = match;
    return [
      { type, breaking: Boolean(bang), line: `- ${scope ? `**${scope}:** ` : ''}${description}` },
    ];
  });
  const sections = SECTIONS.map(({ title, includes }) => ({
    title,
    lines: commits.filter(includes).map((c) => c.line),
  }))
    .filter((section) => section.lines.length > 0)
    .map(({ title, lines }) => [`## ${title}`, '', ...lines].join('\n'));
  return sections.length > 0 ? sections.join('\n\n') : 'No user-facing changes.';
}

const ok = (result) => result.status === 0;

function gitFetch(run, args) {
  if (!ok(run('git', ['fetch', ...args]))) {
    throw new Error(`git fetch ${args.join(' ')} failed: check the network and try again.`);
  }
}

// `pnpm eas` runs eas-cli through `pnpm dlx`, which may print before the JSON array.
function parseBuilds(stdout) {
  try {
    return JSON.parse(stdout.slice(Math.max(0, stdout.search(/^\[/m))));
  } catch {
    throw new Error(`Could not read the EAS build result: no release was created.\n${stdout}`);
  }
}

function check({ run }) {
  if (run('git', ['status', '--porcelain', '--untracked-files=no']).stdout.trim()) {
    throw new Error('Commit your changes first: the build would not match any commit.');
  }
  gitFetch(run, ['origin', 'main']);
  if (!ok(run('git', ['merge-base', '--is-ancestor', 'HEAD', 'origin/main']))) {
    throw new Error('Push to main first: the release must point at a commit on GitHub.');
  }
  if (!ok(run('gh', ['auth', 'status']))) {
    throw new Error('Log in with gh auth login first.');
  }
}

const BUILD_FIELDS = ['appVersion', 'appBuildVersion', 'gitCommitHash', 'artifacts.buildUrl'];

function build({ run }) {
  const args = ['--silent', 'eas', 'build', '-p', 'android', '--profile', 'preview'];
  const result = run('pnpm', [...args, '--wait', '--json', '--non-interactive'], {
    showProgress: true,
  });
  if (!ok(result)) throw new Error('EAS build failed: no release was created.');
  const [first = {}] = parseBuilds(result.stdout);
  const field = (name) => name.split('.').reduce((value, key) => value?.[key], first);
  const missing = BUILD_FIELDS.filter((name) => !field(name));
  if (missing.length > 0) {
    throw new Error(`The EAS build returned no ${missing.join(', ')}: no release was created.`);
  }
  return {
    version: first.appVersion,
    code: first.appBuildVersion,
    sha: first.gitCommitHash,
    url: first.artifacts.buildUrl,
  };
}

// Commits since the newest build tag before `sha` (a rebuild of a released commit still lists
// its changes); all history when there is none.
function notesFor({ run }, sha) {
  gitFetch(run, ['--tags']);
  const previous = run('git', [
    'describe',
    '--tags',
    '--abbrev=0',
    '--match',
    'v*-build.*',
    `${sha}^`,
  ]);
  const range = ok(previous) ? `${previous.stdout.trim()}..${sha}` : sha;
  const subjects = run('git', ['log', '--format=%s', range]).stdout.split('\n').filter(Boolean);
  return releaseNotes(subjects);
}

async function releasePreview(io) {
  check(io);
  const { version, code, sha, url } = build(io);
  const tag = `v${version}-build.${code}`;
  const apk = `build/palabras-de-tina-${version}-build.${code}.apk`;
  await io.download(url, apk);
  const notes = notesFor(io, sha);
  const command = ['release', 'create', tag, apk, '--target', sha, '--title', tag];
  const result = io.run('gh', [...command, '--notes', notes]);
  if (!ok(result)) {
    throw new Error(
      `gh release create failed: ${result.stderr.trim()}\n` +
        `The APK is in ${apk}. Re-run:\n  gh ${command.join(' ')} --notes-file <notes>\n` +
        `with these notes:\n\n${notes}`,
    );
  }
  return result.stdout.trim();
}

if (require.main === module) {
  const { spawnSync } = require('child_process');
  const fs = require('fs');
  const path = require('path');

  // The build's progress goes to stderr, so show it; its JSON result comes on stdout.
  const run = (cmd, args, { showProgress = false } = {}) =>
    spawnSync(cmd, args, {
      encoding: 'utf8',
      stdio: ['inherit', 'pipe', showProgress ? 'inherit' : 'pipe'],
    });
  const download = async (url, file) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Downloading ${url} failed: HTTP ${response.status}`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  };

  releasePreview({ run, download }).then(
    (url) => console.log(`Released: ${url}`),
    (error) => {
      console.error(error.message);
      process.exit(1);
    },
  );
}

module.exports = { releaseNotes, releasePreview };
