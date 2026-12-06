-- Course ratings and comments. Visitors sign in with just an email address: a one-time 6-digit code is emailed
-- (no registration, no password). Apply this migration BEFORE deploying the code that uses it.

-- Anyone who has ever verified an email. Created automatically on first successful verification.
CREATE TABLE reviewers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,            -- lower-case, never shown publicly
  display_name  TEXT,                            -- last name used, to prefill the form
  blocked       INTEGER NOT NULL DEFAULT 0,      -- set by an admin: blocked people cannot sign in or post
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);

-- One active code per email. Only a keyed hash of the code is stored.
CREATE TABLE reviewer_otps (
  email      TEXT PRIMARY KEY,
  code_hash  TEXT NOT NULL,
  expires_at TEXT NOT NULL,                      -- ISO-8601
  attempts   INTEGER NOT NULL DEFAULT 0,         -- wrong guesses; the code dies after 5
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Reviewer sessions. Only the SHA-256 of the cookie token is stored.
CREATE TABLE reviewer_sessions (
  id_hash     TEXT PRIMARY KEY,
  reviewer_id INTEGER NOT NULL REFERENCES reviewers(id) ON DELETE CASCADE,
  expires_at  TEXT NOT NULL
);
CREATE INDEX idx_reviewer_sessions_reviewer ON reviewer_sessions (reviewer_id);

CREATE TABLE course_reviews (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id    INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  reviewer_id  INTEGER NOT NULL REFERENCES reviewers(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  rating       INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment      TEXT,
  status       TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','hidden')),
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  UNIQUE (course_id, reviewer_id)                -- one review per person per course (editable)
);
CREATE INDEX idx_reviews_course ON course_reviews (course_id, status, created_at DESC);
