import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // third-party React Bits components (kept as published upstream)
    "src/components/reactbits/**",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  // three.js objects are mutable by design (R3F convention)
  { files: ["src/components/three/**"], rules: { "react-hooks/immutability": "off" } },
]);


export default eslintConfig;
