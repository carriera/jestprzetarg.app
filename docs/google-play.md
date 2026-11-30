# Jest Przetarg — wydanie na Androida (Google Play)

Kod aplikacji jest wspólny z iOS. Android buduje workflow **Android Google Play** (`.github/workflows/android-play.yml`) na zwykłym Linuksie: `expo prebuild` → `gradlew bundleRelease` → podpisany plik AAB w artefaktach przebiegu i (opcjonalnie) wysyłka do Google Play.

## 1. Jednorazowe przygotowanie

### Konto i aplikacja w Play Console

- [ ] Konto deweloperskie Google Play jako **organizacja** (Draftway Sp. z o.o., numer D-U-N-S). Konto organizacji nie podlega wymogowi 12 testerów przez 14 dni, który dotyczy kont osobistych.
- [ ] Play Console → **Utwórz aplikację**: nazwa „Jest Przetarg”, język domyślny polski, aplikacja, bezpłatna.
- [ ] **Podpisywanie aplikacji przez Google Play** (Play App Signing) — włączone domyślnie. Google trzyma klucz podpisu, my podpisujemy tylko kluczem uploadu.

### Profil dewelopera (Konto dewelopera → Profil dewelopera w Google Play)

Strona dewelopera jest wizytówką **Draftway** (nie aplikacji). Grafiki zrobione z logo z draftway.pl (`images/logo.svg`).

| Pole | Wartość |
|---|---|
| Ikona dewelopera 512 × 512 (24-bit, bez przezroczystości) | [play/developer-icon.png](play/developer-icon.png) — sygnet Draftway |
| Obraz nagłówka 4096 × 2304 (24-bit) | [play/developer-header.png](play/developer-header.png) — pełne logo na białym tle |
| Polecana aplikacja | Jest Przetarg (po utworzeniu aplikacji) |
| Witryna dewelopera | https://draftway.pl |
| Tekst promocyjny, en-US (domyślny, maks. 140) | Draftway is a Polish software house since 2009: B2B apps, cloud & DevOps, Atlassian, Ubiquiti networks and ISO 27001 security. |
| Tekst promocyjny, pl-PL (dodaj w „Zarządzaj tłumaczeniami”) | Draftway to polski software house od 2009 roku: aplikacje B2B, chmura i DevOps, Atlassian, sieci Ubiquiti i bezpieczeństwo ISO 27001. |

### Klucz uploadu

Wygeneruj raz i przechowuj bezpiecznie (menedżer haseł). Zgubiony klucz uploadu da się wymienić przez Play Console, ale trwa to kilka dni.

