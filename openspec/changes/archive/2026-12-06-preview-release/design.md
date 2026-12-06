# Design

## Context

See proposal.md. `eas.json` sets `appVersionSource: remote`, so EAS keeps the Android version code;
it raises it only for profiles with `autoIncrement: true` (until now just `production`). The version
name comes from `app.json` `expo.version` (1.0.0). EAS cloud builds
upload the working tree and record the HEAD commit (`gitCommitHash`). The user pushes straight to
`main`, has `gh` logged in, and runs EAS through `pnpm eas` (eas-cli 24.7.0, pinned).

## Goals / Non-Goals

**Goals:** one command from build to release; releases tell builds and their changes apart.

**Non-Goals:** release-please, pull requests, `CHANGELOG.md`, GitHub Actions or EAS Workflows,
version bumps, local or Gradle builds (they can be attached by hand with `gh release upload`).

## Decisions

### One Node script, logic injected

`scripts/release-preview.js`, plain CommonJS like `doctor-android.js`. An exported
`releasePreview({ run, download })` holds the steps; `run(cmd, args)` returns
`{ status, stdout, stderr }` (a third `{ showProgress }` argument shows stderr live, for the build)
and `download(url, path)` saves a file. The `require.main` block wires `spawnSync` and `fetch`. Tests drive
every path with fakes — no network, `gh`, or EAS. A pure `releaseNotes(subjects)` builds the notes.

### Steps

1. Checks: `git status --porcelain --untracked-files=no` empty; `git fetch origin main` then
   `git merge-base --is-ancestor HEAD origin/main`; `gh auth status`. Untracked files are allowed
   (EAS's `.easignore` decides what is uploaded; a stray scratch file shouldn't block a build).
2. Build: `pnpm --silent eas build -p android --profile preview --wait --json --non-interactive`.
   Read the first build's `appVersion`, `appBuildVersion`, `gitCommitHash`, and
   `artifacts.buildUrl`; stop if any is missing. Progress goes to stderr, JSON to stdout, so stdout
   is captured while stderr is inherited.
3. Download the APK to `build/palabras-de-tina-<v>-build.<n>.apk` (`build/` is git-ignored).
4. Notes: previous tag = newest `v*-build.*` tag reachable from the built commit
   (`git describe --tags --abbrev=0 --match 'v*-build.*' <sha>^`, so a rebuild of a released commit still lists its changes, after `git fetch --tags`); none
   means all history. Subjects from `git log --format=%s <prev>..<sha>`.
5. `gh release create <tag> <apk> --target <sha> --title <tag> --notes <notes>` (no shell, so no
   temp file or quoting) and print the URL `gh` returns.

### Preview builds raise the version code

`autoIncrement: true` on the `preview` profile. The remote version code is shared by every profile,
so preview and production codes interleave but only ever go up, which is all Android and Play need.

### Tag `v<version>-build.<code>`

Semver pre-release form, so tools sort it, and `1.0.0` stays the real version. The version code
comes from EAS, not from a counter of our own, so tags match what Android shows in app info.
*Alternative:* bump the version per build — rejected by the user (a commit and push per build).

### Notes from Conventional Commits, not `--generate-notes`

GitHub's generated notes list merged pull requests; with direct pushes they would be empty. The
commits are already Conventional (commitlint), so the script parses `type(scope)!: description`.

## Risks / Trade-offs

- [eas-cli's `--json` output changes] → eas-cli is pinned; missing fields stop the script by name.
- [The build succeeds but the release step fails (network, `gh`)] → the APK is already in `build/`
  and the error prints the `gh release create` command to re-run by hand.
- [A rebuilt commit gets a second release] → intended: each build is its own APK with its own
  version code.
- [The EAS free-plan queue makes the command run long] → the checks run first, so it only waits
  once it will succeed.
