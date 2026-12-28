INSERT OR IGNORE INTO demo_merchants(id,company,website,bps,status) VALUES
('M1','Fern Studio','fern.example',145,'active'),
('M2','Moon Loom','moon.example',120,'active'),
('M3','Dune Books','dune.example',110,'inactive');

WITH RECURSIVE seq(n) AS (SELECT 0 UNION ALL SELECT n+1 FROM seq WHERE n<479)
INSERT OR IGNORE INTO demo_transactions(id,merchant_id,amount,reference,method,status,created_at)
SELECT 'RP-'||(1042+n), CASE WHEN n%3=1 THEN 'M2' ELSE 'M1' END,
CASE WHEN n=0 THEN 245000 ELSE 15000+(n*78197)%315000 END,
'REF-'||(71000+n),'Simulated',
CASE WHEN n%7=3 THEN 'failed' WHEN n%9=2 THEN 'pending' ELSE 'successful' END,
datetime('now','-'||(n*90)||' minutes') FROM seq;

INSERT OR IGNORE INTO demo_settlements(id,merchant_id,amount,reference,status,created_at)
SELECT 'ST-'||merchant_id||'-'||substr(created_at,1,10),merchant_id,sum(amount),'BATCH-'||merchant_id||substr(created_at,1,10),
CASE WHEN date(created_at)>=date('now','-1 day') THEN 'pending' ELSE 'settled' END,max(created_at)
FROM demo_transactions WHERE status='successful' GROUP BY merchant_id,date(created_at);

INSERT OR IGNORE INTO demo_refunds(id,merchant_id,amount,transaction_id,status,created_at)
SELECT 'RF-'||id,merchant_id,amount,id,CASE WHEN id='RP-1042' THEN 'pending' ELSE 'completed' END,created_at
FROM demo_transactions WHERE status='successful' AND (id='RP-1042' OR CAST(substr(id,4) AS INTEGER)%23=0);
INSERT OR IGNORE INTO demo_support_tickets(id,merchant_id,topic,status) VALUES ('T1','M1','Reading reports','open');