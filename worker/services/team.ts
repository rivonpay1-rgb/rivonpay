import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Context } from "hono";
import type { Environment } from "./localAdmin";
import { review } from "../repositories/review";
const bytes = new TextEncoder();
const cookie = "__Host-rivon_team";
const hex = (value: ArrayBuffer) =>
	Array.from(new Uint8Array(value), (b) =>
		b.toString(16).padStart(2, "0"),
	).join("");
export function settings(c: Context<Environment>) {
	return JSON.parse(c.env.TEAM_AUTH ?? "{}") as {
		email: string;
		pepper: string;
		verifier: string;
	};
}
async function signature(
	c: Context<Environment>,
	email: string,
	password: string,
) {
	const key = await crypto.subtle.importKey(
		"raw",
		bytes.encode(settings(c).pepper),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign", "verify"],
	);
	return { key, message: bytes.encode(`${email.toLowerCase()}:${password}`) };
}
export async function verifier(
	c: Context<Environment>,
	email: string,
	password: string,
) {
	const { key, message } = await signature(c, email, password);
	return hex(await crypto.subtle.sign("HMAC", key, message));
}
async function digest(value: string) {
	return hex(await crypto.subtle.digest("SHA-256", bytes.encode(value)));
}
export async function teamSession(c: Context<Environment>) {
	const token = getCookie(c, cookie);
	if (!token) return null;
	return c.env.DB.prepare(
		"SELECT principal,grant_id,member_id FROM demo_sessions WHERE token_hash=? AND expires>unixepoch()",
	)
		.bind(await digest(token))
		.first<{
			principal: string;
			grant_id: string | null;
			member_id: number | null;
		}>();
}
export async function closeTeam(c: Context<Environment>, clear = true) {
	const token = getCookie(c, cookie);
	if (token)
		await c.env.DB.prepare("DELETE FROM demo_sessions WHERE token_hash=?")
			.bind(await digest(token))
			.run();
	if (clear) deleteCookie(c, cookie, { secure: true, path: "/" });
}
export async function openTeam(
	c: Context<Environment>,
	grant: string | null,
	id?: number,
) {
	await closeTeam(c, false);
	const token = crypto.randomUUID() + crypto.randomUUID();
	await c.env.DB.prepare(
		"INSERT OR REPLACE INTO demo_sessions(token_hash,principal,grant_id,member_id,expires) VALUES(?,?,?,?,unixepoch()+3600)",
	)
		.bind(await digest(token), id ? `user:${id}` : "owner", grant, id ?? null)
		.run();
	setCookie(c, cookie, token, {
		secure: true,
		httpOnly: true,
		sameSite: "Strict",
		path: "/",
		maxAge: 3600,
	});
}
export async function teamLogin(
	c: Context<Environment>,
	email: string,
	password: string,
) {
	const config = settings(c);
	const owner = email === config.email;
	const account = owner ? null : await review(c.env.DB).credential(email);
	const stored = owner
		? await review(c.env.DB).ownerPassword(email, config.verifier)
		: (account?.password_hash ?? config.verifier);
	const { key, message } = await signature(c, email, password);
	const match = await crypto.subtle.verify(
		"HMAC",
		key,
		Uint8Array.from(stored.match(/../g) ?? [], (v) => Number.parseInt(v, 16)),
		message,
	);
	if (!match || (!owner && !account))
		return c.json({ error: "Incorrect email or password." }, 401);
	await openTeam(c, account?.grant_id ?? null, account?.id);
	return c.json({
		authenticated: owner || !!account?.grant_id,
		status: account?.status ?? "approved",
	});
}
