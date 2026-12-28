import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
const base = process.env.TEST_URL || "http://localhost:5186";
const api = async (path, status = 200) => {
	const res = await fetch(base + path);
	assert.equal(res.status, status, path);
	const body = await res.json();
	assert.equal(body.demo, true);
	return body;
};
test("OpenAPI routes return demo data", async () => {
	for (const path of Object.keys(
		JSON.parse(await readFile("public/openapi.json", "utf8")).paths,
	)) {
		const result = await api(path.replace("{id}", "RP-1042"));
		assert.ok(result.data);
	}
});
const tx = "/api/demo/merchant/transactions";
test("seed totals, scope, pagination and filters", async () => {
	assert.equal((await api("/api/demo/admin/transactions")).total, 480);
	assert.equal((await api(tx)).total, 320);
	assert.equal((await api(`${tx}/RP-1042`)).data.amount, 245000);
	await api(`${tx}/RP-1043`, 404);
	assert.notEqual(
		(await api(`${tx}?limit=1`)).data[0].id,
		(await api(`${tx}?limit=1&page=2`)).data[0].id,
	);
	assert.equal((await api(`${tx}?q=RP-1042`)).total, 1);
	assert.ok(
		(await api(`${tx}?status=failed`)).data.every(
			(r) => r.status === "failed" && r.merchant_id === "M1",
		),
	);
	assert.equal((await api(`${tx}?to=2001-01-01`)).total, 0);
});
test("invalid requests and writes rejected", async () => {
	for (const q of [
		"?from=bad",
		"?page=-1",
		"?limit=51",
		"?status=invalid",
		"?to=2020-01-01&from=2021-01-01",
		"/invalid",
	])
		await api(tx + q, 400);
	assert.ok((await fetch(base + tx, { method: "POST" })).status >= 400);
});
test("browser routes, responsive layout, interactions and CSV", async () => {
	const browser = await chromium.launch({
		channel: process.env.BROWSER_CHANNEL || "chrome",
	});
	try {
		const page = await browser.newPage();
		page.setDefaultTimeout(10000);
		const errors = [];
		page.on("pageerror", (e) => errors.push(e.message));
		for (const width of [1440, 768, 360]) {
			await page.setViewportSize({ width, height: 980 });
			for (const path of [
				"/",
				"/products",
				"/pricing",
				"/about",
				"/contact",
				"/developers",
				"/login",
				"/register",
				"/privacy",
				"/terms",
				"/refund-policy",
				"/demo/merchant",
				"/demo/admin",
			]) {
				await page.goto(base + path);
				await page.locator("h1,h2").first().waitFor();
				if (path.startsWith("/demo")) await page.locator("tbody").waitFor();
				await page.evaluate(() => document.fonts.ready);
				assert.equal(
					await page.evaluate(() => document.documentElement.scrollWidth),
					width,
					path,
				);
				if (
					width === 1440 &&
					["/", "/demo/merchant", "/demo/admin"].includes(path)
				)
					await page.screenshot({
						path: `docs/${path.split("/").pop() || "home"}.png`,
					});
			}
		}
		await page.goto(`${base}/`);
		await page.getByLabel("Menu", { exact: true }).click();
		await page.locator("nav").getByText("Products").click();
		await page.getByText("Online checkout").waitFor();
		await page.goto(`${base}/register`);
		for (const select of await page.locator("select").all())
			await select.selectOption({ index: 1 });
		await page.getByText("Validate example").click();
		await page.getByText(/Example valid/).waitFor();
		for (const role of ["merchant", "admin"]) {
			await page.goto(`${base}/demo/${role}`);
			await page.locator(".side a").first().waitFor();
			assert.equal(await page.locator(".side a").count(), 8);
			for (const link of await page.locator(".side a").all()) {
				const target = await link.getAttribute("href");
				await link.click();
				await page.waitForURL(base + target);
				await page.locator("main h1").waitFor();
				if (
					/transactions|settlements|refunds|merchants|reports|overview/.test(
						page.url(),
					)
				)
					await page.locator("tbody").first().waitFor();
				assert.equal(
					await page.evaluate(() => document.documentElement.scrollWidth),
					360,
					page.url(),
				);
			}
		}
		await page.goto(`${base}/demo/merchant/transactions`);
		await page.getByLabel("Period").selectOption("30");
		await page.getByPlaceholder("Search ID or reference").fill("RP-1042");
		await page.getByText(/1 records/).waitFor();
		await page.getByPlaceholder("Search ID or reference").fill("");
		await page.getByText("Next").click();
		await page.getByText(/Page 2/).waitFor();
		await page.getByLabel("Status", { exact: true }).selectOption("failed");
		await page.locator("td .failed").first().waitFor();
		await page.locator("td button").first().click();
		await page.locator("dialog").waitFor();
		await page.keyboard.press("Escape");
		const download = page.waitForEvent("download");
		await page.getByText(/CSV/).click();
		assert.match(
			await readFile(await (await download).path(), "utf8"),
			/failed/,
		);
		assert.deepEqual(errors, []);
	} finally {
		await browser.close();
	}
});
