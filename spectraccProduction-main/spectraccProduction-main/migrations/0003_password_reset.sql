-- One-time password reset tokens. Only token hashes are stored; raw tokens are emailed once.
CREATE TABLE password_reset_tokens (
  id_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_password_reset_user ON password_reset_tokens(user_id, expires_at);
