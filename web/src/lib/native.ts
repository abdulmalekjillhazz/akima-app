import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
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
      await StatusBar.setBackgroundColor({ color: dark ? "#191919" : "#ffffff" });
    }
  } catch {
    // Ignore on platforms/OS versions where overlaysWebView handles status bar
  }
}

export async function triggerOtpLocalNotification(params: {
  code: string;
  maskedPhone: string;
  referenceId?: string;
}): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const perms = await LocalNotifications.checkPermissions();
    if (perms.display !== "granted") {
      const requested = await LocalNotifications.requestPermissions();
      if (requested.display !== "granted") return;
    }

    if (Capacitor.getPlatform() === "android") {
      await LocalNotifications.createChannel({
        id: "otp-sms",
        name: "Verification Codes",
        description: "In-app SMS verification notifications",
        importance: 5,
        visibility: 1,
      }).catch(() => undefined);
    }

    const notifId = Math.floor(1000 + Math.random() * 90000);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: notifId,
          channelId: "otp-sms",
          title: `Messages • ${params.maskedPhone || "+966 5* *** *482"}`,
          body: `Your Absher verification code is ${params.code}${
            params.referenceId ? ` (${params.referenceId})` : ""
          }.`,
          schedule: { at: new Date(Date.now() + 200) },
          smallIcon: "ic_launcher",
        },
      ],
    });
  } catch {
    // Non-fatal: in-app notification banner & Allow prompt still work seamlessly
  }
}
