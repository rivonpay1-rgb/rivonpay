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
hooks.deregister();
test("owner can grant and revoke a separate approved user's admin session", async () => {
	const base = process.env.TEST_URL || "http://localhost:5186";
	const sqlite = new DatabaseSync(":memory:");
	for (const name of [
		"0002_local_review",
		"0003_admin_access",
		"0004_registration",
		"0005_team",
	])
		sqlite.exec(readFileSync(`database/migrations/${name}.sql`, "utf8"));
	const DB = {
		prepare(sql) {
			const query = sqlite.prepare(sql);
			return {
				bind: (...values) => ({ first: () => query.get(...values) }),
				all: () => ({ results: query.all() }),
			};
		},
	};
	const owner = { email: "owner@demo.example", password: crypto.randomUUID() };
	const env = {
		STAGE: "development",
		DB,
		LOCAL_ADMIN_EMAIL: owner.email,
		LOCAL_ADMIN_HASH: await hash(owner.password, 4),
	};
	const api = createLocalRoutes();
	const browser = await chromium.launch({
		channel: process.env.BROWSER_CHANNEL || "chrome",
	});
	try {
		async function client() {
			const page = await browser.newPage();
			page.setDefaultTimeout(8000);
			await page.route("**/api/local/**", async (route) => {
				const request = route.request();
				const response = await api.request(
					request.url().replace("/api/local/", "/"),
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
		const credentials = { email, password: crypto.randomUUID() };
		await user.getByLabel("Create password").fill(credentials.password);
		await user.getByLabel("Confirm password").fill("wrong-password");
		await user.getByText("Submit for review").click();
		await user.getByRole("alert").waitFor();
		await user.getByLabel("Confirm password").fill(credentials.password);
		await user.getByText("Submit for review").click();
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
		await main.getByText("Approve", { exact: true }).click();
		main.on("dialog", (dialog) => dialog.accept());
		await user.getByText("Your application is approved").waitFor();
		assert.equal(await post(user, "login", credentials), 200);
		assert.equal(await post(user, "roles", grant), 403);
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
	])
		db.exec(readFileSync(`database/migrations/${n}.sql`, "utf8"));
	const env = {
		STAGE: "demo",
		TEAM_AUTH: JSON.stringify({
			email: "team@owner.example",
			pepper: crypto.randomUUID(),
			verifier: "0".repeat(64),
		}),
		TEAM_LIMIT: { limit: async () => ({ success: true }) },
		DB: {
			prepare(sql) {
				const q = db.prepare(sql);
				return {
					bind: (...v) => ({
						first: () => q.get(...v),
						run: () => q.run(...v),
					}),
				};
			},
		},
	};
	const origin = "https://rivonpay-demo.rivonpay1.workers.dev";
	const call = (path, body, cookie = "") =>
		createLocalRoutes().request(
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
	const res = await call("/review", payload);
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
	db.close();
});
