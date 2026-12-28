ALTER TABLE demo_applications ADD COLUMN login_hash TEXT;
CREATE TABLE IF NOT EXISTS demo_support_contact (
 id INTEGER PRIMARY KEY CHECK(id=1),
 telegram TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
INSERT OR IGNORE INTO demo_support_contact(id,telegram) VALUES(1,'');