import { emailTemplate } from "./email";
import type { Context } from "hono";
import type { Environment } from "./localAdmin";
import { settings } from "./team";
const bytes = new TextEncoder();
export async function sign(secret: string, input: string) {
	const key = await crypto.subtle.importKey(
		"raw",
		bytes.encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	return Array.from(
		new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes.encode(input))),
		(b) => b.toString(16).padStart(2, "0"),
	).join("");
}
export async function sendMail(
	from: string,
	token: string,
	email: string,
	code: string,
	reset = false,
) {
	const response = await fetch("https://api.resend.com/emails", {
		method: "POST",
		redirect: "manual",
		signal: AbortSignal.timeout(10000),
		headers: {
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			from,
			to: [email],
			html: emailTemplate(code, reset),
			subject: reset
				? "Reset your RivonPay password"
				: "Verify your RivonPay registration",
			text: `Your RivonPay verification code is ${code}. It expires in 10 minutes. Never share it, including with support. If you did not request this, ignore this message.`,
		}),
	});
	return response.ok;
}
export async function verifyRegistration(
	c: Context<Environment>,
	application: string,
	email: string,
	delivery: typeof sendMail,
	challenge?: string,
	code?: string,
	reset = false,
) {
	const recipient = email;
	if (reset) email = `reset:${email}`;
	const { DB, RESEND_API_KEY, RESEND_FROM } = c.env;
	const secret =
		c.env.STAGE === "demo" ? settings(c).pepper : c.env.LOCAL_ADMIN_HASH;
	const unavailable = () =>
		c.json({ error: "Verification email unavailable. Please try later." }, 503);
	if (!secret || !RESEND_API_KEY || !RESEND_FROM) return unavailable();
	const digest = (id: string, value: string) =>
		sign(secret, JSON.stringify(["registration", application, id, value]));
	if (challenge && code) {
		const match = await DB.prepare(
			"UPDATE registration_codes SET attempts=attempts+1 WHERE challenge=? AND email=? AND sent>unixepoch()-600 AND attempts<5 RETURNING digest=? AS valid",
		)
			.bind(challenge, email, await digest(challenge, code))
			.first<{ valid: number }>();
		if (
			match?.valid &&
			(await DB.prepare(
				"DELETE FROM registration_codes WHERE challenge=? RETURNING email",
			)
				.bind(challenge)
				.first())
		)
			return null;
		return c.json(
			{
				error:
					"Invalid or expired code. Request a new one after five attempts.",
			},
			400,
		);
	}
	const id = crypto.randomUUID();
	let random: number;
	do {
		random = crypto.getRandomValues(new Uint32Array(1))[0];
	} while (random >= 4294000000);
	const otp = String(random % 1000000).padStart(6, "0");
	await DB.prepare("DELETE FROM registration_codes WHERE sent<unixepoch()-3600")
		.bind()
		.run();
	const saved =
		await DB.prepare(`INSERT INTO registration_codes(email,challenge,digest,sent,window_start,sends)
 VALUES(?,?,?,unixepoch(),unixepoch(),1) ON CONFLICT(email) DO UPDATE SET
 challenge=excluded.challenge,digest=excluded.digest,sent=excluded.sent,attempts=0,
 sends=CASE WHEN window_start<=unixepoch()-3600 THEN 1 ELSE sends+1 END,
 window_start=CASE WHEN window_start<=unixepoch()-3600 THEN unixepoch() ELSE window_start END
 WHERE sent<=unixepoch()-60 AND (sends<5 OR window_start<=unixepoch()-3600) RETURNING email`)
			.bind(email, id, await digest(id, otp))
			.first();
	if (!saved)
		return c.json(
			{ error: "Wait one minute between codes. Limit five per hour." },
			429,
		);
	if (
		!(await delivery(RESEND_FROM, RESEND_API_KEY, recipient, otp, reset).catch(
			() => false,
		))
	) {
		await DB.prepare("DELETE FROM registration_codes WHERE challenge=?")
			.bind(id)
			.run();
		return unavailable();
	}
	return c.json({ demo: true, data: { challenge: id } });
}
