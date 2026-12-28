import {
	AreaChart,
	Area,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	PieChart,
	Pie,
} from "recharts";
import type { Summary } from "../../types/demo";
import { Card, money } from "../common/ui";
export function Analytics({ data }: { data: Summary }) {
	const parts = [
		{ name: "Successful", value: data.successful, fill: "#34d399" },
		{ name: "Failed", value: data.failed, fill: "#fb7185" },
		{ name: "Pending", value: data.pending, fill: "#fbbf24" },
	];
	return (
		<div className="charts">
			<Card>
				<h3>Daily transaction volume</h3>
				<small>Gross amount · UTC</small>
				<ResponsiveContainer width="100%" height={210}>
					<AreaChart data={data.trend}>
						<XAxis
							dataKey="day"
							tickFormatter={(d) => d.slice(5)}
							stroke="#94a3b8"
							fontSize={12}
						/>
						<Tooltip
							contentStyle={{ background: "#111b24" }}
							formatter={(n) => money(Number(n))}
						/>
						<Area
							dataKey="volume"
							strokeWidth={3}
							type="monotone"
							stroke="#34d399"
							fill="#34d399"
							fillOpacity={0.12}
							isAnimationActive={false}
						/>
					</AreaChart>
				</ResponsiveContainer>
			</Card>
			<Card>
				<h3>Payment breakdown</h3>
				<ResponsiveContainer width="100%" height={168}>
					<PieChart>
						<Pie
							innerRadius={51}
							outerRadius={72}
							data={parts}
							dataKey="value"
							stroke="none"
							isAnimationActive={false}
						/>
					</PieChart>
				</ResponsiveContainer>
				<div className="flex flex-wrap gap-3 text-xs">
					{parts.map((p) => (
						<span key={p.name} style={{ color: p.fill }}>
							{p.name} {p.value}
						</span>
					))}
				</div>
			</Card>
		</div>
	);
}
