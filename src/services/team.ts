import { hostedOrigins } from "../config/hosts";
// Keep the expensive password derivation in the browser for the Workers Free sandbox.
// The resulting proof is a credential. Never store it in browser storage or logs.
export const hosted = hostedOrigins.includes(location.origin);
export async function sandboxProof(email: string, password: string) {
	if (!hosted) return password;
	const bytes = new TextEncoder();
	const key = await crypto.subtle.importKey(
		"raw",
		bytes.encode(password),
		"PBKDF2",
		false,
		["deriveBits"],
	);
	const bits = await crypto.subtle.deriveBits(
		{
			name: "PBKDF2",
			hash: "SHA-256",
			iterations: 600000,
			salt: bytes.encode(`rivonpay-demo/v1/${email.toLowerCase()}`),
		},
		key,
		256,
	);
	return Array.from(new Uint8Array(bits), (b) =>
		b.toString(16).padStart(2, "0"),
	).join("");
}
