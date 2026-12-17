import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "design/mocks/**",
    // Scraped copy of the old website (evidence, not app code).
    "docs/website-audit-2026-11-06/**",
    "out/**",
    "test-results/**",
    "playwright-report/**",
  ]),
]);
