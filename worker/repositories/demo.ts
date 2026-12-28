import type { Filters } from "../validation/query";
type Kind = "transactions" | "settlements" | "refunds";
type Range = Pick<Filters, "from" | "to">;
export interface Repository {
	list(kind: Kind, f: Filters): Promise<{ data: unknown[]; total: number }>;
	detail(id: string): Promise<unknown>;
	overview(f: Range): Promise<object>;
	merchants(f: Filters): Promise<{ data: unknown[]; total: number }>;
}
export function repository(db: D1Database, admin: boolean): Repository {
	function scope(f: Range) {
		const where = ["t.demo=1"],
			values: string[] = [];
		if (!admin) {
			where.push("t.merchant_id=?");
			values.push("M1");
		}
		if (f.from) {
			where.push("t.created_at>=?");
			values.push(f.from);
		}
		if (f.to) {
			where.push("t.created_at<=?");
			values.push(`${f.to} 23:59:59`);
		}
		return { where, values };
	}
	async function page(
		sql: string,
		count: string,
		values: string[],
		f: Filters,
	) {
		const [rows, total] = await db.batch<Record<string, unknown>>([
			db
				.prepare(`${sql} LIMIT ? OFFSET ?`)
				.bind(...values, f.limit, (f.page - 1) * f.limit),
			db.prepare(count).bind(...values),
		]);
		return { data: rows.results, total: Number(total.results[0].n) };
	}
	return {
		async list(kind, f) {
			const { where, values } = scope(f);
			if (f.status) {
				where.push("t.status=?");
				values.push(f.status);
			}
			if (f.q) {
				where.push(
					"(instr(lower(t.id),lower(?)) OR instr(lower(t.reference),lower(?)))",
				);
				values.push(f.q, f.q);
			}
			const suffix = ` FROM demo_${kind} t WHERE ${where.join(" AND ")}`;
			return page(
				"SELECT t.id,t.created_at,t.merchant_id,t.amount,t.status," +
					(kind === "refunds" ? "t.transaction_id" : "t.reference") +
					(kind === "transactions" ? ",t.method" : "") +
					suffix +
					" ORDER BY t.created_at DESC,t.id",
				`SELECT count(*) n${suffix}`,
				values,
				f,
			);
		},
		detail(id) {
			return db
				.prepare(
					"SELECT id,merchant_id,created_at,amount,status,reference,method FROM demo_transactions WHERE merchant_id='M1' AND id=?",
				)
				.bind(id)
				.first();
		},
		merchants(f) {
			return page(
				"SELECT m.id,m.company,m.website,m.status,m.bps,count(t.id) count,coalesce(sum(t.amount),0) amount FROM demo_merchants m LEFT JOIN demo_transactions t ON m.id=t.merchant_id GROUP BY m.id ORDER BY m.id",
				"SELECT count(*) n FROM demo_merchants",
				[],
				f,
			);
		},
		async overview(f) {
			const { where, values } = scope(f);
			const clause = ` WHERE ${where.join(" AND ")}`;
			const statement = (sql: string, end = "") =>
				db.prepare(sql + clause + end).bind(...values);
			const [tx, st, trend, stores] = await db.batch<Record<string, unknown>>([
				statement(`SELECT coalesce(sum(CASE WHEN t.status='successful' THEN amount ELSE 0 END),0) collections,
count(*) FILTER(WHERE t.status='successful') successful,count(*) FILTER(WHERE t.status='failed') failed,count(*) FILTER(WHERE t.status='pending') pending,
coalesce(sum(CASE WHEN t.status='successful' THEN (amount*bps+5000)/10000 ELSE 0 END),0) revenue
FROM demo_transactions t JOIN demo_merchants m ON t.merchant_id=m.id`),
				statement(
					"SELECT coalesce(sum(amount) FILTER(WHERE status='settled'),0) settled,coalesce(sum(amount) FILTER(WHERE status='pending'),0) waiting FROM demo_settlements t",
				),
				statement(
					"SELECT date(created_at) day,sum(amount) volume,sum(status='successful') successful,sum(status='failed') failed,sum(status='pending') pending FROM demo_transactions t",
					" GROUP BY day ORDER BY day DESC LIMIT 366",
				),
				db.prepare(
					"SELECT count(*) merchants,count(*) FILTER(WHERE status='active') active FROM demo_merchants",
				),
			]);
			const { revenue, ...rest } = tx.results[0];
			return {
				...rest,
				...st.results[0],
				trend: trend.results.reverse(),
				...(admin ? { revenue, ...stores.results[0] } : {}),
			};
		},
	};
}
