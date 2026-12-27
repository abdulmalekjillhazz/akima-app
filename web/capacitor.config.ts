import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.aerodesk.portal",
  appName: "Absher",
  webDir: "out",
  server: {
    // Allow HTTP calls to local Express API during development on Android Emulator (10.0.2.2)
    cleartext: true,
  },
};

export default config;
