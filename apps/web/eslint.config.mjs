import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";

const config = [
  { ignores: [".next/**", "next-env.d.ts", "coverage/**"] },
  ...nextVitals,
  ...nextTs,
  {
    // WCAG: regras estritas de acessibilidade (o plugin já é registrado pelo next).
    rules: { ...jsxA11y.flatConfigs.strict.rules, "no-console": "error" },
  },
];

export default config;
