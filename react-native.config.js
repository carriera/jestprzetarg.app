/* global __dirname */
const fs = require('node:fs');

// Natywny Firebase (powiadomienia push) jest wpinany do danej platformy tylko wtedy, gdy build ma jej plik
// konfiguracyjny: GoogleService-Info.plist (iOS) albo google-services.json (Android). Bez niego pakiety
// @react-native-firebase/* zostają poza projektem tej platformy — inaczej wymagałyby osobnej konfiguracji
// (linkowanie dynamiczne, [FIRApp configure], wtyczka google-services) i wywracałyby build.
// Aplikacja radzi sobie wtedy bez powiadomień (patrz src/push/messaging.ts).
const ios = fs.existsSync(`${__dirname}/GoogleService-Info.plist`);
const android = fs.existsSync(`${__dirname}/google-services.json`);
const platforms = { ...(ios ? {} : { ios: null }), ...(android ? {} : { android: null }) };
const off = ios && android ? undefined : { platforms };

module.exports = {
  dependencies: off
    ? {
        '@react-native-firebase/app': off,
        '@react-native-firebase/messaging': off,
      }
    : {},
};
