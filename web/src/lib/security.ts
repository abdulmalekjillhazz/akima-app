import { Capacitor, registerPlugin } from "@capacitor/core";

export interface NativeSecurityStatus {
  platform: string;
  packageName: string;
  versionName: string;
  versionCode: number;
  deviceModel: string;
  androidVersion: string;
  isDebuggable: boolean;
  isEmulator: boolean;
  isRooted: boolean;
  isUsbDebuggingEnabled: boolean;
  isFlagSecureEnabled: boolean;
  signingCertSha256: string;
}

interface AeroSecurityPluginInterface {
  getSecurityStatus(): Promise<Omit<NativeSecurityStatus, "platform">>;
  setFlagSecure(options: { enabled: boolean }): Promise<{ isFlagSecureEnabled: boolean }>;
}

const AeroSecurity = registerPlugin<AeroSecurityPluginInterface>("AeroSecurity");

export async function getDeviceSecurityStatus(): Promise<NativeSecurityStatus> {
  if (!Capacitor.isNativePlatform()) {
    return {
      platform: "web",
      packageName: "com.aerodesk.portal.web",
      versionName: "1.0.0",
      versionCode: 1,
      deviceModel: typeof navigator !== "undefined" ? navigator.platform || "Web Browser" : "Web",
      androidVersion: "N/A",
      isDebuggable: process.env.NODE_ENV !== "production",
      isEmulator: false,
      isRooted: false,
      isUsbDebuggingEnabled: false,
      isFlagSecureEnabled: false,
      signingCertSha256: "WEB-TLS-ORIGIN",
    };
  }

  try {
    const status = await AeroSecurity.getSecurityStatus();
    return {
      platform: Capacitor.getPlatform(),
      ...status,
    };
  } catch {
    return {
      platform: Capacitor.getPlatform(),
      packageName: "com.aerodesk.portal",
      versionName: "1.0",
      versionCode: 1,
      deviceModel: "Android Device",
      androidVersion: "Unknown",
      isDebuggable: false,
      isEmulator: false,
      isRooted: false,
      isUsbDebuggingEnabled: false,
      isFlagSecureEnabled: false,
      signingCertSha256: "UNAVAILABLE",
    };
  }
}

export async function setNativeFlagSecure(enabled: boolean): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await AeroSecurity.setFlagSecure({ enabled });
    return Boolean(res.isFlagSecureEnabled);
  } catch {
    return false;
  }
}
