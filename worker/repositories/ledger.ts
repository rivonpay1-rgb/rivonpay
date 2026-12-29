export async function ledger(
	db: D1Database,
	id: number,
	page: number,
	view: string,
) {
	const day = Math.floor((Date.now() / 1000 + 19800) / 86400) * 86400 - 19800;
	const totals = await db
		.prepare(`SELECT
 coalesce(sum(CASE WHEN paid>=? THEN paise ELSE 0 END),0) today,
 coalesce(sum(CASE WHEN paid>=? AND paid<? THEN paise ELSE 0 END),0) yesterday,
 coalesce(sum(CASE WHEN paid>=? THEN paise ELSE 0 END),0) week,
 coalesce(sum(paise),0) gross, coalesce(sum(fee_paise),0) fees,
 (SELECT coalesce(sum(paise),0) FROM sandbox_withdrawals WHERE merchant=?) withdrawn,
 (SELECT count(*) FROM sandbox_orders WHERE merchant=?) total,
 (SELECT coalesce(sum(paise),0) FROM sandbox_orders WHERE merchant=? AND outcome='extra') held,
 coalesce((SELECT fee_bps FROM demo_applications WHERE id=?),0) rate
 FROM sandbox_orders WHERE merchant=? AND outcome='success' AND paid IS NOT NULL`)
		.bind(day, day - 86400, day, day - 6 * 86400, id, id, id, id, id)
		.first<Record<string, number>>();
	if (!totals) throw Error("Missing totals");
	if (view === "reports" || view === "settlements") {
		const reports = view === "reports";
		const summary = reports
			? "SELECT date(paid+19800,'unixepoch') day,count(*) payments,sum(paise) gross,sum(fee_paise) fees FROM sandbox_orders WHERE merchant=? AND outcome='success' AND paid IS NOT NULL GROUP BY day ORDER BY day DESC"
			: "SELECT reference,completed,paise FROM sandbox_withdrawals WHERE merchant=? ORDER BY completed DESC,rowid DESC";
		const items = (
			await db
				.prepare(`${summary} LIMIT 21 OFFSET ?`)
				.bind(id, (page - 1) * 20)
				.all()
		).results;
		return {
			...totals,
			available: totals.gross - totals.fees - totals.withdrawn,
			items: items.slice(0, 20),
			more: items.length > 20,
		};
	}
	const rows = await db
		.prepare(`SELECT order_no,order_id,created,paid,paise,applied_bps,fee_paise,
 CASE WHEN (outcome='pending' OR (adjustment>0 AND outcome='failed')) AND created<=unixepoch()-ttl THEN 'expired' ELSE outcome END status
 FROM sandbox_orders WHERE merchant=? ORDER BY created DESC,rowid DESC LIMIT 20 OFFSET ?`)
		.bind(id, (page - 1) * 20)
		.all();
	return {
		...totals,
		available: totals.gross - totals.fees - totals.withdrawn,
		rows: rows.results,
	};
}
