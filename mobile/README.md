# LIA customer app

Expo SDK 58, React Native, TypeScript. It uses native Firebase and Stripe code, so it runs as its own app and not inside Expo Go.

## First time

```bash
cd mobile
npm install
cp .env.example .env.local   # then add the Stripe publishable test key
```

Android also needs Java 21 and the SDK in `~/.zshrc`:

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
```

## Run it

```bash
npm run ios                  # simulator
npm run ios -- --device      # pick a connected iPhone
npm run android              # running emulator or connected phone
```

After the first install, `npm start` is enough unless `app.config.ts` or a native package changes. The app has the same ID as the old Capacitor app, so installing it replaces that one.

## Layout

| Folder | What goes there |
|---|---|
| `src/app/` | Screens. The file name is the route. |
| `src/services/` | Everything that talks to Firebase |
| `src/lib/firebase.ts` | The Firebase connection. Import `auth`, `db` and `callFunction` from here. |
| `src/components/`, `src/theme.ts` | Shared interface pieces and colors |
| `../shared/` | Types and calculations also used by the website, imported as `@shared/...` |
| `firebase/` | Firebase app settings for each platform |

In development builds, Profile > Notification settings can send a test notification. Crash reports are sent by release builds only.

## Pinned on purpose

React Native Firebase is on v26 with CocoaPods (`disableSPM`). v27 requires Firebase iOS 13, and Google Sign-In does not support that yet.
