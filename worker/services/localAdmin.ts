import { teamLogin, teamSession, openTeam, closeTeam } from "./team";
import { review } from "../repositories/review";
import { compare } from "bcryptjs";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Context } from "hono";
import { z } from "zod";
export type Environment = {
	Bindings: {
		DB: D1Database;
		STAGE: string;
		RESEND_API_KEY?: string;
		RESEND_FROM?: string;
		TEAM_AUTH?: string;
		TEAM_LIMIT?: RateLimit;
		LOCAL_ADMIN_EMAIL?: string;
		LOCAL_ADMIN_HASH?: string;
	};
};
const key = "rivon_local_session";
const path = "/api/local";
const lifetime = 3600;
const sessions = new Map<
	string,
	{ expires: number; grant: string | null; member?: number }
>();
let failures = 0,
	reset = 0;
const input = z.strictObject({
	email: z.email({ pattern: z.regexes.html5Email }).max(254),
	password: z
		.string()
		.min(1)
		.max(72)
		.refine((v) => new TextEncoder().encode(v).length <= 72),
});
export async function access(c: Context<Environment>) {
	if (c.env.STAGE === "demo") {
		const session = await teamSession(c);
		if (session?.principal === "owner") return "owner";
		return session?.grant_id &&
			(await review(c.env.DB).validGrant(session.grant_id))
			? "admin"
			: null;
	}
	const token = getCookie(c, key);
	if (!token) return null;
	const session = sessions.get(token);
	if (!session || session.expires <= Date.now()) return null;
	if (session.member && !session.grant) return null;
	if (session.grant === null) return "owner";
	if (await review(c.env.DB).validGrant(session.grant)) return "admin";
	sessions.delete(token);
	return null;
}
export async function member(c: Context<Environment>) {
	if (c.env.STAGE === "demo") return (await teamSession(c))?.member_id;
	const session = sessions.get(getCookie(c, key) ?? "");
	return session && session.expires > Date.now() ? session.member : undefined;
}
export async function startSession(
	c: Context<Environment>,
	grant: string | null,
	member?: number,
) {
	if (c.env.STAGE === "demo") return openTeam(c, grant, member);
	const now = Date.now();
	for (const [id, session] of sessions)
		if (
			session.expires <= now ||
			(session.grant === grant && session.member === member)
		)
			sessions.delete(id);
	sessions.delete(getCookie(c, key) ?? "");
	const token = crypto.randomUUID();
	sessions.set(token, { expires: now + lifetime * 1000, grant, member });
	setCookie(c, key, token, {
		httpOnly: true,
		sameSite: "Strict",
		path,
		maxAge: lifetime,
		secure: new URL(c.req.url).protocol === "https:",
	});
}
export async function login(c: Context<Environment>) {
	if (c.env.STAGE === "demo") {
		const parsed = input.safeParse(await c.req.json().catch(() => null));
		if (!parsed.success || !/^[a-f0-9]{64}$/.test(parsed.data.password))
			return c.json({ error: "Invalid sign-in details." }, 400);
		return teamLogin(c, parsed.data.email.toLowerCase(), parsed.data.password);
	}
	const now = Date.now();
	if (now >= reset) {
		failures = 0;
		reset = now + 60000;
	}
	if (failures >= 5)
		return c.json({ error: "Too many attempts. Wait one minute." }, 429);
	failures++;
	const parsed = input.safeParse(await c.req.json().catch(() => null));
	const { LOCAL_ADMIN_EMAIL: email, LOCAL_ADMIN_HASH: hash } = c.env;
	if (!hash || !email)
		return c.json(
			{ error: "Local administrator has not been configured." },
			503,
		);
	if (!parsed.success)
		return c.json({ error: "Incorrect email or password." }, 401);
	const name = parsed.data.email.toLowerCase();
	const owner = name === email.toLowerCase();
	const account = owner ? null : await review(c.env.DB).credential(name);
	const matches = await compare(
		parsed.data.password,
		owner
			? await review(c.env.DB).ownerPassword(name, hash)
			: (account?.password_hash ?? hash),
	);
	if (!matches || (!owner && !account))
		return c.json({ error: "Incorrect email or password." }, 401);
	failures = 0;
	const grant = account?.grant_id ?? null;
	await startSession(c, grant, account?.id);
	return c.json({
		authenticated: owner || !!grant,
		status: account?.status ?? "approved",
	});
}
export function invalidateLocal(id?: number) {
	for (const [token, session] of sessions)
		if (session.member === id) sessions.delete(token);
}
export async function logout(c: Context<Environment>) {
	if (c.env.STAGE === "demo") {
		await closeTeam(c);
		return c.json({ authenticated: false });
	}
	sessions.delete(getCookie(c, key) ?? "");
	deleteCookie(c, key, { path });
	return c.json({ authenticated: false });
}
