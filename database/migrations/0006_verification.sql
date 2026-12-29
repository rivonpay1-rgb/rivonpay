ALTER TABLE demo_applications ADD COLUMN email_verified_at TEXT;
CREATE TABLE registration_codes (
 email TEXT PRIMARY KEY, challenge TEXT UNIQUE NOT NULL, digest TEXT NOT NULL,
 sent INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
 window_start INTEGER NOT NULL, sends INTEGER NOT NULL
) STRICT;
CREATE TABLE sandbox_keys (
 merchant INTEGER PRIMARY KEY, api_key TEXT UNIQUE NOT NULL, secret_hash TEXT NOT NULL,
 hook_url TEXT NOT NULL DEFAULT '', enabled INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE sandbox_orders (
 order_id TEXT PRIMARY KEY, merchant INTEGER NOT NULL REFERENCES sandbox_keys(merchant),
 order_no TEXT NOT NULL, paise INTEGER NOT NULL, email_tag TEXT, customer_tag TEXT,
 created INTEGER NOT NULL DEFAULT (unixepoch()), outcome TEXT NOT NULL DEFAULT 'pending',
 paid INTEGER, UNIQUE(merchant,order_no)
) STRICT;
CREATE INDEX sandbox_recent ON sandbox_orders(merchant,created);
CREATE TABLE sandbox_events (
 id TEXT PRIMARY KEY, merchant INTEGER NOT NULL, body TEXT NOT NULL, signature TEXT NOT NULL,
 created INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
CREATE INDEX sandbox_history ON sandbox_events(merchant,created);