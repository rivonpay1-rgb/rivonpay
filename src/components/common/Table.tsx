import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { useDemo } from "../../hooks/useDemo";
import type { RecordRow } from "../../types/demo";
import { money, Notice, Status } from "./ui";
type Column = keyof RecordRow;
const headings = {
	id: "ID",
	merchant_id: "Merchant",
	created_at: "Date and time (UTC)",
	amount: "Amount",
	status: "Status",
	method: "Payment method",
	reference: "Reference",
	company: "Company",
	website: "Website",
	bps: "Example pricing",
	count: "Transactions",
	transaction_id: "Transaction",
};
function format(row: RecordRow, key: Column) {
	return key === "amount"
		? money(row.amount)
		: key === "bps"
			? `${row.bps / 100}%`
			: String(row[key]);
}
function Drawer({ row, close }: { row: RecordRow; close: () => void }) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		ref.current?.showModal();
	}, []);
	return (
		<dialog aria-label="Transaction details" onClose={close} ref={ref}>
			<button
				type="button"
				className="float-right"
				aria-label="Close"
				onClick={() => ref.current?.close()}
			>
				<X />
			</button>
			<h3>Demo transaction</h3>
			{Object.keys(row).map((k) => (
				<p key={k}>
					{headings[k as Column] ?? k}
					<br />
					<span className="text-white">{format(row, k as Column)}</span>
				</p>
			))}
		</dialog>
	);
}
export function Table({
	role,
	kind,
	dates = "",
}: {
	role: string;
	kind: string;
	dates?: string;
}) {
	const [page, set] = useState(1),
		[q, search] = useState(""),
		[status, filter] = useState(""),
		[selected, select] = useState<RecordRow>();
	const tx = kind === "transactions",
		companies = kind === "merchants";
	const cols: Column[] = companies
		? ["company", "website", "status", "bps", "count", "amount"]
		: tx
			? ["id", "created_at", "amount", "status", "method", "reference"]
			: [
					"id",
					"created_at",
					"amount",
					"status",
					kind === "refunds" ? "transaction_id" : "reference",
				];
	if (role === "admin" && !companies) cols.splice(1, 0, "merchant_id");
	const { result, error } = useDemo<RecordRow[]>(
		role +
			"/" +
			kind +
			"?page=" +
			page +
			"&limit=6" +
			dates +
			(q ? `&q=${encodeURIComponent(q)}` : "") +
			(status ? `&status=${status}` : ""),
	);
	const rows = result?.data ?? [];
	function csv() {
		const content = [
			cols.map((c) => headings[c]),
			...rows.map((r) => cols.map((c) => format(r, c))),
		]
			.map((line) => line.map((v) => `"${v.replaceAll('"', '""')}"`).join(","))
			.join("\r\n");
		const link = document.createElement("a");
		link.href = URL.createObjectURL(
			new Blob([`\ufeff${content}`], { type: "text/csv" }),
		);
		link.download = `demo-${kind}.csv`;
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 1000);
	}
	return (
		<div className="card">
			<div className="row flex-wrap mb-5">
				<h3 className="capitalize mr-auto">{kind}</h3>
				{tx && (
					<>
						<input
							maxLength={60}
							aria-label="Search transactions"
							placeholder="Search ID or reference"
							value={q}
							onChange={(e) => {
								search(e.target.value);
								set(1);
							}}
						/>
						<select
							aria-label="Status"
							onChange={(e) => {
								filter(e.target.value);
								set(1);
							}}
						>
							<option value="">All statuses</option>
							<option>successful</option>
							<option>failed</option>
							<option>pending</option>
						</select>
					</>
				)}
				<button type="button" disabled={!rows.length} onClick={csv}>
					<Download className="inline" size={16} /> CSV · this page
				</button>
			</div>
			{!rows.length ? (
				<Notice>
					{error ?? (result ? "No records match." : "Loading records…")}
				</Notice>
			) : (
				<>
					<div className="overflow-auto">
						<table>
							<thead>
								<tr>
									{cols.map((c) => (
										<th key={c}>{headings[c]}</th>
									))}
								</tr>
							</thead>
							<tbody>
								{rows.map((r) => (
									<tr key={r.id}>
										{cols.map((c) => (
											<td key={c}>
												{c === "status" ? (
													<Status value={r.status} />
												) : tx && c === "id" ? (
													<button
														type="button"
														className="text-emerald-300"
														onClick={() => select(r)}
													>
														{r.id}
													</button>
												) : (
													format(r, c)
												)}
											</td>
										))}
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<div className="row flex-wrap mt-5">
						<small className="mr-auto">
							{result?.total} records · Page {page}
						</small>
						<button
							type="button"
							disabled={page === 1}
							onClick={() => set(page - 1)}
						>
							Previous
						</button>
						<button
							type="button"
							disabled={page * 6 >= (result?.total ?? 0)}
							onClick={() => set(page + 1)}
						>
							Next
						</button>
					</div>
				</>
			)}
			{selected && <Drawer row={selected} close={() => select(undefined)} />}
		</div>
	);
}
