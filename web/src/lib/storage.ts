import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import type { AeroUser } from "./api";

const TOKEN_KEY = "aerodesk_token";
const USER_KEY = "aerodesk_user";
const API_URL_KEY = "aerodesk_api_url";
const LANG_KEY = "aerodesk_lang";
export const AUTH_CHANGE_EVENT = "aerodesk-auth-change";
export const LANG_CHANGE_EVENT = "aerodesk-lang-change";

export type AppLang = "en" | "ar";

function emitEvent(name: string): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(name));
  }
}

async function setNativePref(key: string, value: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await Preferences.set({ key, value }).catch(() => undefined);
}

async function removeNativePref(key: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await Preferences.remove({ key }).catch(() => undefined);
}

/**
 * On native Android/iOS startup, restore persisted token/user/custom URL/language
 * from Capacitor Preferences into localStorage.
 */
export async function hydrateFromNativePreferences(): Promise<void> {
  if (typeof window === "undefined" || !Capacitor.isNativePlatform()) return;
  try {
    const [tok, usr, apiUrl, lang] = await Promise.all([
      Preferences.get({ key: TOKEN_KEY }),
      Preferences.get({ key: USER_KEY }),
      Preferences.get({ key: API_URL_KEY }),
      Preferences.get({ key: LANG_KEY }),
    ]);
    if (tok.value) localStorage.setItem(TOKEN_KEY, tok.value);
    if (usr.value) localStorage.setItem(USER_KEY, usr.value);
    if (apiUrl.value) localStorage.setItem(API_URL_KEY, apiUrl.value);
    if (lang.value === "ar" || lang.value === "en") {
      localStorage.setItem(LANG_KEY, lang.value);
      emitEvent(LANG_CHANGE_EVENT);
    }
    emitEvent(AUTH_CHANGE_EVENT);
  } catch {
    // Ignore storage hydration errors
  }
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AeroUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AeroUser;
  } catch {
    return null;
  }
}

export function saveAuthSession(
  token: string,
  user: AeroUser,
  rememberMe = true,
): void {
  if (typeof window === "undefined") return;
  const prevUser = getStoredUser();
  if (prevUser && prevUser.id !== user.id) {
    localStorage.removeItem("aerodesk_pass_vault");
    if (Capacitor.isNativePlatform()) {
      void Preferences.remove({ key: "aerodesk_pass_vault" }).catch(() => undefined);
    }
  }
  const serializedUser = JSON.stringify(user);
  if (rememberMe) {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, serializedUser);
    void setNativePref(TOKEN_KEY, token);
    void setNativePref(USER_KEY, serializedUser);
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, serializedUser);
    void removeNativePref(TOKEN_KEY);
    void removeNativePref(USER_KEY);
  }
  emitEvent(AUTH_CHANGE_EVENT);
}

export function updateStoredUser(user: AeroUser): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(user);
  if (localStorage.getItem(TOKEN_KEY)) {
    if (localStorage.getItem(USER_KEY) === serialized) return;
    localStorage.setItem(USER_KEY, serialized);
    void setNativePref(USER_KEY, serialized);
  } else {
    if (sessionStorage.getItem(USER_KEY) === serialized) return;
    sessionStorage.setItem(USER_KEY, serialized);
  }
  emitEvent(AUTH_CHANGE_EVENT);
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  void removeNativePref(TOKEN_KEY);
  void removeNativePref(USER_KEY);
  emitEvent(AUTH_CHANGE_EVENT);
}

export function getCustomApiUrl(): string | null {
  if (typeof window === "undefined") return null;
  const v = localStorage.getItem(API_URL_KEY)?.trim().replace(/\/+$/, "");
  if (!v) return null;
  if (Capacitor.isNativePlatform() && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(v)) {
    return null;
  }
  return v;
}

export function setCustomApiUrl(url: string | null): void {
  if (typeof window === "undefined") return;
  const clean = url?.trim().replace(/\/+$/, "");
  if (!clean) {
    localStorage.removeItem(API_URL_KEY);
    void removeNativePref(API_URL_KEY);
    return;
  }
  localStorage.setItem(API_URL_KEY, clean);
  void setNativePref(API_URL_KEY, clean);
}

export function getStoredLanguage(): AppLang {
  if (typeof window === "undefined") return "en";
  const saved = localStorage.getItem(LANG_KEY);
  return saved === "ar" ? "ar" : "en";
}

export function saveLanguagePreference(lang: AppLang): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LANG_KEY, lang);
  void setNativePref(LANG_KEY, lang);
  emitEvent(LANG_CHANGE_EVENT);
}
