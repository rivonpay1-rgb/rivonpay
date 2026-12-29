const { Miniflare } = require("miniflare"),
	fs = require("node:fs"),
	assert = require("node:assert/strict");
(async () => {
	let code;
	const mf = new Miniflare(
		require("miniflare").convertV4MiniflareOptions({
			workers: [
				{
					name: "rivonpay",
					modules: true,
					scriptPath: "dist/rivonpay/index.js",
					compatibilityDate: "2026-06-01",
					compatibilityFlags: ["nodejs_compat"],
					d1Databases: ["DB"],
					bindings: {
						STAGE: "development",
						LOCAL_ADMIN_HASH: crypto.randomUUID(),
						RESEND_API_KEY: "mock",
						RESEND_FROM: "mail@example.org",
					},
					outboundService: async (req) => {
						assert.equal(req.url, "https://api.resend.com/emails");
						code = (await req.json()).text.match(/\d{6}/)[0];
						return new Response("{}");
					},
				},
			],
		}),
	);
	try {
		const db = await mf.getD1Database("DB");
		for (const f of fs
			.readdirSync("database/migrations")
			.filter((f) => /^000[2-8]/.test(f)))
			for (const s of fs
				.readFileSync(`database/migrations/${f}`, "utf8")
				.split(";"))
				if (s.trim()) await db.prepare(s).run();
		const call = async (path, body, headers = {}) => {
			const res = await mf.dispatchFetch(`http://localhost${path}`, {
				method: body ? "POST" : "GET",
				headers: {
					"Content-Type": "application/json",
					origin: "http://localhost",
					...headers,
				},
				body: body ? JSON.stringify(body) : undefined,
			});
			const data = await res.json();
			assert.equal(res.status, 200, data.error);
			return [data, res.headers.get("set-cookie")?.split(";")[0]];
		};
		const app = {
			action: "apply",
			email: "mock@example.org",
			password: "testonlypass",
			company: "Company",
			telegram: "sample",
			website: "test.example.org",
			category: "Retail",
			terms: "sandbox-v2",
		};
		const [{ data }] = await call("/api/local/review", app);
		const [, cookie] = await call("/api/local/review", {
			...app,
			verification: { challenge: data.challenge, code },
		});
		await db
			.prepare("UPDATE demo_applications SET status='approved',fee_bps=200")
			.run();
		const manage = async (body) =>
			(await call("/api/local/integration", body, { cookie }))[0];
		const { keys, secret } = await manage({ action: "rotate" });
		await manage({
			action: "configure",
			enabled: true,
			url: "https://example.org/events",
		});
		const [order] = await call(
			"/api/v1/order/create",
			{ amount: "1.25", customer_name: "Sample", order_no: "SAMPLE-1" },
			{ "X-Api-Key": keys.api_key, "X-Api-Secret": secret },
		);
		await call(`/api/v1/checkout/${order.data.order_id}`, {
			result: "success",
		});
		assert.equal((await manage()).events.length, 1);
		const [balance] = await call("/api/local/ledger", null, { cookie });
		assert.equal(balance.fees, 3);
		assert.equal(balance.available, 122);
		const [daily] = await call("/api/local/ledger?view=reports", null, {
			cookie,
		});
		assert.equal(daily.items[0].fees, 3);
		console.log("Worker and D1 simulation passed");
	} finally {
		await mf.dispose();
	}
})();
