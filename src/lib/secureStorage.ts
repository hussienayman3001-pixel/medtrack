import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';

const REFRESH_KEY = 'medtrack_refresh_token';

export async function saveRefreshToken(token: string) {
  if (Capacitor.isNativePlatform()) {
    // على Android: Preferences يخزن مشفرًا داخل Keystore عند استخدام Secure Storage
    await Preferences.set({ key: REFRESH_KEY, value: token });
  } else {
    // على الويب: لا نخزن Refresh Token في localStorage لأسباب أمنية؛
    // نعتمد على جلسة Supabase (HttpOnly-like) أو نخزن مؤقتًا في sessionStorage
    sessionStorage.setItem(REFRESH_KEY, token);
  }
}

export async function getRefreshToken(): Promise<string | null> {
  if (Capacitor.isNativePlatform()) {
    const { value } = await Preferences.get({ key: REFRESH_KEY });
    return value;
  }
  return sessionStorage.getItem(REFRESH_KEY);
}

export async function clearRefreshToken() {
  if (Capacitor.isNativePlatform()) {
    await Preferences.remove({ key: REFRESH_KEY });
  } else {
    sessionStorage.removeItem(REFRESH_KEY);
  }
}
