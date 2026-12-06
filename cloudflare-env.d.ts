interface CloudflareEnv {
  DB: D1Database; ASSETS: Fetcher;
  AUTH_SECRET: string;          // encrypts TOTP secrets + keys IP hashing (Worker secret)
  AUTH_PEPPER: string;          // mixed into password hashes (Worker secret)
  TURNSTILE_SECRET: string;     // Worker secret
  TURNSTILE_SITE_KEY: string;   // public, read at runtime
  SITE_URL?: string;            // public https address of the site, e.g. https://example.org (sitemap, canonical base)
  TURNSTILE_VERIFY_URL?: string; // development/test only: points the verifier at a mock server
  RESEND_API_URL?: string;      // development/test only: points the email sender at a mock server
  RESEND_API_KEY: string;       // Resend API key, configured as a Worker secret
  EMAIL_FROM: string;           // verified sender, e.g. Spectra CC <noreply@spectracc.sbs>
}