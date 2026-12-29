import { ledger } from "../repositories/ledger";
import { hostedOrigins } from "../../src/config/hosts";
import { password } from "../services/password";
import { integration } from "./orders";
import { sendMail, verifyRegistration } from "../services/codes";
import { termsVersion } from "../../src/config/version";
import { settings, verifier } from "../services/team";
import { hash } from "bcryptjs";
import {
	access,
	member,
	startSession,
	login,
	logout,
	type Environment,
} from "../services/localAdmin";
import { Hono } from "hono";
import { z } from "zod";
import { review } from "../repositories/review";
export function createLocalRoutes(delivery = sendMail) {
	const local = new Hono<Environment>();
	const fail = (error: string) => ({ demo: true, data: null, error });
	local.use("*", async (c, next) => {
		const url = new URL(c.req.url);
		const hosted = c.env.STAGE === "demo" && hostedOrigins.includes(url.origin);
		const dev =
			c.env.STAGE === "development" &&
			["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
		if (!dev && !hosted) return c.json(fail("Not found"), 404);
		if (hosted && (!c.env.TEAM_AUTH || !c.env.TEAM_LIMIT))
			return c.json(fail("Team sign-in unavailable"), 503);
		if (
			hosted &&
			c.req.method === "POST" &&
			!(
				await c.env.TEAM_LIMIT?.limit({
					key: c.req.header("CF-Connecting-IP") ?? "unknown",
				})
			)?.success
		)
			return c.json(fail("Too many requests. Try again in a minute."), 429);
		if (
			c.req.method !== "GET" &&
			(c.req.header("origin") !== url.origin ||
				c.req.header("content-type") !== "application/json" ||
				Number(c.req.header("content-length") || 0) > 2048)
		)
			return c.json(fail("Invalid local request"), 403);
		c.header("Cache-Control", "no-store");
		await next();
	});
	local.route("/", integration);
	local.post("/password", (c) => password(c, delivery));
	local.get("/ledger", async (c) => {
		const id = await member(c);
		const merchant =
			(await access(c)) === "owner"
				? 0
				: id && (await review(c.env.DB).status(id))?.status === "approved"
					? id
					: null;
		if (merchant === null)
			return c.json(fail("Sign in with an approved account."), 403);
		const page = z.coerce
			.number()
			.int()
			.min(1)
			.max(1000000)
			.safeParse(c.req.query("page") ?? 1);
		if (!page.success) return c.json(fail("Invalid page"), 400);
		const view = z
			.enum(["overview", "transactions", "reports", "settlements"])
			.safeParse(c.req.query("view") ?? "overview");
		if (!view.success) return c.json(fail("Invalid view"), 400);
		return c.json(await ledger(c.env.DB, merchant, page.data, view.data));
	});
	local.post("/login", login);
	local.post("/logout", logout);
	local.get("/session", async (c) => {
		const id = await member(c),
			repo = review(c.env.DB);
		return c.json({
			authenticated: !!(await access(c)),
			application: id ? await repo.status(id) : null,
			telegram: (await repo.contact())?.telegram ?? "",
		});
	});
	const key = z.number().int().positive();
	const roleCommand = z.discriminatedUnion("action", [
		z.strictObject({ action: z.literal("grant"), id: key }),
		z.strictObject({ action: z.literal("revoke"), id: key, grantId: z.uuid() }),
	]);
	local.post("/roles", async (c) => {
		if ((await access(c)) !== "owner")
			return c.json(
				fail("Only the original administrator may manage roles."),
				403,
			);
		const parsed = roleCommand.safeParse(await c.req.json().catch(() => null));
		if (!parsed.success) return c.json(fail("Invalid role change."), 400);
		const a = parsed.data,
			repo = review(c.env.DB);
		if (a.action === "grant") {
			const password = (await repo.hasLogin(a.id))
				? undefined
				: crypto.randomUUID();
			const saved = await repo.grant(
				a.id,
				password ? await hash(password, 12) : "",
			);
			if (saved)
				return c.json({ demo: true, data: { id: saved.id, password } });
		} else if (await repo.revoke(a.id, a.grantId))
			return c.json({ demo: true, data: { id: a.id } });
		return c.json(
			fail("Access could not be changed. Refresh and check approval and role."),
			409,
		);
	});
	const command = z.discriminatedUnion("action", [
		z.strictObject({
			action: z.literal("fee"),
			id: key,
			bps: z.number().int().min(0).max(10000),
			previous: z.number().int().min(0).max(10000),
		}),
		z.strictObject({
			action: z.literal("apply"),
			verification: z
				.strictObject({
					challenge: z.uuid(),
					code: z.string().regex(/^[0-9]{6}$/),
				})
				.optional(),
			terms: z.literal(termsVersion),
			website: z
				.string()
				.trim()
				.max(255)
				.transform((value) =>
					/^[a-z]+:\/\//i.test(value) ? value : `https://${value}`,
				)
				.refine((value) => {
					try {
						const url = new URL(value);
						return (
							url.protocol === "https:" &&
							url.hostname.includes(".") &&
							z.regexes.domain.test(url.hostname) &&
							!url.port &&
							!url.username &&
							!url.password &&
							!/[?#\s\\]/.test(value) &&
							url.href.length <= 256
						);
					} catch {
						return false;
					}
				})
				.transform((value) => {
					const site = new URL(value);
					return site.pathname === "/" ? site.origin : site.href;
				}),
			password: z
				.string()
				.min(8)
				.max(72)
				.refine(
					(v) =>
						v.trim().length >= 8 && new TextEncoder().encode(v).length <= 72,
				),
			company: z
				.string()
				.trim()
				.min(1)
				.max(120)
				.regex(/[\p{L}\p{N}]/u)
				.refine((value) => !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value)),
			email: z
				.string()
				.trim()
				.toLowerCase()
				.pipe(z.email({ pattern: z.regexes.html5Email }).max(254)),
			telegram: z
				.string()
				.trim()
				.regex(/^@?[A-Za-z0-9_]{3,32}$/)
				.transform((v) => (v.startsWith("@") ? v : `@${v}`)),
			category: z.enum(["Retail", "Services", "Software", "Other"]),
		}),
		z.strictObject({
			action: z.literal("telegram"),
			handle: z.string().regex(/^@[A-Za-z][A-Za-z0-9_]{2,31}$/),
		}),
		z.strictObject({ action: z.literal("approve"), id: key }),
		z.strictObject({
			action: z.literal("decline"),
			id: key,
			reason: z.enum([
				"Missing information",
				"Duplicate business",
				"Unsupported category",
			]),
		}),
		z.strictObject({
			action: z.literal("add"),
			label: z
				.string()
				.trim()
				.regex(/^Sandbox [A-Za-z0-9 ]{1,24}$/),
		}),
		z.strictObject({ action: z.literal("activate"), id: key }),
	]);
	local.get("/review", async (c) => {
		const role = await access(c);
		if (!role) return c.json(fail("Sign in as administrator"), 401);
		const repo = review(c.env.DB);
		return c.json({
			demo: true,
			data: {
				owner: role === "owner",
				supportTelegram: (await repo.contact())?.telegram ?? "",
				applications: await repo.applications(),
				profiles: await repo.profiles(),
			},
		});
	});
	local.post("/review", async (c) => {
		const parsed = command.safeParse(await c.req.json().catch(() => null));
		if (!parsed.success)
			return c.json(
				fail(
					(
						{
							company: "Enter a valid business name.",
							website:
								"Enter a valid domain or HTTPS address without credentials, a query or a fragment.",
							email: "Enter a valid email address.",
							telegram:
								"Enter a Telegram username with letters, digits or underscores.",
							terms:
								"Review and accept the current terms. Refresh the page if needed.",
						} as Record<string, string>
					)[String(parsed.error.issues[0].path[0])] ??
						"Check your details and try again.",
				),
				400,
			);
		const a = parsed.data,
			repo = review(c.env.DB);
		if (
			a.action === "apply" &&
			c.env.STAGE === "demo" &&
			!/^[a-f0-9]{64}$/.test(a.password)
		)
			return c.json(fail("Invalid sandbox credential."), 400);
		if (
			a.action === "apply" &&
			[
				c.env.STAGE === "demo"
					? settings(c).email
					: c.env.LOCAL_ADMIN_EMAIL?.toLowerCase(),
				"merchant@fern.example",
			].includes(a.email)
		)
			return c.json(
				fail(
					"These details are unavailable. Try signing in or contact your team administrator.",
				),
				409,
			);
		if (a.action === "apply") {
			if (
				!a.verification &&
				(await c.env.DB.prepare(
					"SELECT 1 FROM demo_applications WHERE email=? AND (status!='pending' OR email_verified_at IS NOT NULL)",
				)
					.bind(a.email)
					.first())
			)
				return c.json(
					fail("Registration unavailable. Try signing in or contact support."),
					409,
				);
			const { verification, ...application } = a;
			const response = await verifyRegistration(
				c,
				JSON.stringify(application),
				a.email,
				delivery,
				verification?.challenge,
				verification?.code,
			);
			if (response) return response;
		}
		const role = a.action === "apply" ? null : await access(c);
		if (a.action === "fee" && role !== "owner")
			return c.json(fail("Owner access required."), 403);
		if (a.action !== "apply" && !role)
			return c.json(fail("Sign in as administrator"), 401);
		if (a.action === "telegram" && role !== "owner")
			return c.json(fail("Owner access required."), 403);
		const data =
			a.action === "fee"
				? await repo.fee(a.id, a.bps, a.previous)
				: a.action === "telegram"
					? await repo.setContact(a.handle)
					: a.action === "apply"
						? await repo.register({
								...a,
								loginHash:
									c.env.STAGE === "demo"
										? await verifier(c, a.email, a.password)
										: await hash(a.password, 12),
							})
						: a.action === "add"
							? await repo.add(a.label)
							: a.action === "activate"
								? await repo.activate(a.id)
								: await repo.decide(
										a.id,
										a.action === "approve" ? "approved" : "declined",
										a.action === "approve" ? "" : a.reason,
									);
		if (!data)
			return c.json(
				fail(
					a.action === "apply"
						? "Email or Telegram already used, or the demo queue is full."
						: a.action === "add"
							? "Choose a unique profile name. Maximum 20 profiles."
							: "Record unavailable or already reviewed. Refresh the list.",
				),
				409,
			);
		if (a.action === "apply") await startSession(c, null, Number(data.id));
		return c.json({ demo: true, data });
	});

	return local;
}
