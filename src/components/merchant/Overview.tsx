import Profit from "../admin/Profit";
import { useDemo } from "../../hooks/useDemo";
import { Analytics } from "../charts/Analytics";
import { Card, Notice } from "../common/ui";
import type { Summary } from "../../types/demo";
export function Overview({
	role,
	dates,
	metrics,
}: {
	role: string;
	dates: string;
	metrics: (s: Summary) => Record<string, string | number>;
}) {
	const { result, error } = useDemo<Summary>(
		`${role}/overview?${dates.slice(1)}`,
	);
	if (!result) return <Notice>{error ?? "Loading metrics…"}</Notice>;
	return (
		<>
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
				{Object.entries(metrics(result.data)).map(([k, v]) => (
					<Card key={k}>
						<small>{k}</small>
						<strong className="block text-2xl mt-2">{v}</strong>
					</Card>
				))}
			</div>
			{role === "admin" && <Profit data={result.data} />}
			{result.data.trend.length ? (
				<Analytics data={result.data} />
			) : (
				<Notice>No payments in this period.</Notice>
			)}
		</>
	);
}
