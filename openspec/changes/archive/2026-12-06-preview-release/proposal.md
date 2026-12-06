# Proposal

## Why

Preview APKs are built on EAS and then live only in the Expo dashboard. Installing one means
finding it there, and nothing records which commits went into which build. Every build should land
on GitHub as a release with its APK and notes, without bumping versions by hand or opening pull
requests (work is pushed straight to `main`).

## What Changes

- New `pnpm build:preview:release`: runs the EAS preview build, waits for it, then creates a GitHub
  release for that build with the APK attached.
- Each build gets its own release, tagged `v<version>-build.<n>` — the app version from `app.json`
  and the Android version code, which EAS now raises on every preview build — at the commit that
  was built.
  No files change and nothing is committed; `1.0.0` changes only when the user bumps it.
- Release notes list the `feat` and `fix` commits (and breaking changes) since the previous
  release, grouped under "Features" and "Bug Fixes"; the first release covers the whole history.
- Before building, the command stops if the working tree has uncommitted changes, the commit is
  not on `origin/main`, or `gh` is not logged in — so a 15-minute build never ends without a
  release.
- The `preview` profile gets `autoIncrement: true` (only `production` had it), so every preview
  build has its own version code. `build:preview` and every other build script stay as they are.
- The unbuilt `release-tooling` change (release-please with a release pull request) is dropped.

## Capabilities

### New Capabilities

- `preview-release`: publishing an EAS preview build as a GitHub release — the checks before the
  build, the tag, the notes, and the attached APK.

### Modified Capabilities

- `android-build`: the `preview` profile is auto-incremented too.

## Impact

- New `scripts/release-preview.js` and `scripts/release-preview.test.js`; a script entry in
  `package.json` and `autoIncrement` on the preview profile in `eas.json` (both checked in
  `scripts/build-config.test.js`).
- `CLAUDE.md`: the Android builds section names the command; the changelog note says releases
  carry their notes and there is no `CHANGELOG.md`.
- Uses `gh` and `pnpm eas` as already set up on the user's machine; no new dependencies, no GitHub
  Actions, no tokens stored anywhere new.
- `openspec/changes/release-tooling/` (never committed) is deleted.
