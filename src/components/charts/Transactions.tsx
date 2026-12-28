import {
	BarChart,
	Bar,
	XAxis,
	ResponsiveContainer,
	Tooltip,
	Legend,
} from "recharts";
import { useDemo } from "../../hooks/useDemo";
import { Card, Notice } from "../common/ui";
import { Analytics } from "./Analytics";
import type { Summary } from "../../types/demo";
export default function Transactions({
	role,
	dates,
}: {
	role: string;
	dates: string;
}) {
	const { result, error } = useDemo<Summary>(
		`${role}/overview?${dates.slice(1)}`,
	);
	if (!result) return <Notice>{error || "Loading trends…"}</Notice>;
	if (!result.data.trend.length)
		return <Notice>No payments for this period.</Notice>;
	return (
		<>
			<small>
				Charts cover the selected dates. Search and status filters apply to the
				table.
			</small>
			<Analytics data={result.data} />
			<Card>
				<h3>Daily payment counts</h3>
				<ResponsiveContainer width="100%" height={225}>
					<BarChart data={result.data.trend}>
						<XAxis
							dataKey="day"
							tickFormatter={(d) => d.slice(5)}
							fontSize={12}
							stroke="#94a3b8"
						/>
						<Tooltip
							contentStyle={{ background: "#111b24" }}
							cursor={{ fill: "#ffffff08" }}
						/>
						<Legend />
						<Bar dataKey="successful" stackId="a" fill="#34d399" />
						<Bar dataKey="pending" stackId="a" fill="#fbbf24" />
						<Bar dataKey="failed" stackId="a" fill="#fb7185" />
					</BarChart>
				</ResponsiveContainer>
			</Card>
		</>
	);
}
