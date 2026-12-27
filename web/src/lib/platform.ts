import { Capacitor } from "@capacitor/core";

export interface RuntimePlatformInfo {
  platform: string;
  isNative: boolean;
}

export function getRuntimePlatform(): RuntimePlatformInfo {
  if (typeof window === "undefined") {
    return { platform: "web", isNative: false };
  }
  return {
    platform: Capacitor.getPlatform(),
    isNative: Capacitor.isNativePlatform(),
  };
}
