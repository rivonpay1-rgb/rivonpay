import { money } from "../common/ui";
import type { Summary } from "../../types/demo";
export function platform(s: Summary) {
	return {
		"Total demo merchants": s.merchants,
		"Active demo merchants": s.active,
		"Transaction volume": money(s.trend.reduce((n, x) => n + x.volume, 0)),
		"Successful transactions": s.successful,
		"Pending settlements": money(s.waiting),
		"Estimated commission": money(s.revenue),
	};
}
