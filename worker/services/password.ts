import type { Context } from "hono";
import { z } from "zod";
import { hash, compare } from "bcryptjs";
import {
	invalidateLocal,
	member,
	access,
	logout,
	type Environment,
} from "./localAdmin";
import { settings, verifier } from "./team";
import { review } from "../repositories/review";
import { verifyRegistration, type sendMail } from "./codes";
type C = Context<Environment>;

const credentials = z.strictObject({
	email: z.email({ pattern: z.regexes.html5Email }).max(254).toLowerCase(),
	next: z.string().min(8).max(72),
	current: z.string().min(1).max(72).optional(),
	verification: z
		.strictObject({ challenge: z.uuid(), code: z.string().regex(/^\d{6}$/) })
		.optional(),
});
export async function password(c: C, delivery: typeof sendMail) {
	const input = credentials.safeParse(await c.req.json().catch(() => null));
	const hosted = c.env.STAGE === "demo";
	const invalid = () =>
		c.json(
			{ error: "Check your email and current password or sign in again." },
			403,
		);
	if (!input.success)
		return c.json({ error: "Check the email, password and code." }, 400);
	const { email, next, current, verification } = input.data;
	if (
		[next, current].some(
			(value) =>
				value &&
				(hosted
					? !/^[a-f0-9]{64}$/.test(value)
					: new TextEncoder().encode(value).length > 72),
		) ||
		next.trim().length < 8 ||
		next === current ||
		(current && verification)
	)
		return c.json({ error: "Choose a different valid password." }, 400);
	const db = c.env.DB,
		config = hosted
			? settings(c)
			: {
					email: c.env.LOCAL_ADMIN_EMAIL?.toLowerCase(),
					verifier: c.env.LOCAL_ADMIN_HASH,
				};
	const owner = email === config.email;
	const account = owner ? null : await review(db).credential(email);
	const stored =
		owner && config.verifier
			? await review(db).ownerPassword(email, config.verifier)
			: account?.password_hash;
	if (!stored) {
		if (current) return invalid();
		if (verification) return c.json({ error: "Invalid or expired code." }, 400);
		return c.json({ demo: true, data: { challenge: crypto.randomUUID() } });
	}
	if (current) {
		if (
			owner
				? (await access(c)) !== "owner"
				: !account || (await member(c)) !== account.id
		)
			return invalid();
		if (
			!(hosted
				? (await verifier(c, email, current)) === stored
				: await compare(current, stored))
		)
			return invalid();
	} else {
		const response = await verifyRegistration(
			c,
			JSON.stringify(["reset", email, next, stored]),
			email,
			delivery,
			verification?.challenge,
			verification?.code,
			true,
		);
		if (response) return response;
	}
	const value = hosted ? await verifier(c, email, next) : await hash(next, 12);
	const saved = owner
		? await db
				.prepare(
					"INSERT INTO owner_password(email,verifier) VALUES(?,?) ON CONFLICT(email) DO UPDATE SET verifier=excluded.verifier,changed_at=CURRENT_TIMESTAMP WHERE verifier=? RETURNING email",
				)
				.bind(email, value, stored)
				.first()
		: await db
				.prepare(
					"UPDATE demo_applications SET login_hash=? WHERE id=? AND coalesce(login_hash,(SELECT password_hash FROM demo_admin_access WHERE application_id=demo_applications.id))=? RETURNING id",
				)
				.bind(value, account?.id, stored)
				.first();
	if (!saved)
		return c.json({ error: "Password changed elsewhere. Start again." }, 409);
	await db
		.prepare("DELETE FROM demo_sessions WHERE principal=?")
		.bind(owner ? "owner" : `user:${account?.id}`)
		.run();
	await db
		.prepare("DELETE FROM registration_codes WHERE email=?")
		.bind(`reset:${email}`)
		.run();
	if (!hosted) invalidateLocal(account?.id);
	if (current) await logout(c);
	return c.json({ demo: true, data: { changed: true } });
}
