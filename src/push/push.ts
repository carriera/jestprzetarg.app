import * as Device from 'expo-device';
import { PermissionsAndroid, Platform } from 'react-native';

import { api, unwrap } from '@/api/client';

import { messagingApi } from './messaging';

export type PushPermission = 'granted' | 'denied' | 'undetermined' | 'unavailable';

// Statusy iOS zwracane przez Firebase: -1 nie zapytano, 0 odmowa, 1 zgoda, 2 tymczasowa, 3 krótkotrwała.
function fromStatus(status: number): PushPermission {
  if (status === -1) return 'undetermined';
  return status === 0 ? 'denied' : 'granted';
}

let currentToken: string | null = null;

/** Token FCM tego urządzenia (po zarejestrowaniu) — potrzebny przy wylogowaniu. */
export function getRegisteredPushToken(): string | null {
  return currentToken;
}

// Android 13+ (API 33) wymaga zgody POST_NOTIFICATIONS. Firebase jej nie prosi (`requestPermission` na Androidzie
// od razu zwraca „zgoda”), więc pytamy sami. Starsze Androidy pozwalają domyślnie.
const androidAsks = Platform.OS === 'android' && Number(Platform.Version) >= 33;
// Android nie mówi, czy już pytaliśmy — zapamiętujemy, że system przestał pokazywać okno (odmowa na stałe).
let androidBlocked = false;

export async function getPushPermission(): Promise<PushPermission> {
  const fb = messagingApi();
  if (!fb) return 'unavailable';
  try {
    // Na Androidzie Firebase zwraca tylko 1 (powiadomienia włączone) albo 0 (wyłączone).
    const status = await fb.m.hasPermission(fb.messaging);
    if (Platform.OS === 'android' && status !== 1) return androidAsks && !androidBlocked ? 'undetermined' : 'denied';
    return fromStatus(status);
  } catch {
    return 'unavailable';
  }
}

/** Pokazuje systemowe pytanie o zgodę, gdy użytkownik jeszcze nie decydował; w pozostałych przypadkach zwraca stan. */
export async function requestPushPermission(): Promise<PushPermission> {
  const fb = messagingApi();
  if (!fb) return 'unavailable';
  if (androidAsks) {
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => null);
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) androidBlocked = true;
    return getPushPermission();
  }
  try {
    return fromStatus(await fb.m.requestPermission(fb.messaging));
  } catch {
    return 'unavailable';
  }
}

async function sendToken(token: string) {
  currentToken = token;
  await unwrap(
    api.PUT('/push/devices', {
      body: { token, platform: Platform.OS === 'android' ? 'android' : 'ios', deviceName: Device.deviceName ?? Device.modelName ?? undefined },
    }),
  );
}

/** Pobiera token FCM i rejestruje urządzenie na serwerze. Zwraca false, gdy powiadomienia są niedostępne lub niedozwolone. */
export async function registerDevice(): Promise<boolean> {
  const fb = messagingApi();
  if (!fb || (await getPushPermission()) !== 'granted') return false;
  try {
    await sendToken(await fb.m.getToken(fb.messaging));
    return true;
  } catch (e) {
    if (__DEV__) console.warn('[push] rejestracja urządzenia nie powiodła się:', e);
    return false;
  }
}

/** Wyrejestrowuje to urządzenie (np. po wyłączeniu powiadomień w aplikacji). */
export async function unregisterDevice(): Promise<void> {
  if (!currentToken) return;
  const token = currentToken;
  currentToken = null;
  await api.DELETE('/push/devices', { body: { token } }).catch(() => {});
}

/** Nasłuchuje zmian tokenu FCM i zgłasza je serwerowi. Zwraca funkcję kończącą nasłuch. */
export function watchTokenRefresh(): () => void {
  const fb = messagingApi();
  if (!fb) return () => {};
  return fb.m.onTokenRefresh(fb.messaging, (token) => {
    sendToken(token).catch(() => {});
  });
}
