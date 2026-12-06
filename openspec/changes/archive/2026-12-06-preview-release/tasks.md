# Tasks

## 1. Release notes

- [x] 1.1 Test first (`scripts/release-preview.test.js`): `releaseNotes` groups `feat` under "Features" and `fix` under "Bug Fixes" with the scope in bold, lists `!` breaking changes under "Breaking Changes", leaves out other types and non-conventional subjects, and returns "No user-facing changes." when nothing is left; then implement it in `scripts/release-preview.js`

## 2. Release flow

- [x] 2.1 Test first: `releasePreview` with fake `run`/`download` stops before building on uncommitted changes, a commit not on `origin/main`, or `gh` logged out, with the spec's messages; then implement the checks
- [x] 2.2 Test first: after a build JSON with version 1.0.0, code 12, a commit and a URL, it downloads to `build/palabras-de-tina-1.0.0-build.12.apk` and runs `gh release create v1.0.0-build.12 … --target <sha> --title v1.0.0-build.12` with notes from the commits since the previous `v*-build.*` tag (all history when there is none); a failed build or missing field stops with no release; then implement it and the CLI entry
- [x] 2.3 Test first (`scripts/build-config.test.js`): `build:preview:release` is `node scripts/release-preview.js`, and the `preview` profile has `autoIncrement: true`; then add both

## 3. Docs and cleanup

- [x] 3.1 Update `CLAUDE.md` (Android builds: the command and what it checks; changelog: release notes come from the commits, no `CHANGELOG.md`, tool chosen) and `openspec/ROADMAP.md`; delete the uncommitted `openspec/changes/release-tooling/`; verify by reading back and `openspec validate preview-release`

## 4. Verify

- [x] 4.1 Run `NODE_USE_ENV_PROXY=1 EXPO_NO_TELEMETRY=1 pnpm check`; verify every gate is green

## Workflow follow-up

- The user runs `pnpm build:preview:release` once (the agent can't: network and a 15-minute EAS build) and checks the release on GitHub: tag, notes, and the APK installs.
