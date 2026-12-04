# FitOS

FitOS is a local-first smart gym assistant built with Expo, React Native, and TypeScript.

It is designed to act like a lightweight personal coach: remember previous lifts, suggest safer progression, surface readiness signals, track habits, and keep nutrition logging close to the training loop.

The root project is the mobile app for Android and iPhone. The archived `web/` experiment is not the product source of truth.

## Current Status

FitOS is an active mobile MVP, not a finished production release.

Verified locally:

- `npm run typecheck` passes
- `npm test` passes (engine unit tests for dates, streaks, habit slots, deload; no extra deps)
- `npx expo-doctor` passes 17/17 checks
- `npm audit --audit-level=moderate` reports 0 vulnerabilities
- Android Metro export passes
- iOS Metro export passes

The next release milestone is an Android development build installed on a real phone. Camera and reminder behavior must be tested in a development build before public release.

## What Works Today

### Training memory

- Per-exercise weight and rep history stored with AsyncStorage
- Last-set memory when reopening an exercise
- Personal record display
- Recent memory timeline
- Weight trend chart
- Quick set logging and full session logging
- Rest timer and session clock

### Coaching intelligence

- BMI and body composition context
- Daily readiness score
- Stress score and recovery potential
- Safe progression recommendations
- Large weight-jump warnings
- Injury-aware cautions
- Plateau and deload suggestions

### Workout planning

- Goal-aware split generator
- Muscle-based exercise generator
- Exercise instructions
- SVG movement demos
- YouTube reference links
- Workout history grouped by date

### Daily retention

- Multi-slot habits such as Water, Tablets, Sleep, and Gym
- Habit completion tracking
- Daily streaks and heatmap history
- Recovery challenge flow for broken streaks
- Local reminder scheduling through `expo-notifications`

### Nutrition and profile

- Generated calorie and macro targets
- Open Food Facts food search
- Barcode scanner flow through `expo-camera`
- Daily food logging and macro totals
- Grocery list generation
- Profile editing with immediate metric recalculation
- Supplement recommendations
- Automatic phone light/dark theme support

## Still In Progress

- Real authentication and cloud sync
- Supabase or equivalent backend
- Full native reminder QA on Android and iPhone
- Full barcode/camera QA on real devices
- Device calendar integration
- Visual PNG progress-card generator
- Real Shorts upload/feed/storage backend
- App Store and Play Store listing assets
- Automated tests

## Product Flow

1. Complete onboarding.
2. Open the Exercise tab and review readiness.
3. Pick an exercise and log a set or full session.
4. Reopen the exercise to see last-set memory, PRs, trends, and advice.
5. Open Progress for daily nutrition and habit signals.
6. Open the Habit dashboard for slots, streaks, heatmaps, and recovery challenges.
7. Open Profile for body stats, plans, supplements, history, and reports.

## Architecture

```text
FitOS mobile app
|-- App.tsx                         App bootstrap and onboarding gate
|-- app.json                        Expo platform config and native permissions
|-- eas.json                        EAS development, preview, and production profiles
|-- src/
|   |-- components/                 Shared UI, demos, charts, and heatmaps
|   |-- data/                       Exercise and mock Shorts content
|   |-- engine/                     Fitness, habits, nutrition, plans, reminders
|   |-- hooks/                      Exercise memory persistence helpers
|   |-- navigation/                 Bottom tabs and native stacks
|   |-- screens/                    Product screens
|   |-- store/AppContext.tsx        Local state, hydration, and mutations
|   `-- types.ts                    Domain models
|-- MOBILE_FEATURE_AUDIT.md         Honest feature-by-feature status
|-- MOBILE_RELEASE_RUNBOOK.md       Android and iPhone build path
`-- BUILD_NOTES.md                  Detailed technical decisions and rationale
```

## Stack

- Expo SDK 54
- React Native
- TypeScript
- React Navigation
- AsyncStorage
- `expo-notifications`
- `expo-camera`
- `react-native-svg`
- `react-native-chart-kit`

## Local Setup

Requirements:

- Node.js 20+
- npm
- Expo Go for quick UI checks
- EAS CLI for downloadable development and production builds

Install dependencies:

```bash
npm install
```

Start Expo:

```bash
npm start
```

If LAN access fails, try:

```bash
npx expo start --tunnel
```

On Android, Private DNS can interfere with Expo tunnel downloads. If Expo Go reports a remote-update download error, temporarily disable Private DNS and retry.

## Development Builds

Expo Go is useful for layout and state checks. Use a development build for reminders, camera permissions, and barcode scanning.

Install and authenticate EAS CLI:

```bash
npm install -g eas-cli
eas login
```

Build an Android development APK:

```bash
npm run build:android:dev
```

Start Metro for the installed development client:

```bash
npm run start:dev-client
```

Build a shareable Android preview APK:

```bash
npm run build:android:preview
```

Build the Android Play Store AAB:

```bash
npm run build:android:production
```

Build the iPhone/TestFlight package through EAS:

```bash
npm run build:ios:production
```

iPhone builds require an Apple Developer account. Android Play Store publishing requires a Google Play Console account.

## Release References

- [Mobile feature audit](./MOBILE_FEATURE_AUDIT.md)
- [Mobile release runbook](./MOBILE_RELEASE_RUNBOOK.md)
- [Android dev-build checklist](./ANDROID_DEV_BUILD.md)
- [Technical build notes](./BUILD_NOTES.md)
- [Expo EAS Build documentation](https://docs.expo.dev/build/introduction/)
- [Expo development builds](https://docs.expo.dev/develop/development-builds/create-a-build/)
- [Expo EAS Submit documentation](https://docs.expo.dev/submit/introduction/)

## Priority Order

1. Install and test the Android development build.
2. Validate reminders and barcode scanning on a real Android phone.
3. Tighten onboarding validation and polish copy.
4. Add backend auth and cloud backup.
5. Add iPhone/TestFlight testing.
6. Build real Shorts infrastructure last.
