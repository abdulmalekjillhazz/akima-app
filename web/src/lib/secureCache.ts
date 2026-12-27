import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import type { AeroUser, PassSummary } from "./api";

const VAULT_KEY = "aerodesk_pass_vault";

function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function deriveVaultKey(user: AeroUser): Promise<CryptoKey> {
  const material = new TextEncoder().encode(
    `aerodesk-vault:v1:${user.id}:${user.passCode}:${user.email}`
  );
  const digest = await crypto.subtle.digest("SHA-256", material);
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function saveEncryptedPassToVault(
  user: AeroUser,
  pass: PassSummary
): Promise<boolean> {
  if (typeof window === "undefined" || !window.crypto?.subtle) return false;
  try {
    const key = await deriveVaultKey(user);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode(
      JSON.stringify({ cachedAt: new Date().toISOString(), pass })
    );
    const cipherBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
    const payload = JSON.stringify({
      v: 1,
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(cipherBuf)),
    });
    localStorage.setItem(VAULT_KEY, payload);
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key: VAULT_KEY, value: payload }).catch(() => undefined);
    }
    return true;
  } catch {
    return false;
  }
}

export async function loadEncryptedPassFromVault(
  user: AeroUser
): Promise<{ pass: PassSummary; cachedAt: string } | null> {
  if (typeof window === "undefined" || !window.crypto?.subtle) return null;
  try {
    let raw = localStorage.getItem(VAULT_KEY);
    if (!raw && Capacitor.isNativePlatform()) {
      const pref = await Preferences.get({ key: VAULT_KEY }).catch(() => ({ value: null }));
      raw = pref.value;
    }
    if (!raw) return null;

    const parsed = JSON.parse(raw) as { v: number; iv: string; ct: string };
    const key = await deriveVaultKey(user);
    const iv = base64ToBytes(parsed.iv);
    const ct = base64ToBytes(parsed.ct);
    const plainBuf = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource },
      key,
      ct as BufferSource
    );
    const decoded = JSON.parse(new TextDecoder().decode(plainBuf)) as {
      cachedAt: string;
      pass: PassSummary;
    };
    return decoded;
  } catch {
    return null;
  }
}

export async function clearEncryptedPassVault(): Promise<void> {
  if (typeof window === "undefined") return;
  localStorage.removeItem(VAULT_KEY);
  if (Capacitor.isNativePlatform()) {
    await Preferences.remove({ key: VAULT_KEY }).catch(() => undefined);
  }
}
