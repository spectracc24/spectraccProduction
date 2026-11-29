-- Auth hardening: replay protection for TOTP, recovery codes, two-stage sessions, generic rate limiter, audit log.
ALTER TABLE admin_users ADD COLUMN totp_last_step INTEGER NOT NULL DEFAULT 0;   -- last accepted 30-second step (blocks code replay)
ALTER TABLE admin_users ADD COLUMN recovery_codes TEXT NOT NULL DEFAULT '[]';   -- JSON list of SHA-256 hashes; each code works once

ALTER TABLE sessions ADD COLUMN stage TEXT NOT NULL DEFAULT 'full';             -- 'mfa' = password ok, waiting for 2FA; 'full' = signed in
ALTER TABLE sessions ADD COLUMN mfa_attempts INTEGER NOT NULL DEFAULT 0;

DROP TABLE login_attempts;
CREATE TABLE rate_limits (
  key     TEXT NOT NULL,           -- 'ip:<hash>' or 'acct:<hash>'
  window  TEXT NOT NULL,
  count   INTEGER NOT NULL DEFAULT 1,
  expires INTEGER NOT NULL,        -- unix seconds, for cleanup
  PRIMARY KEY (key, window)
);

CREATE TABLE audit_log (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      TEXT NOT NULL DEFAULT (datetime('now')),
  user_id INTEGER,
  action  TEXT NOT NULL,           -- login_ok, login_fail, mfa_fail, logout, ...
  detail  TEXT,
  ip_hash TEXT
);
