import type { CapacitorConfig } from "@capacitor/cli";
import { KeyboardResize } from "@capacitor/keyboard";

const serverUrl = process.env.CAP_SERVER_URL?.replace(/\/+$/, "");

const config: CapacitorConfig = {
  appId: "com.expense.manager",
  appName: "Expense Manager",
  webDir: "out",
  server: serverUrl
    ? {
        cleartext: serverUrl.startsWith("http://"),
        url: serverUrl,
      }
    : undefined,
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1500,
      backgroundColor: "#0d1117",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#0d1117",
    },
    Keyboard: {
      resize: KeyboardResize.Body,
      resizeOnFullScreen: true,
    },
  },
};

export default config;
