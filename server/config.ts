import type { GoogleIdentity } from "./google.js";

/** Everything the API needs, injected so dev, preview, Vercel and tests run the same handler. */
export interface ServerConfig {
  /** libSQL URL: `libsql://…turso.io` in Vercel, `file:.data/academy.db` locally, `:memory:` in tests. */
  dbUrl: string;
  dbAuthToken?: string;
  /** HS256 key for the session cookie (32+ random bytes). */
  sessionSecret: string;
  /** OAuth Web client id; without it the Google button is hidden. */
  googleClientId?: string;
  /** FR-008: only the local Vite middleware turns this on. Never true in `api/`. */
  devLogin: boolean;
  /** `Secure` cookie attribute (production). */
  secureCookie: boolean;
  /** Spec 003 FR-011: the local test sign-in uses the fictitious sample bank, never the real one. */
  sampleBank?: boolean;
  /** Tests move the clock (exam deadlines, retry after 24 h). */
  now?: () => number;
  /** Tests replace Google's verification; production uses `verifyGoogleIdToken`. */
  verifyGoogle?: (idToken: string, clientId: string) => Promise<GoogleIdentity>;
}

/** Vercel functions: configuration from the environment, dev login always off. */
export function productionConfig(env: Record<string, string | undefined> = process.env): ServerConfig | { missing: string[] } {
  const missing = ["TURSO_DATABASE_URL", "SESSION_SECRET", "GOOGLE_CLIENT_ID"].filter((k) => !env[k]);
  if (missing.length) return { missing };
  return {
    dbUrl: env.TURSO_DATABASE_URL!,
    dbAuthToken: env.TURSO_AUTH_TOKEN,
    sessionSecret: env.SESSION_SECRET!,
    googleClientId: env.GOOGLE_CLIENT_ID,
    devLogin: false,
    secureCookie: true,
  };
}
