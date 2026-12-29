import Integration from "../../components/Integration";
import Transactions from "../../components/charts/Transactions";
import { useState } from "react";
import { Overview } from "../../components/merchant/Overview";
import { Card, money } from "../../components/common/ui";
import { Table } from "../../components/common/Table";
import { Docs, Practice } from "../public/Info";
import type { Summary } from "../../types/demo";
const day = (ago: number) =>
	new Date(Date.now() - ago * 86400000).toISOString().slice(0, 10);
function merchant(s: Summary) {
	return {
		"Total collections": money(s.collections),
		"Successful payments": s.successful,
		"Failed payments": s.failed,
		"Pending payments": s.pending,
		"Settled amount": money(s.settled),
		"Pending settlement": money(s.waiting),
	};
}
export default function Workspace({
	page,
	admin,
}: {
	page: string;
	admin?: (s: Summary) => Record<string, string | number>;
}) {
	const [range, set] = useState("7"),
		[from, start] = useState(day(6)),
		[to, end] = useState(day(0));
	const role = admin ? "admin" : "merchant";
	if (page === "api-integration")
		return (
			<>
				<Integration />
				<Docs />
			</>
		);
	if (page === "settings")
		return (
			<Card>
				{admin
					? "Platform demo · Public read-only access · Pricing examples configured in seed data"
					: "Fern Studio · fern.example · Active demo merchant · INR · UTC"}
			</Card>
		);
	if (page === "support") return <Practice />;
	if (page === "merchants") return <Table role={role} kind="merchants" />;
	const dates = `&from=${from}&to=${to}`,
		reports = page.endsWith("reports");
	return (
		<>
			<div className="row flex-wrap">
				<select
					aria-label="Period"
					value={range}
					onChange={(e) => {
						const v = e.target.value;
						set(v);
						if (v !== "custom") {
							start(day(Number(v) - 1));
							end(day(0));
						}
					}}
				>
					<option value="1">Today</option>
					<option value="7">Last 7 days</option>
					<option value="30">Last 30 days</option>
					<option value="custom">Custom range</option>
				</select>
				{range === "custom" && (
					<>
						<input
							aria-label="From"
							type="date"
							value={from}
							onChange={(e) => start(e.target.value)}
						/>
						<input
							aria-label="To"
							type="date"
							value={to}
							onChange={(e) => end(e.target.value)}
						/>
					</>
				)}
				<small>UTC · up to 366 days</small>
			</div>
			{!from ||
			!to ||
			from > to ||
			Date.parse(to) - Date.parse(from) > 365 * 86400000 ? (
				<p>Choose a valid range within 366 days.</p>
			) : (
				<>
					{page === "transactions" && (
						<Transactions role={role} dates={dates} />
					)}
					{(page === "overview" || reports) && (
						<Overview role={role} dates={dates} metrics={admin ?? merchant} />
					)}
					{(reports
						? ["transactions", "settlements"]
						: [page === "overview" ? "transactions" : page]
					).map((kind) => (
						<Table key={kind + dates} role={role} kind={kind} dates={dates} />
					))}
				</>
			)}
		</>
	);
}
