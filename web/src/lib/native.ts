import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";
import { NativeBiometric } from "@capgo/capacitor-native-biometric";

export interface BiometricAvailability {
  isNative: boolean;
  isAvailable: boolean;
  deviceIsSecure: boolean;
  reason?: string;
}

export async function checkBiometricAvailability(): Promise<BiometricAvailability> {
  if (!Capacitor.isNativePlatform()) {
    return {
      isNative: false,
      isAvailable: false,
      deviceIsSecure: false,
      reason: "Running in web browser — native fingerprint prompt runs on Android/iOS.",
    };
  }

  try {
    const res = await NativeBiometric.isAvailable({ useFallback: true });
    return {
      isNative: true,
      isAvailable: res.isAvailable,
      deviceIsSecure: res.deviceIsSecure,
    };
  } catch (err) {
    return {
      isNative: true,
      isAvailable: false,
      deviceIsSecure: false,
      reason: err instanceof Error ? err.message : "Biometric sensor unavailable",
    };
  }
}

export async function promptNativeBiometric(): Promise<{ ok: boolean; error?: string }> {
  if (!Capacitor.isNativePlatform()) {
    return { ok: true };
  }

  try {
    await NativeBiometric.verifyIdentity({
      title: "Unlock App",
      subtitle: "Biometric verification required",
      description: "Verify your fingerprint to access your dashboard",
      negativeButtonText: "Use Password Login",
      maxAttempts: 3,
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Fingerprint verification cancelled or failed.",
    };
  }
}

export async function syncNativeStatusBar(dark: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light });
    if (Capacitor.getPlatform() === "android") {
      await StatusBar.setBackgroundColor({ color: dark ? "#020617" : "#ffffff" });
    }
  } catch {
    // Ignore on platforms/OS versions where overlaysWebView handles status bar
  }
}
