import next from "eslint-config-next/core-web-vitals";

const config = [
  {
    ignores: [
      ".next/**",
      ".open-next/**",
      "node_modules/**",
      ".npm-cache/**",
      "cloudflare-env.d.ts",
      "next-env.d.ts",
    ],
  },
  ...next,
  {
    rules: {
      // The site intentionally uses plain <img>/<video> for hotlinked editorial
      // imagery instead of next/image; keep the a11y rules but not this one.
      "@next/next/no-img-element": "off",
    },
  },
];

export default config;
