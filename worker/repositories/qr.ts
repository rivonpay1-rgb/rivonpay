// Reserve even completed amounts for the full window. Allocation and insert share one write.
export const reserveOrder = (db: D1Database) =>
	db.prepare(`
WITH RECURSIVE offsets(n) AS (SELECT 0 UNION ALL SELECT n+1 FROM offsets WHERE n<98),
slot AS (SELECT n FROM offsets WHERE (n>0)=?1 AND ?2+n<=10000000
AND (n=0 OR NOT EXISTS(SELECT 1 FROM sandbox_orders WHERE adjustment>0 AND paise=?2+n AND created>unixepoch()-600))
ORDER BY random() LIMIT 1)
INSERT OR IGNORE INTO sandbox_orders(order_id,merchant,order_no,paise,email_tag,customer_tag,adjustment)
SELECT ?3,?4,?5,?2+n,?6,?7,n FROM slot
WHERE (SELECT count(*) FROM sandbox_orders WHERE merchant=?4 AND created>unixepoch()-ttl AND outcome='pending' AND email_tag=?6)<3
AND (SELECT count(*) FROM sandbox_orders WHERE merchant=?4 AND created>unixepoch()-ttl AND outcome='pending' AND customer_tag=?7)<3 RETURNING *`);

type Receipt = {
	merchant: number;
	order_id: string;
	paise: number;
	received: number;
	reference: string;
	status: string;
};
export function reconcile(
	db: D1Database,
	id: string,
	result: "success" | "failed" | "extra",
	receipt: Receipt | null,
) {
	return db
		.prepare(`UPDATE OR IGNORE sandbox_orders SET
applied_bps=CASE WHEN ?1='success' THEN coalesce((SELECT fee_bps FROM demo_applications WHERE id=sandbox_orders.merchant),0) ELSE 0 END,
outcome=?1,paid=CASE WHEN ?1='failed' THEN NULL ELSE unixepoch() END,
sandbox_ref=CASE WHEN adjustment>0 AND ?1='success' THEN ?2 END
WHERE order_id=?3 AND created>unixepoch()-ttl AND (outcome='pending' OR (outcome='failed' AND ?1='success'))
AND (adjustment=0 OR ?1!='success' OR
(?2 LIKE 'SIM-_%' AND merchant=?4 AND order_id=?5 AND paise=?6 AND ?7 BETWEEN created AND unixepoch() AND ?8='success'))
RETURNING *`)
		.bind(
			result,
			receipt?.reference ?? null,
			id,
			receipt?.merchant ?? null,
			receipt?.order_id ?? null,
			receipt?.paise ?? null,
			receipt?.received ?? null,
			receipt?.status ?? null,
		);
}