```bash
keytool -genkeypair -v -storetype JKS -keystore upload-keystore.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

```bash
base64 -w0 upload-keystore.jks
```

### Firebase (powiadomienia push)

- [ ] Konsola Firebase → ten sam projekt co iOS → **Dodaj aplikację → Android**, pakiet `pl.jestprzetarg.app`.
- [ ] Pobierz `google-services.json` i zakoduj: `base64 -w0 google-services.json`.
- [ ] Serwer wysyła już przez FCM, więc po stronie API nie trzeba nic zmieniać — aplikacja rejestruje token z `platform: "android"`.

### Sekrety repozytorium (Settings → Secrets and variables → Actions)

| Sekret | Zawartość |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `upload-keystore.jks` w base64 |
| `ANDROID_KEYSTORE_PASSWORD` | hasło magazynu |
| `ANDROID_KEY_ALIAS` | `upload` |
| `ANDROID_KEY_PASSWORD` | hasło klucza |
| `GOOGLE_SERVICES_JSON` | `google-services.json` w base64 (bez niego build nie ma powiadomień) |
| `PLAY_SERVICE_ACCOUNT_JSON` | klucz JSON konta usługi (patrz niżej); bez niego AAB trzeba wgrywać ręcznie |

### Konto usługi do automatycznej wysyłki

1. Google Cloud Console (dowolny projekt, np. ten od Firebase) → włącz **Google Play Android Developer API**.
2. IAM → Konta usługi → utwórz konto → Klucze → Dodaj klucz JSON. Całą treść pliku wklej do sekretu `PLAY_SERVICE_ACCOUNT_JSON`.
3. Play Console → **Użytkownicy i uprawnienia** → zaproś adres konta usługi, dostęp do aplikacji Jest Przetarg z uprawnieniem „Wersje: zarządzanie wersjami testowymi i produkcyjnymi”.

## Build lokalny (zalecany)

```bash
npm run build:android
```

Wynik: `build/android/jest-przetarg-<wersja>-<versionCode>.aab` — gotowy do wgrania w Play Console. Opcje: `-- --apk` (dodatkowo APK do `adb install`), `-- --test` (okno z treścią błędów JS zamiast zamykania aplikacji).

Wymagania (zainstalowane w katalogu domowym, bez sudo):

- JDK 17 w `~/.local/opt/jdk-17` (Temurin), Android SDK w `~/Android/Sdk` (platforma 37, build-tools 37, NDK 27.1). Inne położenie: zmienne `JAVA_HOME`, `ANDROID_HOME`.
- Klucz uploadu: `~/.config/jestprzetarg/upload-keystore.jks` i hasła w `~/.config/jestprzetarg/signing.env`. **Zrób kopię zapasową tego katalogu** (menedżer haseł / sejf firmowy). Zgubiony klucz uploadu można wymienić w Play Console, ale trwa to kilka dni.
- Opcjonalnie `google-services.json` w katalogu projektu (z Firebase) — bez niego build nie ma powiadomień.

`versionCode` = minuty od 1970 r., więc każdy build ma większy numer; workflow na GitHubie liczy go tak samo.

## 2. Pierwsza wersja (ręcznie)

API Google Play nie przyjmie buildu, dopóki aplikacja nie ma żadnej wersji.

1. Zbuduj lokalnie (`npm run build:android`) albo uruchom workflow Actions → **Android Google Play** (`store` zaznaczone) i pobierz artefakt.
2. Weź plik AAB z `build/android/` (albo z artefaktu przebiegu).
3. Play Console → Testowanie → **Testy wewnętrzne** → Utwórz wersję → wgraj AAB, dodaj testerów (lista adresów e-mail) → udostępnij.
4. Testerzy instalują aplikację z linku zaproszenia.

Kolejne wersje: workflow z ustawionym `PLAY_SERVICE_ACCOUNT_JSON` sam wyśle AAB na wybraną ścieżkę. Dopóki aplikacja nie przeszła pierwszej publikacji, zostaw stan `draft` i uruchom wersję w Play Console; później można wybierać `completed`.

`versionCode` to minuty od 1970 r. (rośnie sam), `versionName` to `version` z `app.json` (wspólna z iOS).

## 3. App Links (link z zaproszenia otwiera aplikację)

Aplikacja deklaruje `https://jestprzetarg.pl/zaproszenie/…` z `autoVerify`. Android otworzy taki link w aplikacji dopiero, gdy strona wystawi plik **`https://jestprzetarg.pl/.well-known/assetlinks.json`** (typ `application/json`, bez przekierowań):

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "pl.jestprzetarg.app",
      "sha256_cert_fingerprints": ["ODCISK_SHA256_Z_PLAY_CONSOLE"]
    }
  }
]
```

Odcisk: Play Console → Test i publikacja → Konfiguracja → **Integralność aplikacji → Podpisywanie aplikacji** → „Certyfikat klucza podpisywania aplikacji” → SHA-256 (tam jest też gotowy fragment „Digital Asset Links JSON”). Bez tego pliku link otwiera się w przeglądarce — aplikacja działa normalnie.

Logowanie kodem QR (`jestprzetarg://qr?kod=…`) działa bez tego pliku. Na Androidzie ekran logowania prowadzi do skanera w aplikacji, bo systemowe aparaty różnie obsługują własne schematy linków.

## 4. Karta w sklepie

Limity: nazwa 30, krótki opis 80, pełny opis 4000 znaków.

