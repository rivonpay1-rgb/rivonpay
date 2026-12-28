import type { Filters } from "../validation/query";
export function validFilters(kind: string, f: Filters) {
	if (kind === "transactions")
		return !f.status || ["successful", "pending", "failed"].includes(f.status);
	return (
		!f.q &&
		(!f.status ||
			f.status === "pending" ||
			f.status === (kind === "settlements" ? "settled" : "completed"))
	);
}
