CREATE TABLE IF NOT EXISTS demo_merchants (
 id TEXT PRIMARY KEY,
 
 company TEXT NOT NULL, website TEXT NOT NULL, bps INTEGER NOT NULL CHECK(bps BETWEEN 0 AND 10000),
 status TEXT NOT NULL,
 demo INTEGER NOT NULL DEFAULT 1 CHECK(demo=1),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX IF NOT EXISTS idx_merchants_date ON demo_merchants(created_at);


CREATE TABLE IF NOT EXISTS demo_transactions (
 id TEXT PRIMARY KEY,
 merchant_id TEXT NOT NULL REFERENCES demo_merchants(id),
 amount INTEGER NOT NULL CHECK(amount>0), reference TEXT UNIQUE NOT NULL, method TEXT NOT NULL,
 status TEXT NOT NULL,
 demo INTEGER NOT NULL DEFAULT 1 CHECK(demo=1),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX IF NOT EXISTS idx_transactions_date ON demo_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_merchant ON demo_transactions(merchant_id,status,created_at);

CREATE TABLE IF NOT EXISTS demo_settlements (
 id TEXT PRIMARY KEY,
 merchant_id TEXT NOT NULL REFERENCES demo_merchants(id),
 amount INTEGER NOT NULL CHECK(amount>0), reference TEXT UNIQUE NOT NULL,
 status TEXT NOT NULL,
 demo INTEGER NOT NULL DEFAULT 1 CHECK(demo=1),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX IF NOT EXISTS idx_settlements_date ON demo_settlements(created_at);
CREATE INDEX IF NOT EXISTS idx_settlements_merchant ON demo_settlements(merchant_id,status,created_at);

CREATE TABLE IF NOT EXISTS demo_refunds (
 id TEXT PRIMARY KEY,
 merchant_id TEXT NOT NULL REFERENCES demo_merchants(id),
 amount INTEGER NOT NULL CHECK(amount>0), transaction_id TEXT REFERENCES demo_transactions(id),
 status TEXT NOT NULL,
 demo INTEGER NOT NULL DEFAULT 1 CHECK(demo=1),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX IF NOT EXISTS idx_refunds_date ON demo_refunds(created_at);
CREATE INDEX IF NOT EXISTS idx_refunds_merchant ON demo_refunds(merchant_id,status,created_at);

CREATE TABLE IF NOT EXISTS demo_support_tickets (
 id TEXT PRIMARY KEY,
 merchant_id TEXT NOT NULL REFERENCES demo_merchants(id),
 topic TEXT NOT NULL,
 status TEXT NOT NULL,
 demo INTEGER NOT NULL DEFAULT 1 CHECK(demo=1),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX IF NOT EXISTS idx_support_tickets_date ON demo_support_tickets(created_at);
CREATE INDEX IF NOT EXISTS idx_support_tickets_merchant ON demo_support_tickets(merchant_id,status,created_at);