-- Spectra CC CMS: D1 schema (SQLite).
-- Free-plan notes: list-like data (files, links, tags, deliverables, blocks) is stored as JSON
-- columns on the parent row, so one page view needs 1 query and one save writes 1 row.
-- publish_state: 'draft' rows are never returned by public queries.
-- display_status: 'soon' shows a "Coming soon" badge (same meaning as status:'soon' in the old site).
-- Interactive Map is intentionally NOT part of this schema (Section J ignored by the owner).

PRAGMA foreign_keys = ON;

-- ---------- Site ----------
CREATE TABLE site_settings (
  key   TEXT PRIMARY KEY,          -- contact.email, contact.phone, contact.address, contact.website, region, meta.title, meta.description ...
  value TEXT NOT NULL
);

CREATE TABLE page_status (
  page   TEXT PRIMARY KEY,         -- team, case-studies, projects, publications, courses
  status TEXT NOT NULL CHECK (status IN ('live','soon','hidden'))
);

CREATE TABLE social_links (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  platform    TEXT NOT NULL,
  label       TEXT NOT NULL,
  handle      TEXT,
  url         TEXT,
  description TEXT,
  cta         TEXT,
  featured    INTEGER NOT NULL DEFAULT 0,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- Per-module list/team display options (the useful subset of settings.js), JSON per module.
CREATE TABLE display_settings (
  module TEXT PRIMARY KEY,         -- publications, projects, cases, team
  config TEXT NOT NULL
);

-- ---------- Team ----------
CREATE TABLE disciplines (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE team_members (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  slug           TEXT NOT NULL UNIQUE,
  grp            TEXT NOT NULL CHECK (grp IN ('management','expert')),
  name           TEXT NOT NULL,
  role           TEXT,
  photo_key      TEXT,             -- public image URL (legacy column name)
  bio            TEXT,             -- paragraphs separated by blank line
  education      TEXT NOT NULL DEFAULT '[]',
  experience     TEXT NOT NULL DEFAULT '[]',
  tags           TEXT NOT NULL DEFAULT '[]',
  email          TEXT,
  linkedin       TEXT,
  website        TEXT,
  orcid          TEXT,
  scholar        TEXT,
  researchgate   TEXT,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  publish_state  TEXT NOT NULL DEFAULT 'draft' CHECK (publish_state IN ('draft','published')),
  is_placeholder INTEGER NOT NULL DEFAULT 0,
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_team_public ON team_members (publish_state, grp, sort_order);

CREATE TABLE member_disciplines (
  member_id     INTEGER NOT NULL REFERENCES team_members(id) ON DELETE CASCADE,
  discipline_id INTEGER NOT NULL REFERENCES disciplines(id) ON DELETE CASCADE,
  PRIMARY KEY (member_id, discipline_id)
);
CREATE INDEX idx_md_discipline ON member_disciplines (discipline_id);

-- ---------- Showcase: Projects ----------
CREATE TABLE projects (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  legacy_id      TEXT NOT NULL UNIQUE,   -- old id, used for #hash redirects
  slug           TEXT NOT NULL UNIQUE,
  title          TEXT NOT NULL,
  pillar         TEXT NOT NULL,          -- Technical support | Applied studies | Training
  area           TEXT,
  client         TEXT,
  location       TEXT,
  year           TEXT,
  summary        TEXT,
  deliverables   TEXT NOT NULL DEFAULT '[]',
  tags           TEXT NOT NULL DEFAULT '[]',
  image_key      TEXT,
  caption        TEXT,
  feature        TEXT,                   -- JSON {kind:'lc'|'carbon'|'grid', seed:n}
  feature_visible INTEGER NOT NULL DEFAULT 1,
  files          TEXT NOT NULL DEFAULT '[]',  -- [{label,url|key,format,size}]
  links          TEXT NOT NULL DEFAULT '[]',  -- [{label,url}]
  blocks         TEXT NOT NULL DEFAULT '[]',  -- flexible block content for the detail page
  display_status TEXT CHECK (display_status IN ('soon')),
  is_sample      INTEGER NOT NULL DEFAULT 0,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  publish_state  TEXT NOT NULL DEFAULT 'draft' CHECK (publish_state IN ('draft','published')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_projects_public ON projects (publish_state, sort_order);

-- ---------- Showcase: Case studies ----------
CREATE TABLE case_studies (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  legacy_id      TEXT NOT NULL UNIQUE,
  slug           TEXT NOT NULL UNIQUE,
  title          TEXT NOT NULL,
  pillar         TEXT NOT NULL,
  client         TEXT,
  period         TEXT,
  context        TEXT NOT NULL,          -- initial situation / problem (also the short summary)
  approach       TEXT NOT NULL DEFAULT '[]',  -- JSON list of steps
  outcome        TEXT NOT NULL,          -- what the partner gained
  tags           TEXT NOT NULL DEFAULT '[]',
  image_key      TEXT,
  caption        TEXT,
  feature        TEXT,                   -- {kind:'compare',seed,labels} or {kind:'lc'|'carbon'|'grid',seed}
  feature_visible INTEGER NOT NULL DEFAULT 1,
  files          TEXT NOT NULL DEFAULT '[]',
  links          TEXT NOT NULL DEFAULT '[]',
  blocks         TEXT NOT NULL DEFAULT '[]',  -- complements context/approach/outcome, does not replace them
  display_status TEXT CHECK (display_status IN ('soon')),
  is_sample      INTEGER NOT NULL DEFAULT 0,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  publish_state  TEXT NOT NULL DEFAULT 'draft' CHECK (publish_state IN ('draft','published')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_cases_public ON case_studies (publish_state, sort_order);

-- ---------- Publications ----------
CREATE TABLE publications (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  legacy_id      TEXT NOT NULL UNIQUE,
  slug           TEXT NOT NULL UNIQUE,
  title          TEXT NOT NULL,
  type           TEXT NOT NULL,          -- Research article, Guideline, Institutional report, ...
  date           TEXT,                   -- YYYY-MM-DD | YYYY-MM | YYYY
  authors        TEXT,
  summary        TEXT,
  blocks         TEXT NOT NULL DEFAULT '[]',  -- headings, paragraphs, lists, images, galleries, quotes, tables, references
  citation       TEXT,
  tags           TEXT NOT NULL DEFAULT '[]',
  image_key      TEXT,
  feature        TEXT,
  feature_visible INTEGER NOT NULL DEFAULT 1,
  files          TEXT NOT NULL DEFAULT '[]',
  links          TEXT NOT NULL DEFAULT '[]',
  featured       INTEGER NOT NULL DEFAULT 0,
  display_status TEXT CHECK (display_status IN ('soon')),
  is_sample      INTEGER NOT NULL DEFAULT 0,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  publish_state  TEXT NOT NULL DEFAULT 'draft' CHECK (publish_state IN ('draft','published')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_pubs_public ON publications (publish_state, date DESC);

-- ---------- Courses (structured catalog / external directory; no LMS, no payments) ----------
CREATE TABLE courses (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  slug              TEXT NOT NULL UNIQUE,      -- = old id, so #course-detail/<id> maps 1:1
  title             TEXT NOT NULL,
  category          TEXT NOT NULL,
  access_type       TEXT NOT NULL CHECK (access_type IN ('free','paid')),
  format            TEXT,
  level             TEXT,
  duration          TEXT,
  summary           TEXT,
  description       TEXT,
  learning_outcomes TEXT NOT NULL DEFAULT '[]',
  audience          TEXT,
  provider          TEXT,
  price             TEXT,
  visitors_manual   INTEGER NOT NULL DEFAULT 0, -- manually maintained display counter, NOT analytics
  buyers_manual     INTEGER NOT NULL DEFAULT 0, -- manually maintained display counter, NOT analytics
  access_url        TEXT,
  image_key         TEXT,
  sort_order        INTEGER NOT NULL DEFAULT 0,
  publish_state     TEXT NOT NULL DEFAULT 'draft' CHECK (publish_state IN ('draft','published')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_courses_public ON courses (publish_state, sort_order);

-- ---------- Legacy media registry (retained for schema compatibility; URL media is used) ----------
CREATE TABLE media (
  key        TEXT PRIMARY KEY,     -- legacy media identifier (unused by URL-media version)
  kind       TEXT NOT NULL CHECK (kind IN ('image','file')),
  mime       TEXT,
  bytes      INTEGER,
  alt        TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Admin auth ----------
CREATE TABLE admin_users (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  totp_secret_enc TEXT,            -- encrypted with a Worker secret; never stored in plain text
  totp_enabled    INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  id_hash    TEXT PRIMARY KEY,     -- SHA-256 of the session token
  user_id    INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_sessions_exp ON sessions (expires_at);

CREATE TABLE login_attempts (
  ip_hash    TEXT NOT NULL,
  window     TEXT NOT NULL,        -- e.g. 2026-11-26T12:05 (5-minute bucket)
  attempts   INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (ip_hash, window)
);
