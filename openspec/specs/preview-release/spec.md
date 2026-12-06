# preview-release Specification

## Purpose

Publishes each EAS preview build as a GitHub release, with its APK and notes from the commits since
the previous release, so every installable build is easy to find and to tell apart.

## Requirements

### Requirement: Checks before building

`pnpm build:preview:release` SHALL stop with a message, before starting a build, when the working
tree has uncommitted changes, when the current commit is not on `origin/main`, or when `gh` is not
logged in.

#### Scenario: Uncommitted changes

- **WHEN** a tracked file is modified and the user runs `pnpm build:preview:release`
- **THEN** it stops with "Commit your changes first", and no build is started

#### Scenario: Not pushed

- **WHEN** the current commit is not on `origin/main`
- **THEN** it stops with "Push to main first", and no build is started

#### Scenario: gh logged out

- **WHEN** `gh auth status` fails
- **THEN** it stops with "Log in with gh auth login first", and no build is started

### Requirement: One release per build

After the EAS preview build finishes, the command SHALL create a GitHub release tagged and titled
`v<app version>-build.<version code>` at the commit that was built, with the APK attached as
`palabras-de-tina-<app version>-build.<version code>.apk`, and print the release's URL. No file in
the repo SHALL change.

#### Scenario: Build 12 of 1.0.0

- **WHEN** EAS finishes a preview build with app version 1.0.0 and version code 12
- **THEN** release `v1.0.0-build.12` exists at that build's commit, with
  `palabras-de-tina-1.0.0-build.12.apk` attached

#### Scenario: Build fails

- **WHEN** the EAS build fails or returns no APK
- **THEN** the command stops with the error, and no release is created

### Requirement: Release notes

The release notes SHALL list the commits since the previous release's tag, up to the built commit:
`feat` commits under "Features", `fix` commits under "Bug Fixes", each as its description with the
scope in bold, and any breaking change under "Breaking Changes". Other commit types SHALL be left
out. With no previous release the notes SHALL cover every commit. With nothing to list they SHALL
read "No user-facing changes."

#### Scenario: Features and fixes

- **WHEN** the commits since `v1.0.0-build.11` are `feat(review-word-list): review a My words list`,
  `fix(start): open Expo Go from the QR code`, and `chore(deps): update expo`
- **THEN** the notes show "Features" with "**review-word-list:** review a My words list" and "Bug
  Fixes" with "**start:** open Expo Go from the QR code", and nothing for the chore

#### Scenario: Only housekeeping

- **WHEN** every commit since the previous release is a `chore`, `test`, or `docs` commit
- **THEN** the notes read "No user-facing changes."

#### Scenario: Breaking change

- **WHEN** a commit is `feat(storage)!: new progress format`
- **THEN** it is listed under "Breaking Changes" as well as "Features"
