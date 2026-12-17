import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.goshenministries.adenta",
  appName: "Goshen Ministries Adenta",
  webDir: "public",
  server: {
    // The app loads the existing production member portal and APIs.
    // This keeps authentication and member data on the existing backend.
    url: "https://goshenmin-adenta.com/member/mobile-app",
    cleartext: false,
    allowNavigation: ["goshenmin-adenta.com", "*.goshenmin-adenta.com"],
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
