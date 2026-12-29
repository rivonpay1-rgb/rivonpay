import { orders } from "./routes/orders";
import { checkout } from "./routes/checkout";
import { createLocalRoutes } from "./routes/local";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { repository } from "./repositories/demo";
import { features } from "./providers/payment";
import { id, merchants, query, summary } from "./validation/query";
import { validFilters } from "./services/filters";
const app = new Hono<{ Bindings: { DB: D1Database; STAGE: string } }>();
app.use("*", secureHeaders());
app.route("/api/v1", orders);
app.route("/api/local", createLocalRoutes());
const failure = (error: string) => ({ demo: true, data: null, error });
app.onError((_, c) => c.json(failure("Sandbox unavailable"), 500));
app.notFound((c) => c.json(failure("Not found"), 404));
app.get("/api/demo/checkout", (c) => {
	const input = checkout.safeParse(c.req.query());
	if (!input.success) return c.json(failure("Invalid demo checkout"), 400);
	const data = input.data;
	return c.json({
		demo: true,
		data: {
			...data,
			currency: "INR",
			path:
				"/checkout?" +
				new URLSearchParams({ ...data, amount: String(data.amount) }),
		},
	});
});
app.get("/api/health", (c) =>
	c.json({ demo: features.demo, data: { status: "ok" } }),
);
app.get("/api/demo/merchant/transactions/:id", async (c) => {
	const key = id.safeParse(c.req.param("id"));
	if (!key.success) return c.json(failure("Invalid transaction ID"), 400);
	const data = await repository(c.env.DB, false).detail(key.data);
	return data
		? c.json({ demo: true, data })
		: c.json(failure("Not found"), 404);
});
app.get("/api/demo/admin/merchants", async (c) => {
	const f = merchants.safeParse(c.req.query());
	if (!f.success) return c.json(failure("Invalid pagination"), 400);
	return c.json({
		demo: true,
		...(await repository(c.env.DB, true).merchants(f.data)),
	});
});
for (const role of ["merchant", "admin"]) {
	app.get(`/api/demo/${role}/overview`, async (c) => {
		const f = summary.safeParse(c.req.query());
		if (!f.success) return c.json(failure("Invalid dates"), 400);
		return c.json({
			demo: true,
			data: await repository(c.env.DB, role === "admin").overview(f.data),
		});
	});
	for (const kind of ["transactions", "settlements", "refunds"] as const) {
		app.get(`/api/demo/${role}/${kind}`, async (c) => {
			const f = query.safeParse(c.req.query());
			if (!f.success || !validFilters(kind, f.data))
				return c.json(failure("Invalid filters"), 400);
			return c.json({
				demo: true,
				...(await repository(c.env.DB, role === "admin").list(kind, f.data)),
			});
		});
	}
}
export default app;
