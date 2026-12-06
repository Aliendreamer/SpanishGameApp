# Spec Delta

## MODIFIED Requirements

### Requirement: Build profiles

`eas.json` SHALL define `development`, `preview`, and `production` build profiles producing, for
Android, a development-client APK, an auto-incremented release APK, and an auto-incremented app
bundle respectively.

#### Scenario: Profile outputs

- **WHEN** `eas.json` is read
- **THEN** `development` has `developmentClient: true` and `android.buildType: "apk"`, `preview`
  has `android.buildType: "apk"` and `autoIncrement: true`, and `production` has
  `android.buildType: "app-bundle"` and `autoIncrement: true`
