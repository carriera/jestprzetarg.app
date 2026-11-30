// Lokalny build Androida do Google Play: expo prebuild → gradlew → podpisany plik AAB w build/android/.
// Użycie: npm run build:android [-- --test] [-- --apk]
//   --test  wersja testowa: pokazuje treść niezłapanych błędów JS zamiast zamykać aplikację (src/diagnostics.ts)
//   --apk   dodatkowo podpisany APK do zainstalowania bezpośrednio na telefonie (adb install)
//
// Potrzebne: JDK 17 i Android SDK (domyślnie ~/.local/opt/jdk-17 i ~/Android/Sdk, można nadpisać JAVA_HOME
// i ANDROID_HOME) oraz plik z kluczem uploadu ~/.config/jestprzetarg/signing.env (ścieżkę zmienia
// JESTPRZETARG_SIGNING_ENV). Opcjonalnie google-services.json w katalogu projektu — bez niego brak powiadomień.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';

const root = new URL('..', import.meta.url).pathname;
const args = new Set(process.argv.slice(2));
const home = homedir();

function fail(message) {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

function run(cmd, cmdArgs, options = {}) {
  console.log(`\n$ ${cmd} ${cmdArgs.join(' ')}`);
  const result = spawnSync(cmd, cmdArgs, { stdio: 'inherit', env, ...options });
  if (result.status !== 0) fail(`Polecenie zakończyło się błędem: ${cmd} ${cmdArgs.join(' ')}`);
}

const env = { ...process.env };
env.JAVA_HOME ??= join(home, '.local/opt/jdk-17');
env.ANDROID_HOME ??= join(home, 'Android/Sdk');
if (!existsSync(join(env.JAVA_HOME, 'bin/java'))) fail(`Brak JDK w ${env.JAVA_HOME} (ustaw JAVA_HOME).`);
if (!existsSync(join(env.ANDROID_HOME, 'platform-tools'))) fail(`Brak Android SDK w ${env.ANDROID_HOME} (ustaw ANDROID_HOME).`);
env.PATH = `${join(env.JAVA_HOME, 'bin')}:${env.PATH}`;

// Klucz uploadu: zmienne ANDROID_KEYSTORE_* czytane w android/app/build.gradle (plugins/with-android-release.js).
const signingFile = env.JESTPRZETARG_SIGNING_ENV ?? join(home, '.config/jestprzetarg/signing.env');
if (!existsSync(signingFile)) fail(`Brak pliku z kluczem uploadu: ${signingFile}`);
for (const line of readFileSync(signingFile, 'utf8').split('\n')) {
  const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
  if (m) env[m[1]] = m[2];
}
if (!env.ANDROID_KEYSTORE_PATH || !existsSync(env.ANDROID_KEYSTORE_PATH)) fail('Plik signing.env nie wskazuje istniejącego magazynu kluczy.');

// versionCode musi rosnąć z każdą wersją wysłaną do Google Play: minuty od 1970 r. (~29 mln, limit Google to 2,1 mld).
// Ten sam sposób liczy workflow android-play.yml, więc buildy lokalne i z GitHuba się nie zderzą.
env.ANDROID_VERSION_CODE = String(Math.floor(Date.now() / 60000));
env.EXPO_PUBLIC_SHOW_FATAL_ERRORS = args.has('--test') ? '1' : '0';
if (!existsSync(join(root, 'google-services.json'))) console.warn('⚠ Brak google-services.json — ten build nie będzie miał powiadomień push.');

run('npx', ['expo', 'prebuild', '--platform', 'android', '--clean'], { cwd: root });
const tasks = ['bundleRelease', ...(args.has('--apk') ? ['assembleRelease'] : [])];
run('./gradlew', [...tasks, '--no-daemon'], { cwd: join(root, 'android') });

const { version } = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;
const name = `jest-przetarg-${version}-${env.ANDROID_VERSION_CODE}${args.has('--test') ? '-test' : ''}`;
const out = join(root, 'build/android');
mkdirSync(out, { recursive: true });
const outputs = [['app/build/outputs/bundle/release/app-release.aab', `${name}.aab`]];
if (args.has('--apk')) outputs.push(['app/build/outputs/apk/release/app-release.apk', `${name}.apk`]);
for (const [from, to] of outputs) copyFileSync(join(root, 'android', from), join(out, to));
console.log(`\n✔ Gotowe (versionCode ${env.ANDROID_VERSION_CODE}):\n${outputs.map(([, to]) => `  build/android/${to}`).join('\n')}`);
