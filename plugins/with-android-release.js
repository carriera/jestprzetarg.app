const fs = require('node:fs');
const path = require('node:path');

const { AndroidConfig, withAndroidColors, withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const ICON = 'assets/images/notification-icon.png';
const MARKER = '// jestprzetarg: podpis wersji sklepowej';

/**
 * Ustawienia natywne Androida, których nie da się wyrazić w app.json:
 *
 * 1. Mała ikona i kolor powiadomień. Plugin @react-native-firebase/messaging wpisuje do manifestu odwołania
 *    `@drawable/notification_icon` i `@color/notification_icon_color`, ale samych zasobów nie tworzy — robimy to tu.
 *    Bez tego Android pokazałby w pasku stanu biały kwadrat zamiast ikony.
 * 2. Podpis wersji sklepowej (AAB do Google Play). Szablon Expo podpisuje build release kluczem debug.
 *    Gdy build ma zmienne ANDROID_KEYSTORE_* (workflow android-play.yml), podpisujemy kluczem uploadu.
 */
module.exports = function withAndroidRelease(config, { color }) {
  config = withDangerousMod(config, [
    'android',
    (cfg) => {
      const res = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res/drawable');
      fs.mkdirSync(res, { recursive: true });
      fs.copyFileSync(path.join(cfg.modRequest.projectRoot, ICON), path.join(res, 'notification_icon.png'));
      return cfg;
    },
  ]);

  config = withAndroidColors(config, (cfg) => {
    cfg.modResults = AndroidConfig.Colors.assignColorValue(cfg.modResults, { name: 'notification_icon_color', value: color });
    return cfg;
  });

  config = withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.contents.includes(MARKER)) return cfg;
    cfg.modResults.contents += `
${MARKER} (plugins/with-android-release.js)
if (System.getenv('ANDROID_KEYSTORE_PATH')) {
    android.signingConfigs.create('upload') {
        storeFile file(System.getenv('ANDROID_KEYSTORE_PATH'))
        storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')
        keyAlias System.getenv('ANDROID_KEY_ALIAS')
        keyPassword System.getenv('ANDROID_KEY_PASSWORD')
    }
    android.buildTypes.release.signingConfig android.signingConfigs.upload
}
`;
    return cfg;
  });

  return config;
};
