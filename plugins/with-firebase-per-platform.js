const { withPlugins } = require('expo/config-plugins');

/**
 * Wpina pluginy @react-native-firebase/* tylko dla platform, które mają plik konfiguracyjny Firebase.
 * Plugin @react-native-firebase/app przerywa prebuild Androida bez google-services.json (i iOS bez
 * GoogleService-Info.plist), a lokalnie często leży tylko plik jednej platformy. Zmiany pluginów
 * („mods”) dla platformy bez pliku są odrzucane, więc ta platforma budowana jest bez Firebase —
 * tak jak przy autolinkowaniu w react-native.config.js.
 */
module.exports = function withFirebasePerPlatform(config, { ios, android, plugins }) {
  const saved = { ios: { ...config.mods?.ios }, android: { ...config.mods?.android } };
  const out = withPlugins(config, plugins);
  out.mods ??= {};
  if (!ios) out.mods.ios = saved.ios;
  if (!android) out.mods.android = saved.android;
  return out;
};
