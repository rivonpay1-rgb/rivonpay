import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { hash } from "bcryptjs";
import { chromium } from "playwright";

// Resolve the same extensionless TS imports as Vite in Node's test process.
const hooks = registerHooks({
	resolve(spec, context, next) {
		if (
			(spec.startsWith("../") || spec.startsWith("./")) &&
			context.parentURL?.endsWith(".ts") &&
			!spec.endsWith(".ts")
		)
			return next(`${spec}.ts`, context);
		return next(spec, context);
	},
});
const { createLocalRoutes } = await import("../worker/routes/local.ts");
const { orders } = await import("../worker/routes/orders.ts");
const { sendMail } = await import("../worker/services/codes.ts");
hooks.deregister();
test("Resend request uses the configured sender and handles rejection", async (t) => {
	t.mock.method(globalThis, "fetch", async (url, options) => {
		assert.equal(url, "https://api.resend.com/emails");
		assert.equal(options.headers.Authorization, "Bearer mock");
		const mail = JSON.parse(options.body);
		assert.equal(mail.from, "sender@example.org");
		assert.deepEqual(mail.to, ["buyer@example.org"]);
		assert.match(mail.text, /001234/);
		return new Response(null, { status: 403 });
	});
	assert.equal(
		await sendMail("sender@example.org", "mock", "buyer@example.org", "001234"),
		false,
	);
});
test("owner can grant and revoke a separate approved user's admin session", async () => {
	const base = process.env.TEST_URL || "http://localhost:5186";
	const sqlite = new DatabaseSync(":memory:");
	for (const name of [
		"0002_local_review",
		"0003_admin_access",
		"0004_registration",
		"0005_team",
		"0006_verification",
		"0007_password",
		"0008_fees",
		"0009_random_qr",
	])
		sqlite.exec(readFileSync(`database/migrations/${name}.sql`, "utf8"));
	const DB = {
		batch: (queries) => queries.map((q) => q.all()),
		prepare(sql) {
			const query = sqlite.prepare(sql);
			return {
				bind: (...values) => ({
					first: () => query.get(...values),
					all: () => ({ results: query.all(...values) }),
					run: () => query.run(...values),
				}),
				all: () => ({ results: query.all() }),
			};
		},
	};
	const owner = { email: "owner@demo.example", password: crypto.randomUUID() };
	let otp;
	const capture = async (_from, _token, _email, value) => {
		otp = value;
		return true;
	};
	const env = {
		RESEND_API_KEY: "mock",
		RESEND_FROM: "test@example.org",
		STAGE: "development",
		DB,
		LOCAL_ADMIN_EMAIL: owner.email,
		LOCAL_ADMIN_HASH: await hash(owner.password, 4),
	};
	const api = createLocalRoutes(capture);
	const browser = await chromium.launch({
		channel: process.env.BROWSER_CHANNEL || "chrome",
	});
	try {
		async function client() {
			const page = await browser.newPage();
			page.setDefaultTimeout(8000);
			await page.route(/\/api\/(local|v1)\//, async (route) => {
				const request = route.request();
				const response = await (request.url().includes("/api/v1/")
					? orders
					: api
				).request(
					request.url().replace("/api/local/", "/").replace("/api/v1/", "/"),
					{
						headers: await request.allHeaders(),
						method: request.method(),
						body: request.postData() ?? undefined,
					},
					env,
				);
				await route.fulfill({
					status: response.status,
					headers: Object.fromEntries(response.headers),
					body: await response.text(),
				});
			});
			return page;
		}
		const main = await client(),
			user = await client();
		const signIn = async (page, credentials) => {
			await page.goto(`${base}/login`);
			await page.locator("[name=email]").fill(credentials.email);
			await page.locator("[name=password]").fill(credentials.password);
			await page.locator("button[type=submit]").click();
			await page.getByText("Admin Console").click();
			await page.getByText("Users Tool").click();
		};
		const grant = { action: "grant", id: 1 };
		const post = (page, path, body) =>
			page.evaluate(
				async ({ path, body }) =>
					(
						await fetch(`/api/local/${path}`, {
							method: "POST",
							body: JSON.stringify(body),
							headers: { "Content-Type": "application/json" },
						})
					).status,
				{ path, body },
			);
		await user.goto(`${base}/register`);
		await user.screenshot({ path: "docs/register.png", fullPage: true });
		const email = "owner+review@example.org";
		await user.getByLabel("Business name").fill("Luna & Co. Pvt. Ltd.");
		await user.getByLabel("Business email").fill(email);
		await user.getByLabel("Telegram username").fill("Luna_Team");
		await user.locator("input[name=website]").fill("https://store.example");
		await user.locator("input[name=terms]").check();
		const credentials = { email, password: crypto.randomUUID().slice(0, 8) };
		await user.getByLabel("Create password").fill(credentials.password);
		await user.getByLabel("Confirm password").fill("wrong-password");
		await user.getByText("Send verification code").click();
		await user.getByRole("alert").waitFor();
		await user.getByLabel("Confirm password").fill(credentials.password);
		await user.getByText("Send verification code").click();
		await user.getByLabel("Verification code").waitFor();
		assert.equal(
			sqlite.prepare("select count(*) n from demo_applications").get().n,
			0,
		);
		await user.getByLabel("Verification code").fill(otp);
		await user.getByText("Verify and submit").click();
		await user.getByText(/Waiting for admin approval/).waitFor();
		assert.equal(await post(user, "roles", grant), 403);
		await user.reload();
		await user.getByText(/Waiting for admin approval/).waitFor();
		await signIn(main, owner);
		await main.locator("details summary").click();
		await main.getByLabel("Support Telegram username").fill("@demo_support");
		await main.getByText("Save Telegram").click();
		await main.getByText(/Saved. The waiting/).waitFor();
		await user.getByRole("link", { name: /@demo_support/ }).waitFor();
		await user.screenshot({ path: "docs/waiting.png", fullPage: true });
		await user.setViewportSize({ width: 360, height: 800 });
		assert.equal(
			await user.evaluate(() => document.documentElement.scrollWidth),
			360,
		);
		await user.setViewportSize({ width: 1280, height: 820 });
		await user.goto(`${base}/login`);
		await user.locator("[name=email]").fill(email);
		await user.locator("[name=password]").fill(credentials.password);
		await user.locator("button[type=submit]").click();
		await user.getByText(/Waiting for admin approval/).waitFor();
		assert.equal(await post(main, "roles", grant), 409);
		await main.getByText("API Management").click();
		const responsePromise = main.waitForResponse(
			(r) =>
				r.url().endsWith("/integration") && r.request().method() === "POST",
		);
		await main.getByText("Generate test credentials").click();
		const { keys, secret } = await (await responsePromise).json();
		await main
			.getByLabel("Simulated webhook destination")
			.fill("https://example.org/events");
		await main.getByLabel("Capture signed events").check();
		await Promise.all([
			main.waitForResponse(
				(r) =>
					r.url().endsWith("/integration") && r.request().method() === "POST",
			),
			main.getByText("Save webhook settings").click(),
		]);
		await main.getByText(/Simulate a checkout with event/).waitFor();
		const created = await orders.request(
			`${base}/order/create`,
			{
				method: "POST",
				headers: {
					"X-Api-Key": keys.api_key,
					"X-Api-Secret": secret,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					mode: "random_qr",
					order_no: "BROWSER-1",
					amount: "24.99",
					customer_name: "Sample",
				}),
			},
			env,
		);
		const checkout = await client();
		await checkout.goto((await created.json()).data.qr_url);
		await checkout.locator("svg.bg-white").waitFor();
		await checkout.getByText(/QR adjustment/).waitFor();
		await checkout.getByText("Simulate extra").click();
		await checkout.getByText(/₹.* extra/).waitFor();
		await main
			.getByText("Recent events")
			.locator("..")
			.getByText("Refresh")
			.click();
		await main.getByText(/payment.extra .* BROWSER-1/).click();
		await main.getByText("Replay and verify locally").click();
		await main.getByText(/Signature verified/).waitFor();
		await main.getByText("Users Tool").click();
		main.on("dialog", (dialog) => dialog.accept());
		await main.getByLabel(/Fee for Luna/).fill("1.25");
		await main.getByText("Save fee").click();
		await main.getByText(/Saved 1.25% for Luna/).waitFor();
		assert.equal(
			sqlite.prepare("SELECT status FROM demo_applications").get().status,
			"pending",
		);
		await main.reload();
		await main.getByLabel(/Fee for Luna/).waitFor();
		assert.equal(await main.getByLabel(/Fee for Luna/).inputValue(), "1.25");
		await main.getByText("Approve", { exact: true }).click();
		await user.getByText("Your application is approved").waitFor();
		assert.equal(await post(user, "login", credentials), 200);
		assert.equal(await post(user, "roles", grant), 403);
		await main.getByLabel(/Fee for Luna/).fill("2.50");
		await main.getByText("Save fee").click();
		await main.waitForFunction(
			() => document.querySelector("input[name=fee]")?.defaultValue === "2.50",
		);
		await main.getByText("Make Admin").click();
		await main.getByText("Remove Admin").waitFor();
		await user.getByText("Your application is approved").waitFor();
		await signIn(user, credentials);
		await user.getByText(email, { exact: false }).waitFor();
		assert.equal(await user.getByText("Remove Admin").count(), 0);
		assert.equal(await post(user, "roles", grant), 403);
		await main.getByText("Remove Admin").click();
		await main.getByText("Make Admin").waitFor();
		assert.equal(await post(user, "review", { action: "approve", id: 1 }), 401);
		assert.equal(await post(user, "login", credentials), 200);
		await user.reload();
		await user.waitForURL(`${base}/demo/merchant`);
		assert.equal(await user.getByText("Admin Console").count(), 0);
		await user.getByText(/Current fee 2.50%/).waitFor();
		await user.setViewportSize({ width: 360, height: 800 });
		assert.equal(
			await user.evaluate(() => document.documentElement.scrollWidth),
			360,
		);
		await user.setViewportSize({ width: 1280, height: 800 });
		await user.getByText("Reports", { exact: true }).first().click();
		await user.getByText("No successful payments yet.").waitFor();
		await user.getByText("Settlements", { exact: true }).first().click();
		await user.getByText(/No completed withdrawals/).waitFor();
		await user.getByText("API Integration", { exact: true }).first().click();
		const [download] = await Promise.all([
			user.waitForEvent("download"),
			user.getByText("Download API guide (PDF)").click(),
		]);
		assert.equal(download.suggestedFilename(), "rivonpay-api.pdf");
		assert.equal(
			readFileSync(await download.path())
				.subarray(0, 5)
				.toString(),
			"%PDF-",
		);
		const recovery = await client();
		await recovery.goto(`${base}/login`);
		await recovery.getByText("Forgot password?").click();
		const fresh = crypto.randomUUID().slice(0, 8);
		await recovery.locator("[name=email]").fill(owner.email);
		await recovery.locator("[name=next]").pressSequentially("1234567");
		assert.equal(
			await recovery
				.locator("[name=next]")
				.evaluate((el) => el.validity.tooShort),
			true,
		);
		await recovery.locator("[name=next]").fill(fresh);
		await recovery.locator("[name=confirm]").fill(fresh);
		await recovery.clock.install();
		await recovery.getByText("Send reset code").click();
		await recovery.getByLabel("Verification code").waitFor();
		const resend = recovery.getByRole("button", { name: /Resend code/ });
		assert.equal(await resend.isDisabled(), true);
		sqlite.exec("UPDATE registration_codes SET sent=unixepoch()-31");
		await recovery.clock.fastForward(31000);
		await Promise.all([
			recovery.waitForResponse(
				(r) => r.url().endsWith("/password") && r.status() === 200,
			),
			resend.click(),
		]);
		await recovery.getByText(/Resend code in/).waitFor();
		await recovery.getByLabel("Verification code").fill(otp);
		await recovery.getByText("Update password").click();
		await recovery.getByText("Password updated").waitFor();
		assert.equal(
			await post(recovery, "login", { email: owner.email, password: fresh }),
			200,
		);
		await recovery.goto(`${base}/demo/merchant/settings`);
		await recovery.locator("[name=email]").fill(owner.email);
		await recovery.locator("[name=current]").fill(fresh);
		const newPassword = crypto.randomUUID().slice(0, 8);
		await recovery.locator("[name=next]").fill(newPassword);
		await recovery.locator("[name=confirm]").fill(newPassword);
		await recovery.getByText("Update password").click();
		await recovery.getByText("Password updated").waitFor();
		assert.equal(
			await post(recovery, "login", {
				email: owner.email,
				password: newPassword,
			}),
			200,
		);
	} finally {
		await browser.close();
		sqlite.close();
	}
});
test("hosted sandbox validates consent, site, session persistence and access", async () => {
	const db = new DatabaseSync(":memory:");
	for (const n of [
		"0002_local_review",
		"0003_admin_access",
		"0004_registration",
		"0005_team",
		"0006_verification",
		"0007_password",
		"0008_fees",
		"0009_random_qr",
	])
		db.exec(readFileSync(`database/migrations/${n}.sql`, "utf8"));
	let otp;
	const capture = async (_from, _token, _email, value) => {
		otp = value;
		return true;
	};
	const env = {
		RESEND_API_KEY: "mock",
		RESEND_FROM: "test@example.org",
		STAGE: "demo",
		TEAM_AUTH: JSON.stringify({
			email: "team@owner.example",
			pepper: crypto.randomUUID(),
			verifier: "0".repeat(64),
		}),
		TEAM_LIMIT: { limit: async () => ({ success: true }) },
		DB: {
			batch: (queries) => queries.map((q) => q.all()),
			prepare(sql) {
				const q = db.prepare(sql);
				return {
					bind: (...v) => ({
						first: () => q.get(...v),
						all: () => ({ results: q.all(...v) }),
						run: () => q.run(...v),
					}),
				};
			},
		},
	};
	for (const site of [
		"https://rivonpay-demo.rivonpay1.workers.dev",
		"https://www.rivonpay.co.in",
		"https://rivonpay.co.in",
		"https://rivonpay.co.in.invalid",
	]) {
		assert.equal(
			(await createLocalRoutes(capture).request(`${site}/session`, {}, env))
				.status,
			site.endsWith(".invalid") ? 404 : 200,
		);
	}
	const origin = "https://rivonpay.co.in";
	const call = (path, body, cookie = "") =>
		createLocalRoutes(capture).request(
			origin + path,
			{
				headers: { origin, cookie, "content-type": "application/json" },
				method: body ? "POST" : "GET",
				body: body ? JSON.stringify(body) : undefined,
			},
			env,
		);
	const payload = {
		action: "apply",
		email: "team+sales@example.org",
		telegram: "team_store",
		category: "Retail",
		company: "परीक्षण & Co.",
		password: "a".repeat(64),
		website: "store.example/checkout",
	};
	assert.equal((await call("/review", payload)).status, 400);
	payload.terms = "sandbox-v2";
	for (const bad of [
		{ email: "TEAM@owner.example" },
		{ telegram: "bad/name" },
		{ website: "http://store.example" },
		{ company: "   " },
		{ terms: "sandbox-v1" },
	])
		assert.ok((await call("/review", { ...payload, ...bad })).status >= 400);
	assert.equal(
		(
			await call("/review", {
				...payload,
				website: "https://name:secret@store.example",
			})
		).status,
		400,
	);
	env.RESEND_API_KEY = "";
	assert.equal((await call("/review", payload)).status, 503);
	env.RESEND_API_KEY = "mock";
	const firstChallenge = (await (await call("/review", payload)).json()).data
		.challenge;
	const oldCode = otp;
	db.exec("UPDATE registration_codes SET sent=unixepoch()-601");
	assert.equal(
		(
			await call("/review", {
				...payload,
				verification: { challenge: firstChallenge, code: oldCode },
			})
		).status,
		400,
	);
	const initial = await call("/review", payload);
	assert.equal(initial.headers.get("set-cookie"), null);
	const { challenge } = (await initial.json()).data;
	assert.equal((await call("/review", payload)).status, 429);
	const verified = { ...payload, verification: { challenge, code: otp } };
	assert.equal(
		(await call("/review", { ...verified, company: "Changed" })).status,
		400,
	);
	assert.equal(
		(
			await call("/review", {
				...payload,
				verification: {
					challenge,
					code: otp === "000000" ? "111111" : "000000",
				},
			})
		).status,
		400,
	);
	const res = await call("/review", verified);
	assert.equal((await call("/review", verified)).status, 400);
	assert.equal(res.status, 200);
	const cookie = res.headers.get("set-cookie").split(";")[0];
	assert.equal(
		(await (await call("/session", null, cookie)).json()).application.status,
		"pending",
	);
	assert.equal((await call("/review", null, cookie)).status, 401);
	assert.equal(
		(await call("/login", { email: payload.email, password: payload.password }))
			.status,
		200,
	);
	assert.equal(
		(await (await call("/session", null, cookie)).json()).application,
		null,
	);
	const row = db.prepare("select * from demo_applications").get();
	assert.ok(
		row.accepted_at &&
			row.website === "https://store.example/checkout" &&
			row.telegram === "@team_store" &&
			row.terms_version === payload.terms,
	);

	assert.ok(row.email_verified_at);
	db.exec("UPDATE demo_applications SET status='approved'");
	const login = await call("/login", {
		email: payload.email,
		password: payload.password,
	});
	const session = login.headers.get("set-cookie").split(";")[0];
	const manage = async (body) =>
		(await call("/integration", body, session)).json();
	const { keys, secret, webhook_secret } = await manage({ action: "rotate" });
	assert.ok(keys?.api_key);
	await manage({
		action: "configure",
		enabled: true,
		url: "https://example.org/test",
	});
	const api = (path, body) =>
		orders.request(
			origin + path,
			{
				method: "POST",
				headers: {
					origin,
					"Content-Type": "application/json",
					"X-Api-Key": keys.api_key,
					"X-Api-Secret": secret,
				},
				body: JSON.stringify(body),
			},
			env,
		);
	const order = {
		order_no: "INV-001",
		amount: "12.50",
		customer_name: "Sample",
		udf_1: "test",
	};
	const create = (body) => api("/order/create", { ...order, ...body });
	assert.equal((await create({ amount: "0" })).status, 400);
	const { data } = await (await create({})).json();
	assert.equal(data.amount, "12.50");
	assert.equal((await create({})).status, 409);
	for (const order_no of ["INV-002", "INV-003"])
		assert.equal((await create({ order_no })).status, 200);
	assert.equal((await create({ order_no: "INV-004" })).status, 429);
	const simulate = (result) => api(`/checkout/${data.order_id}`, { result });
	assert.equal((await simulate("failed")).status, 200);
	assert.equal((await call("/ledger")).status, 403);
	assert.equal(
		(
			await call(
				"/review",
				{ action: "fee", id: row.id, bps: 100, previous: 0 },
				session,
			)
		).status,
		403,
	);
	db.exec("UPDATE demo_applications SET fee_bps=100");
	assert.equal((await simulate("success")).status, 200);
	db.exec("UPDATE demo_applications SET fee_bps=300");
	assert.equal((await simulate("success")).status, 409);
	const checked = await (
		await api("/order/check", { order_no: order.order_no })
	).json();
	assert.equal(checked.data.status, "success");
	assert.equal(checked.data.fee, "0.13");
	assert.equal(checked.data.net_amount, "12.37");
	db.prepare(
		"INSERT INTO sandbox_withdrawals(reference,merchant,paise) VALUES('TEST',?,237)",
	).run(row.id);
	db.exec(
		"INSERT INTO sandbox_keys(merchant,api_key,secret_hash) VALUES(0,'other','other'); INSERT INTO sandbox_orders(order_id,merchant,order_no,paise,paid,outcome) VALUES('other',0,'OTHER',99999,unixepoch(),'success')",
	);
	const totals = async () => (await call("/ledger", null, session)).json();
	const summary = await totals();
	assert.equal(summary.available, 1000);
	assert.equal(summary.rate, 300);
	assert.equal(summary.today, 1250);
	assert.equal(summary.total, 3);
	assert.equal(
		summary.rows.some((r) => r.order_no === "OTHER"),
		false,
	);
	db.exec("UPDATE sandbox_orders SET paid=paid-86400 WHERE outcome='success'");
	const yesterday = await totals();
	assert.equal(yesterday.today, 0);
	assert.equal(yesterday.yesterday, 1250);
	assert.equal(yesterday.week, 1250);
	db.exec("UPDATE sandbox_orders SET paid=paid-604800 WHERE outcome='success'");
	assert.equal((await totals()).week, 0);
	assert.equal((await totals()).available, 1000);
	const { events } = await manage();
	assert.equal(events.length, 2);
	const { createHmac } = await import("node:crypto");
	for (const e of events)
		assert.equal(
			createHmac("sha256", webhook_secret).update(e.body).digest("hex"),
			e.signature,
		);
	const qr = async (order_no, amount = "12.50") =>
		create({ order_no, amount, mode: "random_qr", udf_1: order_no });
	const q = (await (await qr("QR1")).json()).data;
	assert.equal(q.requested_amount, "12.50");
	assert.ok(Number(q.amount) > 12.5 && Number(q.amount) <= 13.48);
	assert.equal(q.expires_in_minutes, 10);
	assert.equal(q.upi_link, null);
	const pay = `/checkout/${q.order_id}`;
	assert.equal(
		(await api(pay, { result: "success", paise: 1250 })).status,
		400,
	);
	assert.equal((await api(pay, { result: "success" })).status, 200);
	assert.equal((await api(pay, { result: "success" })).status, 409);
	const qrVerified = (
		await (await api("/order/check", { order_id: q.order_id })).json()
	).data;
	assert.match(qrVerified.simulation_ref, /^SIM-/);
	assert.equal(qrVerified.fee_percent, "3.00");
	assert.equal((await qr("QR2", "99999.99")).status, 200);
	assert.equal((await qr("QR3", "99999.99")).status, 429);
	db.exec("UPDATE sandbox_orders SET created=created-600 WHERE order_no='QR2'");
	assert.equal((await qr("QR3", "99999.99")).status, 200);
	const { reconcile } = await import("../worker/repositories/qr.ts");
	const reserved = db
		.prepare("SELECT * FROM sandbox_orders WHERE order_no='QR3'")
		.get();
	const receipt = {
		merchant: reserved.merchant,
		order_id: reserved.order_id,
		paise: reserved.paise,
		received: reserved.created,
		reference: "SIM-test",
		status: "success",
	};
	for (const invalid of [
		{ merchant: -1 },
		{ paise: 1 },
		{ order_id: q.order_id },
		{ received: reserved.created - 1 },
		{ status: "failed" },
		{ reference: qrVerified.simulation_ref },
	]) {
		assert.equal(
			reconcile(env.DB, reserved.order_id, "success", {
				...receipt,
				...invalid,
			}).first(),
			undefined,
		);
	}
	assert.equal(
		reconcile(env.DB, reserved.order_id, "success", receipt).first().outcome,
		"success",
	);
	await manage({ action: "rotate" });
	assert.equal((await create({})).status, 401);
	const email = "team@owner.example",
		next = "e".repeat(64);
	const request = { email, next };
	const challengeId = (await (await call("/password", request)).json()).data
		.challenge;
	const reset = {
		...request,
		verification: { challenge: challengeId, code: otp },
	};
	assert.equal(
		(await call("/password", { ...reset, next: "b".repeat(64) })).status,
		400,
	);
	assert.equal((await call("/password", reset)).status, 200);
	assert.equal((await call("/password", reset)).status, 400);
	const ownerLogin = await call("/login", { email, password: next });
	assert.equal(ownerLogin.status, 200);
	const auth = ownerLogin.headers.get("set-cookie").split(";")[0];
	const change = { email, current: next, next: "f".repeat(64) };
	assert.equal((await call("/password", change, session)).status, 403);
	assert.equal((await call("/password", change, auth)).status, 200);
	assert.equal((await call("/review", null, auth)).status, 401);
	assert.equal((await call("/login", { email, password: next })).status, 401);
	assert.equal(
		(await call("/login", { email, password: change.next })).status,
		200,
	);
	assert.equal(
		(
			await call(
				"/password",
				{ ...change, email: payload.email, current: payload.password },
				session,
			)
		).status,
		200,
	);
	assert.equal(
		(await call("/login", { email: payload.email, password: payload.password }))
			.status,
		401,
	);
	db.close();
});
