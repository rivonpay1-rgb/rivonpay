ALTER TABLE sandbox_orders ADD COLUMN adjustment INTEGER NOT NULL DEFAULT 0 CHECK(adjustment BETWEEN 0 AND 98 AND adjustment<paise);
ALTER TABLE sandbox_orders ADD COLUMN sandbox_ref TEXT;
ALTER TABLE sandbox_orders ADD COLUMN ttl INTEGER GENERATED ALWAYS AS (CASE WHEN adjustment>0 THEN 600 ELSE 1200 END) VIRTUAL;
CREATE UNIQUE INDEX simulation_reference ON sandbox_orders(sandbox_ref) WHERE sandbox_ref IS NOT NULL;
CREATE INDEX reserved_amount ON sandbox_orders(paise,created) WHERE adjustment>0;
