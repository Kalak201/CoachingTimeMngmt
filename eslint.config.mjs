import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Database rows and request bodies are checked by hand where they are read.
      "@typescript-eslint/no-explicit-any": "off",
      // Pages reset their loading state when the month or coach changes, then fetch.
      "react-hooks/set-state-in-effect": "off",
      // Full page loads on sign-in / sign-out are intentional (fresh session).
      "@next/next/no-location-assign-relative-destination": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
