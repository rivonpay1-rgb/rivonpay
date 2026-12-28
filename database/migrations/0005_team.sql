ALTER TABLE demo_applications ADD COLUMN website TEXT;
ALTER TABLE demo_applications ADD COLUMN terms_version TEXT;
ALTER TABLE demo_applications ADD COLUMN accepted_at TEXT;
CREATE TABLE IF NOT EXISTS demo_sessions (
 token_hash TEXT PRIMARY KEY,
 principal TEXT NOT NULL UNIQUE,
 grant_id TEXT,
 member_id INTEGER REFERENCES demo_applications(id) ON DELETE CASCADE,
 expires INTEGER NOT NULL
) STRICT;