| Pole | Wartość |
|---|---|
| Nazwa | Jest Przetarg |
| Krótki opis | Przetargi dopasowane do Twojej firmy i dokumentacja wyjaśniona prostym językiem. |
| Pełny opis | jak „Opis” w [app-store.md](app-store.md) |
| Kategoria | Biznes |
| E-mail kontaktowy | adres wsparcia firmy |
| Witryna | https://jestprzetarg.pl |
| Polityka prywatności | https://jestprzetarg.pl/prywatnosc |
| Ikona 512 × 512 | [play/play-icon.png](play/play-icon.png) |
| Grafika promocyjna 1024 × 500 | [play/play-feature-graphic.png](play/play-feature-graphic.png) |
| Zrzuty ekranu telefonu | 2–8, proporcje 9:16 lub 16:9, ta sama kolejność co w App Store |

Grafiki generuje `node scripts/make-icons.mjs`.

## 5. Zawartość aplikacji (Play Console → Zasady → Zawartość aplikacji)

- **Dostęp do aplikacji**: „Wszystkie lub niektóre funkcje są ograniczone” → instrukcja dla recenzenta jak w [app-store.md](app-store.md) (konto demonstracyjne, „Mam kod do wpisania”, kod w miejscu `KOD`).
- **Reklamy**: nie.
- **Ocena treści**: ankieta IARC, kategoria „Narzędzia / produktywność”, wszystkie odpowiedzi „nie” → PEGI 3.
- **Grupa docelowa**: 18+ (aplikacja dla firm).
- **Aplikacja z wiadomościami / zdrowotna / finansowa / rządowa**: nie. (Pokazuje publiczne ogłoszenia, ale nie jest aplikacją instytucji publicznej.)
- **Usuwanie konta**: wymagany **adres strony WWW**, na której można poprosić o usunięcie konta bez instalowania aplikacji (np. https://jestprzetarg.pl/usun-konto albo sekcja polityki prywatności z instrukcją). W aplikacji: „Więcej” → „Usuń konto”. ⚠ Taka strona musi istnieć przed publikacją.
- **Bezpieczeństwo danych**:

| Pytanie | Odpowiedź |
|---|---|
| Zbieranie lub udostępnianie danych | Zbieramy, nie udostępniamy |
| Szyfrowanie podczas przesyłania | Tak (HTTPS) |
| Możliwość usunięcia danych | Tak (w aplikacji i przez stronę WWW) |
| Dane osobowe → imię i nazwisko, adres e-mail | Zbierane; funkcje aplikacji, zarządzanie kontem; obowiązkowe |
| Aktywność w aplikacji → inne treści użytkownika | Zbierane (profil firmy, ulubione, ukryte); funkcje aplikacji |
| Identyfikatory urządzenia lub inne | Zbierane (token powiadomień FCM, nazwa urządzenia przy logowaniu); funkcje aplikacji |
| Lokalizacja, kontakty, zdjęcia, pliki, zdrowie, finanse | Nie |

Aparat służy wyłącznie do skanowania kodu QR na urządzeniu; obraz nie jest nigdzie wysyłany, więc nie jest „zbieraniem danych”.

## 6. Uprawnienia w buildzie

`CAMERA` (skaner QR), `POST_NOTIFICATIONS` (Android 13+, pytanie po zalogowaniu), `INTERNET`, `VIBRATE` oraz uprawnienia dodawane przez Firebase. `SYSTEM_ALERT_WINDOW` i dostęp do pamięci są zablokowane w `app.json` (`blockedPermissions`), żeby nie wymagały wyjaśnień w Play Console.

## 7. Przed wysłaniem do recenzji — sprawdź na telefonie

- [ ] Logowanie skanerem i ręcznym kodem (klawiatura nie zasłania pola).
- [ ] Pytanie o powiadomienia po zalogowaniu (Android 13+), test z „Więcej → Powiadomienia”, ikona w pasku stanu.
- [ ] Dotknięcie powiadomienia otwiera właściwy przetarg (także przy zamkniętej aplikacji).
- [ ] Przesunięcie wiersza „Ignoruj”, wyszukiwarka w nagłówku, systemowy gest „wstecz”.
- [ ] Tryb ciemny, pobieranie i udostępnianie załączników.
