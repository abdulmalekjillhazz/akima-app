import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.aerodesk.portal",
  appName: "Absher",
  webDir: "out",
  android: {
    backgroundColor: "#191919",
  },
  plugins: {
    SplashScreen: {
      backgroundColor: "#191919",
    },
  },
  server: {
    androidScheme: "https",
    cleartext: true,
  },
};

export default config;
