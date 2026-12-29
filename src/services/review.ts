import { hosted } from "./team";
export const editable =
	hosted ||
	(import.meta.env.DEV &&
		["localhost", "127.0.0.1", "[::1]"].includes(location.hostname));
export type Application = {
	id: number;
	fee_bps: number;
	grant_id: string | null;
	company: string;
	website: string | null;
	terms_version: string | null;
	email_verified_at: string | null;
	accepted_at: string | null;
	email: string;
	telegram: string;
	category: string;
	status: string;
	reason: string;
	created_at: string;
	updated_at: string;
};
export type Profile = { id: number; label: string; active: number };
export type Review = {
	supportTelegram?: string;
	owner?: boolean;
	applications: Application[];
	profiles: Profile[];
};
function commandRole(body: Record<string, unknown>) {
	return body.action === "grant" || body.action === "revoke";
}
export async function change(body: Record<string, unknown>) {
	const response = await fetch(
		commandRole(body) ? "/api/local/roles" : "/api/local/review",
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
		},
	);
	const result = (await response.json()) as {
		error?: string;
		data: { challenge?: string; id: number; password?: string };
	};
	if (!response.ok) throw Error(result.error || "Unable to save demo changes.");
	return result.data;
}
