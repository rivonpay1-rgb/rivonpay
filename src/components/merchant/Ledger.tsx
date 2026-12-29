import { useEffect, useState } from "react";
import { ArrowDownLeft, Clock3, CalendarDays, RefreshCw } from "lucide-react";
import { Card, Notice, Status } from "../common/ui";
type Row = {
	order_no: string;
	order_id: string;
	paid: number | null;
	created: number;
	paise: number;
	applied_bps: number;
	fee_paise: number;
	status: string;
};
type Data = {
	today: number;
	yesterday: number;
	week: number;
	gross: number;
	fees: number;
	withdrawn: number;
	available: number;
	rate: number;
	total: number;
	held: number;
	rows: Row[];
	items?: {
		day: string;
		payments: number;
		gross: number;
		fees: number;
		reference: string;
		completed: number;
		paise: number;
	}[];
	more?: boolean;
};
const currency = new Intl.NumberFormat("en-IN", {
	style: "currency",
	currency: "INR",
});
const money = (v: number) => currency.format(v / 100);
const time = new Intl.DateTimeFormat("en-IN", {
	dateStyle: "medium",
	timeStyle: "short",
	timeZone: "Asia/Kolkata",
});
export default function Ledger({ view }: { view: string }) {
	const [data, set] = useState<Data>(),
		[page, turn] = useState(1),
		[reload, refresh] = useState(0),
		[error, report] = useState("");
	useEffect(() => {
		const controller = new AbortController();
		report("");
		set(undefined);
		fetch(`/api/local/ledger?page=${page}&view=${view}&refresh=${reload}`, {
			signal: controller.signal,
		})
			.then(async (r) => {
				if (!r.ok) throw Error();
				const value = await r.json<Data>();
				if (!controller.signal.aborted) set(value);
			})
			.catch(() => {
				if (!controller.signal.aborted)
					report("Cannot load your payments. Refresh or sign in again.");
			});
		return () => controller.abort();
	}, [page, reload, view]);
	return (
		<div className="grid gap-5 min-w-0 tabular-nums">
			<div className="row justify-between flex-wrap">
				<small>Sandbox collections · INR · India time</small>
				<button
					type="button"
					className="row text-emerald-300"
					onClick={() => refresh(reload + 1)}
				>
					<RefreshCw size={15} />
					Refresh
				</button>
			</div>
			{error ? (
				<Notice>{error}</Notice>
			) : !data ? (
				<Notice>Loading payments…</Notice>
			) : (
				<>
					<section
						className="rounded-3xl border border-emerald-200/20 p-6 sm:p-8 grid md:grid-cols-2 gap-8 items-center"
						style={{
							background:
								"radial-gradient(ellipse at top left,#17574b,#102426 62%,#10171f)",
						}}
					>
						<div>
							<p className="text-emerald-100">Available balance</p>
							<strong className="block text-3xl sm:text-4xl my-3 tracking-tight break-all">
								{money(data.available)}
							</strong>
							<small>
								Simulated funds · Current fee {(data.rate / 100).toFixed(2)}%
							</small>
						</div>
						<dl className="grid gap-3">
							{(
								[
									["Total payments", data.gross],
									["Transaction fees", data.fees],
									["Already withdrawn", data.withdrawn],
								] as const
							).map(([label, value]) => (
								<div
									key={label}
									className="row justify-between border-b border-white/10 pb-2 flex-wrap"
								>
									<dt>{label}</dt>
									<dd className="font-semibold">
										{label === "Total payments" ? "" : "− "}
										{money(value)}
									</dd>
								</div>
							))}
						</dl>
					</section>
					{view === "overview" && (
						<div className="grid gap-4 sm:grid-cols-3">
							{(
								[
									["Received today", data.today, ArrowDownLeft],
									["Yesterday", data.yesterday, Clock3],
									["Last 7 days", data.week, CalendarDays],
								] as const
							).map(([label, value, Icon]) => (
								<Card key={label}>
									<div className="row text-sm text-slate-300">
										<Icon size={18} color="#74dbac" />
										{label}
									</div>
									<strong className="text-2xl">{money(value)}</strong>
								</Card>
							))}
						</div>
					)}
					<small>
						Gross receipts include successful payments only. The last seven days
						include today. Each fee is fixed at payment confirmation.{" "}
						{data.held > 0 &&
							`${money(data.held)} in extra payments excluded pending review.`}
					</small>
					{data.items ? (
						<Card>
							<h3>
								{view === "reports"
									? "Daily collections · IST"
									: "Completed withdrawals"}
							</h3>
							{data.items.length ? (
								<div className="overflow-auto">
									<table className="w-full whitespace-nowrap">
										<thead>
											<tr>
												{(view === "reports"
													? ["Day", "Payments", "Gross", "Fees", "Net"]
													: ["Reference", "Completed · IST", "Amount"]
												).map((h) => (
													<th key={h}>{h}</th>
												))}
											</tr>
										</thead>
										<tbody>
											{data.items.map((r) =>
												view === "reports" ? (
													<tr key={r.day}>
														<td>{r.day}</td>
														<td>{r.payments}</td>
														<td>{money(r.gross)}</td>
														<td>{money(r.fees)}</td>
														<td>{money(r.gross - r.fees)}</td>
													</tr>
												) : (
													<tr key={r.reference}>
														<td>{r.reference}</td>
														<td>{time.format(r.completed * 1000)}</td>
														<td>{money(r.paise)}</td>
													</tr>
												),
											)}
										</tbody>
									</table>
								</div>
							) : (
								<p>
									{view === "reports"
										? "No successful payments yet."
										: "No completed withdrawals. Live payouts are disabled."}
								</p>
							)}
							<div className="row justify-between">
								<button
									type="button"
									disabled={page === 1}
									onClick={() => turn(page - 1)}
								>
									← Previous
								</button>
								Page {page}
								<button
									type="button"
									disabled={!data.more}
									onClick={() => turn(page + 1)}
								>
									Next →
								</button>
							</div>
						</Card>
					) : (
						<div className="min-w-0 rounded-2xl border border-white/10 overflow-hidden">
							<div className="row justify-between p-5">
								<h3>Payment history</h3>
								<small>{data.total} orders</small>
							</div>
							<div className="overflow-auto">
								<table className="w-full whitespace-nowrap">
									<thead>
										<tr>
											{[
												"Order",
												"Created · IST",
												"Status",
												"Gross",
												"Fee rate",
												"Fee",
												"Net credit",
											].map((h) => (
												<th key={h}>{h}</th>
											))}
										</tr>
									</thead>
									<tbody>
										{data.rows.map((r) => {
											const credited = r.status === "success";
											return (
												<tr key={r.order_id}>
													<td>
														<details>
															<summary className="cursor-pointer font-semibold">
																{r.order_no}
															</summary>
															<small>{r.order_id}</small>
															{r.paid && (
																<div>
																	Confirmed {time.format(r.paid * 1000)}
																</div>
															)}
														</details>
													</td>
													<td>{time.format(r.created * 1000)}</td>
													<td>
														<Status value={r.status} />
													</td>
													<td>{money(r.paise)}</td>
													<td>
														{credited
															? `${(r.applied_bps / 100).toFixed(2)}%`
															: "—"}
													</td>
													<td>{credited ? money(r.fee_paise) : "—"}</td>
													<td className="text-emerald-300">
														{credited ? money(r.paise - r.fee_paise) : "—"}
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
							{!data.rows.length && (
								<p className="p-6">
									No payments yet. Create a sandbox order using API Integration
									to see it here.
								</p>
							)}
							<div className="row justify-between p-5">
								<button
									type="button"
									disabled={page === 1}
									onClick={() => turn(page - 1)}
								>
									← Previous
								</button>
								<small>
									Page {page} of {Math.max(1, Math.ceil(data.total / 20))}
								</small>
								<button
									type="button"
									disabled={page * 20 >= data.total}
									onClick={() => turn(page + 1)}
								>
									Next →
								</button>
							</div>
						</div>
					)}
				</>
			)}
		</div>
	);
}
