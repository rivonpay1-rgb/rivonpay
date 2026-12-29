import { hostedOrigins } from "../../src/config/hosts";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { member, access, type Environment } from "../services/localAdmin";
import { settings } from "../services/team";
import { sign } from "../services/codes";

type C = Context<Environment>;
const root = (c: C) =>
	c.env.STAGE === "demo" ? settings(c).pepper : c.env.LOCAL_ADMIN_HASH;
const hook = (c: C, key: string) => sign(root(c) as string, `webhook:${key}`);
const failure = (error: string) => ({ status: false, error, sandbox: true });
const config = z.discriminatedUnion("action", [
	z.strictObject({ action: z.literal("rotate") }),
	z.strictObject({
		action: z.literal("configure"),
		enabled: z.boolean(),
		url: z
			.url({ protocol: /^https$/ })
			.max(250)
			.refine((v) => !/[?#@]/.test(v)),
	}),
]);
export const integration = new Hono<Environment>();
integration.on(["GET", "POST"], "/integration", async (c) => {
	const db = c.env.DB;
	const id = await member(c);
	const merchant =
		(await access(c)) === "owner"
			? 0
			: id &&
					(await db
						.prepare(
							"SELECT 1 FROM demo_applications WHERE id=? AND status='approved'",
						)
						.bind(id)
						.first())
				? id
				: null;
	if (merchant === null || !root(c))
		return c.json(
			failure("Sign in with an approved account to manage sandbox keys."),
			403,
		);
	let secret: string | undefined;
	if (c.req.method === "POST") {
		const parsed = config.safeParse(await c.req.json().catch(() => null));
		if (!parsed.success)
			return c.json(
				failure(
					"Use a plain HTTPS endpoint without credentials, query or fragment.",
				),
				400,
			);
		const a = parsed.data;
		if (a.action === "rotate") {
			secret = crypto.randomUUID() + crypto.randomUUID();
			const key = `rp_test_${crypto.randomUUID()}`;
			await db
				.prepare(
					"INSERT INTO sandbox_keys(merchant,api_key,secret_hash) VALUES(?,?,?) ON CONFLICT(merchant) DO UPDATE SET api_key=excluded.api_key,secret_hash=excluded.secret_hash",
				)
				.bind(merchant, key, await sign(secret, key))
				.run();
		} else
			await db
				.prepare(
					"UPDATE sandbox_keys SET enabled=?,hook_url=? WHERE merchant=?",
				)
				.bind(Number(a.enabled), a.url, merchant)
				.run();
	}
	const keys = await db
		.prepare(
			"SELECT api_key,enabled,hook_url FROM sandbox_keys WHERE merchant=?",
		)
		.bind(merchant)
		.first<{ api_key: string }>();
	const events = (
		await db
			.prepare(
				"SELECT body,signature FROM sandbox_events WHERE merchant=? ORDER BY created DESC,rowid DESC LIMIT 10",
			)
			.bind(merchant)
			.all()
	).results;
	return c.json({
		keys,
		secret,
		events,
		webhook_secret: keys ? await hook(c, keys.api_key) : undefined,
	});
});

const ref = z.string().regex(/^[A-Za-z0-9_-]{3,20}$/);
const field = z.string().trim().min(1).max(80);
const create = z.strictObject({
	order_no: ref,
	amount: z
		.string()
		.regex(/^(0|[1-9][0-9]{0,5})(\.[0-9]{1,2})?$/)
		.transform((v) => Math.round(Number(v) * 100))
		.pipe(z.number().int().min(1).max(10000000)),
	customer_name: field,
	customer_email: z.email().max(254).optional(),
	customer_mobile: z
		.string()
		.regex(/^\+?\d{7,15}$/)
		.optional(),
	udf_1: field.optional(),
	udf_2: field.optional(),
	udf_3: field.optional(),
});
const check = z.union([
	z.strictObject({ order_id: z.uuid() }),
	z.strictObject({ order_no: ref }),
]);
type Order = {
	order_id: string;
	order_no: string;
	paise: number;
	outcome: string;
	created: number;
	paid: number | null;
	applied_bps: number;
	fee_paise: number;
	merchant: number;
};
function detail(row: Order) {
	const amount = (row.paise / 100).toFixed(2);
	return {
		gateway: "RivonPay Sandbox",
		currency: "INR",
		order_no: row.order_no,
		order_id: row.order_id,
		trans_number: row.order_id,
		amount,
		requested_amount: amount,
		status:
			row.outcome === "pending" && row.created + 1200 <= Date.now() / 1000
				? "expired"
				: row.outcome,
		fee_percent: (row.applied_bps / 100).toFixed(2),
		fee: (row.fee_paise / 100).toFixed(2),
		net_amount:
			row.outcome === "success"
				? ((row.paise - row.fee_paise) / 100).toFixed(2)
				: "0.00",
		bank_ref: null,
		paid_at: row.paid ? new Date(row.paid * 1000).toISOString() : null,
		created_at: new Date(row.created * 1000).toISOString(),
	};
}
export const orders = new Hono<Environment>();
orders.use("*", async (c, next) => {
	c.header("Cache-Control", "no-store");
	const url = new URL(c.req.url);
	if (c.env.STAGE === "demo") {
		if (
			!hostedOrigins.includes(url.origin) ||
			!c.env.TEAM_AUTH ||
			!c.env.TEAM_LIMIT
		)
			return c.json(failure("Unavailable"), 503);
		if (
			!(
				await c.env.TEAM_LIMIT.limit({
					key: `orders:${c.req.header("CF-Connecting-IP")}`,
				})
			).success
		)
			return c.json(failure("Try later"), 429);
	} else if (
		c.env.STAGE !== "development" ||
		!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
	)
		return c.json(failure("Unavailable"), 404);
	if (
		c.req.method === "POST" &&
		(!/^application\/json(?:;|$)/i.test(c.req.header("content-type") ?? "") ||
			Number(c.req.header("content-length") ?? 0) > 4096)
	)
		return c.json(failure("Send a small JSON object"), 400);
	await next();
});
orders.post("/order/:action", async (c) => {
	const key = c.req.header("X-Api-Key"),
		secret = c.req.header("X-Api-Secret"),
		db = c.env.DB;
	const account =
		key && secret
			? await db
					.prepare(
						"SELECT merchant FROM sandbox_keys WHERE api_key=? AND secret_hash=?",
					)
					.bind(key, await sign(secret, key))
					.first<{ merchant: number }>()
			: null;
	if (!account || !root(c))
		return c.json(failure("Invalid sandbox credentials"), 401);
	const m = account.merchant,
		body = await c.req.json().catch(() => null);
	if (c.req.param("action") === "check") {
		const q = check.safeParse(body);
		if (!q.success) return c.json(failure("Provide order_no or order_id"), 400);
		const row = await db
			.prepare(
				"SELECT * FROM sandbox_orders WHERE merchant=? AND (order_id=? OR order_no=?)",
			)
			.bind(
				m,
				"order_id" in q.data ? q.data.order_id : null,
				"order_no" in q.data ? q.data.order_no : null,
			)
			.first<Order>();
		return row
			? c.json({ status: true, sandbox: true, data: detail(row) })
			: c.json(failure("Order not found"), 404);
	}
	const p = create.safeParse(body);
	if (!p.success || c.req.param("action") !== "create")
		return c.json(failure("Invalid sandbox order"), 400);
	const a = p.data,
		id = crypto.randomUUID();
	const tag = (v?: string) =>
		v ? sign(root(c) as string, `customer:${m}:${v.toLowerCase()}`) : null;
	const email = await tag(a.customer_email),
		customer = await tag(a.udf_1);
	const row = await db
		.prepare(`INSERT OR IGNORE INTO sandbox_orders(order_id,merchant,order_no,paise,email_tag,customer_tag)
 SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM sandbox_orders WHERE merchant=? AND created>unixepoch()-1200 AND outcome='pending' AND email_tag=?)<3
 AND (SELECT count(*) FROM sandbox_orders WHERE merchant=? AND created>unixepoch()-1200 AND outcome='pending' AND customer_tag=?)<3 RETURNING *`)
		.bind(id, m, a.order_no, a.amount, email, customer, m, email, m, customer)
		.first<Order>();
	if (!row) {
		if (
			await db
				.prepare("SELECT 1 FROM sandbox_orders WHERE merchant=? AND order_no=?")
				.bind(m, a.order_no)
				.first()
		)
			return c.json(failure("Duplicate order_no"), 409);
		return c.json(failure("Three pending orders for this customer"), 429);
	}
	const page = `${new URL(c.req.url).origin}/pay/${id}`;
	return c.json({
		status: true,
		sandbox: true,
		data: {
			...detail(row),
			payment_page: page,
			qr_url: `${page}?qr=1`,
			upi_link: null,
			expires_in_minutes: 20,
		},
	});
});

orders.on(["GET", "POST"], "/checkout/:id", async (c) => {
	const id = c.req.param("id"),
		db = c.env.DB;
	const row = await db
		.prepare("SELECT * FROM sandbox_orders WHERE order_id=?")
		.bind(id)
		.first<Order>();
	if (!row) return c.json(failure("Unknown checkout"), 404);
	if (c.req.method === "GET")
		return c.json({ amount: detail(row).amount, status: detail(row).status });
	if (c.req.header("origin") !== new URL(c.req.url).origin)
		return c.json(failure("Invalid origin"), 403);
	const p = z
		.strictObject({ result: z.enum(["success", "failed", "extra"]) })
		.safeParse(await c.req.json().catch(() => null));
	if (!p.success) return c.json(failure("Invalid simulation"), 400);
	const result = p.data.result;
	const key = await db
		.prepare("SELECT api_key,enabled FROM sandbox_keys WHERE merchant=?")
		.bind(row.merchant)
		.first<{ api_key: string; enabled: number }>();
	const update = db
		.prepare(
			"UPDATE sandbox_orders SET applied_bps=CASE WHEN ?='success' THEN coalesce((SELECT fee_bps FROM demo_applications WHERE id=sandbox_orders.merchant),0) ELSE 0 END,outcome=?,paid=CASE WHEN ?='failed' THEN NULL ELSE unixepoch() END WHERE order_id=? AND created>unixepoch()-1200 AND (outcome='pending' OR (outcome='failed' AND ?='success')) RETURNING *",
		)
		.bind(result, result, result, id, result);
	let changed: Order | null;
	if (key?.enabled) {
		const event = crypto.randomUUID();
		const body = JSON.stringify({
			event_id: event,
			event: `payment.${result}`,
			sandbox: true,
			order_id: id,
			order_no: row.order_no,
			amount: detail(row).amount,
			currency: "INR",
			status: result,
		});
		const signature = await sign(await hook(c, key.api_key), body);
		const [saved] = await db.batch<Order>([
			update,
			db
				.prepare(
					"INSERT INTO sandbox_events(id,merchant,body,signature) SELECT ?,?,?,? WHERE changes()=1",
				)
				.bind(event, row.merchant, body, signature),
		]);
		changed = saved.results[0];
	} else changed = await update.first<Order>();
	if (!changed)
		return c.json(failure("Order expired or already simulated"), 409);
	return c.json({ amount: detail(changed).amount, status: result });
});
