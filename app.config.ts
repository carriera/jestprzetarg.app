import fs from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

const GOOGLE_SERVICES_PLIST = './GoogleService-Info.plist';
const GOOGLE_SERVICES_JSON = './google-services.json';
const BRAND = '#0f5c4a';

/**
 * Powiadomienia push wymagają natywnego Firebase i pliku z konsoli Firebase: GoogleService-Info.plist (iOS)
 * albo google-services.json (Android). Pliki nie leżą w repozytorium: buildy na GitHubie zapisują je z sekretów
 * przed `expo prebuild`. Bez pliku dana platforma zostaje bez Firebase, więc aplikacja nadal działa
 * w Expo Go (bez powiadomień). Ten sam warunek obowiązuje w react-native.config.js.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const versionCode = Number(process.env.ANDROID_VERSION_CODE);
  // versionCode ustawiają buildy do Google Play (scripts/build-android.mjs, android-play.yml) — musi rosnąć.
  const base = (versionCode > 0 ? { ...config, android: { ...config.android, versionCode } } : config) as ExpoConfig;
  const ios = fs.existsSync(GOOGLE_SERVICES_PLIST);
  const android = fs.existsSync(GOOGLE_SERVICES_JSON);
  const plugins: ExpoConfig['plugins'] = [...(base.plugins ?? []), ['./plugins/with-android-release', { color: BRAND }]];
  if (!ios && !android) return { ...base, plugins };
  return {
    ...base,
    ios: ios
      ? {
          ...base.ios,
          googleServicesFile: GOOGLE_SERVICES_PLIST,
          entitlements: { ...base.ios?.entitlements, 'aps-environment': 'production' },
          infoPlist: {
            ...base.ios?.infoPlist,
            UIBackgroundModes: ['remote-notification'],
          },
        }
      : base.ios,
    android: android ? { ...base.android, googleServicesFile: GOOGLE_SERVICES_JSON } : base.android,
    plugins: [
      ...plugins,
      [
        // Pluginy Firebase działają tylko dla platform z plikiem (inaczej prebuild drugiej platformy się przerywa).
        './plugins/with-firebase-per-platform',
        {
          ios,
          android,
          plugins: [
            '@react-native-firebase/app',
            // Ikona i kolor powiadomień na Androidzie; same zasoby tworzy plugins/with-android-release.js.
            ['@react-native-firebase/messaging', { android: { notificationIcon: './assets/images/notification-icon.png', notificationColor: BRAND } }],
            // Firebase 13+ wymaga dynamicznego linkowania frameworków.
            ['expo-build-properties', { ios: { useFrameworks: 'dynamic' } }],
          ],
        },
      ],
    ],
  };
};
