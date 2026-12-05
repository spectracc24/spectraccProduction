interface CloudflareEnv {
  DB: D1Database; ASSETS: Fetcher;
  AUTH_SECRET: string;          // encrypts TOTP secrets + keys IP hashing (Worker secret)
  AUTH_PEPPER: string;          // mixed into password hashes (Worker secret)
  TURNSTILE_SECRET: string;     // Worker secret
  TURNSTILE_SITE_KEY: string;   // public, read at runtime
  RESEND_API_KEY: string;       // Resend API key (Worker secret)
  EMAIL_FROM: string;           // verified sender, e.g. Spectra CC <mail@spectracc.sbs>
  SITE_URL?: string;            // public https address of the site (sitemap, canonical base, reset-link origin)
  TURNSTILE_VERIFY_URL?: string; // development/test only: points the verifier at a mock server
}
