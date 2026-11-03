export type Gate = {
  id: string;
  label: string;
  required: boolean;
  status: "pending" | "ready" | "blocked";
  detail: string;
};

export const productionGates: Gate[] = [
  {
    id: "d1",
    label: "Cloudflare D1 binding",
    required: true,
    status: "ready",
    detail: "D1 is bound as DB and /api/health/db verifies connectivity in the deployment environment.",
  },
  {
    id: "auth",
    label: "Admin authentication",
    required: true,
    status: "ready",
    detail:
      "Owner-only registration with emailed codes, PBKDF2 password hashing, hashed session tokens and server-side checks on every admin route and mutation.",
  },
  {
    id: "data",
    label: "Source-backed data",
    required: true,
    status: "pending",
    detail:
      "Migration 0011 removes unsourced nutrition rows and estimated price strings and archives duplicate flavors. The remaining catalog still needs a final source review before launch.",
  },
  {
    id: "anti-abuse",
    label: "Public form protection",
    required: true,
    status: "ready",
    detail:
      "Rate limiting on login, AI chat and public submissions, plus a honeypot field on the correction form. Cloudflare Turnstile remains optional and is not yet enabled.",
  },
  {
    id: "qa",
    label: "Build, accessibility and performance QA",
    required: true,
    status: "pending",
    detail:
      "Typecheck, lint, schema-parity and production build pass locally. Accessibility, Core Web Vitals and Search Console checks must still run against the real deployment.",
  },
];
