import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "android/**",
    "out/**",
    "build/**",
    "public/sw.js",
    "next-env.d.ts",
    "scripts/**",
    "firebase.js",
    "*-firebase-adminsdk-*.json",
    "google-services.json",
    "GoogleService-Info.plist",
  ]),
]);

export default eslintConfig;
