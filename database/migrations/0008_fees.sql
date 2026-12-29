ALTER TABLE demo_applications ADD COLUMN fee_bps INTEGER NOT NULL DEFAULT 0 CHECK(fee_bps BETWEEN 0 AND 10000);
ALTER TABLE sandbox_orders ADD COLUMN applied_bps INTEGER NOT NULL DEFAULT 0 CHECK(applied_bps BETWEEN 0 AND 10000);
ALTER TABLE sandbox_orders ADD COLUMN fee_paise INTEGER GENERATED ALWAYS AS (
 CASE WHEN outcome='success' THEN (paise*applied_bps+5000)/10000 ELSE 0 END
) VIRTUAL;
CREATE TABLE sandbox_withdrawals (
 reference TEXT PRIMARY KEY, merchant INTEGER NOT NULL REFERENCES sandbox_keys(merchant),
 paise INTEGER NOT NULL CHECK(paise>0), completed INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
CREATE INDEX withdrawals_by_merchant ON sandbox_withdrawals(merchant);
CREATE INDEX orders_by_payment ON sandbox_orders(merchant,paid);
