import Telegram from "./Telegram";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Card, Field, Notice, Status, money } from "../common/ui";
import { useDemo } from "../../hooks/useDemo";
import { useReview } from "../../hooks/useReview";

import type { RecordRow } from "../../types/demo";
function Profiles() {
	const { authorized, profiles, save, error, busy } = useReview();
	return (
		<Card>
			<h3>Payment profiles</h3>
			<p>
				One active profile labels new sandbox QR codes. Existing QR links keep
				their original profile. No bank details are stored.
			</p>
			{profiles.map((p) => (
				<div className="row flex-wrap justify-between py-3" key={p.id}>
					<b>{p.label}</b>
					{p.active ? (
						<Status value="active" />
					) : (
						<button
							type="button"
							disabled={!authorized || busy}
							onClick={() => save({ action: "activate", id: p.id })}
						>
							Make active
						</button>
					)}
				</div>
			))}
			{authorized ? (
				<form
					className="row flex-wrap mt-4"
					onSubmit={(e) => {
						e.preventDefault();
						save({
							action: "add",
							label: new FormData(e.currentTarget).get("label"),
						});
					}}
				>
					<input
						name="label"
						required
						aria-label="Profile name"
						pattern="Sandbox [A-Za-z0-9 ]{1,24}"
						title="Sandbox followed by a fictional label"
						defaultValue="Sandbox C"
					/>
					<button type="submit" disabled={busy}>
						Add profile
					</button>
				</form>
			) : (
				<small>Sign in to manage profiles</small>
			)}
			{error && <Notice>{error}</Notice>}
		</Card>
	);
}
export default function Accounts({ details }: { details: boolean }) {
	const [params, setParams] = useSearchParams();
	const [q, search] = useState(""),
		[status, filter] = useState(""),
		[decline, choose] = useState(0);
	const [savedFee, showFee] = useState("");
	const [issued, issue] = useState<{ email: string; password: string }>();
	const { owner, supportTelegram, applications, save, error, busy } =
		useReview();
	const { result, error: loadError } = useDemo<RecordRow[]>(
		"admin/merchants?limit=50",
	);
	if (!result) return <Notice>{loadError ?? "Loading accounts…"}</Notice>;
	const users = [
		...applications.map((a) => ({
			...a,
			key: `A${a.id}`,
			info: {
				Role: a.grant_id ? "Admin" : "Merchant",
				Category: a.category,
				"Email verified (UTC)": a.email_verified_at ?? "Legacy account",
				"Integration website": a.website ?? "Not supplied",
				"Terms accepted (UTC)": a.accepted_at
					? `${a.terms_version} · ${a.accepted_at}`
					: "Legacy application",
				"Submitted UTC": a.created_at,
				"Updated UTC": a.updated_at,
				"Decision reason": a.reason || "—",
			},
		})),
		...result.data.map((r) => ({
			id: 0,
			grant_id: null,
			fee_bps: 0,
			key: r.id,
			company: r.company,
			email: `merchant@${r.website}`,
			status: r.status,
			telegram: "—",
			created_at: "Seed data",
			reason: "",
			info: {
				Website: r.website,
				"Example pricing": `${r.bps / 100}%`,
				Transactions: r.count,
				"Gross volume": money(r.amount),
			},
		})),
	];
	const user = users.find((u) => u.key === params.get("id")) ?? users[0];
	if (!user) return <Notice>No accounts found.</Notice>;
	if (details)
		return (
			<>
				<Profiles />
				<Field label="Merchant account">
					<select
						value={user.key}
						onChange={(e) => setParams({ id: e.target.value })}
					>
						{users.map((u) => (
							<option key={u.key} value={u.key}>
								{u.company}
							</option>
						))}
					</select>
				</Field>
				<Card>
					<div className="row flex-wrap justify-between">
						<h3 className="break-all">{user.company}</h3>
						<Status value={user.status} />
					</div>
					<dl className="grid sm:grid-cols-2 gap-6 mt-8">
						{Object.entries({
							"Account ID": user.key,
							Email: user.email,
							Telegram: user.telegram,
							...user.info,
						}).map(([k, v]) => (
							<div key={k}>
								<dt className="text-sm text-slate-400">{k}</dt>
								<dd className="mt-1 break-all">{v}</dd>
							</div>
						))}
					</dl>
				</Card>
				<Link className="text-emerald-300" to="/demo/admin/users-tool">
					← All users
				</Link>
			</>
		);
	const matches = users.filter(
		(u) =>
			(!status || status === u.status) &&
			[u.company, u.key, u.email, u.telegram]
				.join(" ")
				.toLowerCase()
				.includes(q.trim().toLowerCase()),
	);
	return (
		<Card>
			<div className="row flex-wrap mb-4">
				<h3 className="mr-auto">All users · {users.length}</h3>
				<Status value="pending" />
				{applications.filter((a) => a.status === "pending").length}
				<input
					aria-label="Search users"
					placeholder="Name, ID, Telegram, email"
					value={q}
					onChange={(e) => search(e.target.value)}
				/>
				<select
					aria-label="Account status"
					onChange={(e) => filter(e.target.value)}
				>
					<option value="">All statuses</option>
					{["pending", "approved", "declined", "active", "inactive"].map(
						(x) => (
							<option key={x}>{x}</option>
						),
					)}
				</select>
			</div>
			{error && <Notice>{error}</Notice>}
			{owner && <Telegram handle={supportTelegram ?? ""} />}
			{owner && issued && (
				<div role="status" className="card mb-5">
					<h3>Admin access granted</h3>
					<p>
						Sign in with {issued.email} and this sandbox password. It is shown
						only here. No message was sent.
					</p>
					<code className="block break-all mb-4">{issued.password}</code>
					<button type="button" onClick={() => issue(undefined)}>
						Dismiss password
					</button>
				</div>
			)}
			<p className="my-4 text-sm text-slate-300">
				{owner
					? "Set a fee before or after approval. Save the fee separately. Only future successful payments use the new rate."
					: "Only the account owner can edit transaction fees."}
			</p>
			<div role="status" className="text-emerald-300">
				{savedFee}
			</div>
			{!matches.length ? (
				<Notice>No matching users.</Notice>
			) : (
				<div className="overflow-auto">
					<table>
						<thead>
							<tr>
								{[
									"Business",
									"Telegram",
									"Registered UTC",
									"Role",
									"Status",
									"Transaction fee (%)",
									"Action",
								].map((k) => (
									<th key={k}>{k}</th>
								))}
							</tr>
						</thead>
						<tbody>
							{matches.map((u) => (
								<tr key={u.key}>
									<td>
										<b>{u.company}</b>
										<br />
										{u.email}
										<br />
										<Link
											className="text-emerald-300"
											to={`/demo/admin/account-details?id=${u.key}`}
										>
											View account →
										</Link>
									</td>
									<td>{u.telegram}</td>
									<td>{u.created_at}</td>
									<td>
										{u.grant_id
											? "Admin"
											: u.status === "approved" || !u.id
												? "Merchant"
												: "—"}
									</td>
									<td>
										<Status value={u.status} />
									</td>
									<td>
										{u.id > 0 &&
										(u.status === "approved" || u.status === "pending") ? (
											owner ? (
												<form
													className="grid gap-1 min-w-28"
													key={u.fee_bps}
													onSubmit={async (e) => {
														e.preventDefault();
														const bps = Math.round(
															Number(new FormData(e.currentTarget).get("fee")) *
																100,
														);
														if (
															bps !== u.fee_bps &&
															confirm(
																`Set ${u.company} to ${(bps / 100).toFixed(2)}% for future successful payments?`,
															)
														) {
															showFee("");
															const saved = await save({
																action: "fee",
																id: u.id,
																bps,
																previous: u.fee_bps,
															});
															if (saved)
																showFee(
																	`Saved ${(bps / 100).toFixed(2)}% for ${u.company}.`,
																);
														}
													}}
												>
													<label className="row">
														<input
															aria-label={`Fee for ${u.company}`}
															name="fee"
															type="number"
															required
															min="0"
															max="100"
															step="0.01"
															defaultValue={(u.fee_bps / 100).toFixed(2)}
														/>
														%
													</label>
													<button
														className="text-emerald-300"
														type="submit"
														disabled={busy}
													>
														Save fee
													</button>
												</form>
											) : (
												`${(u.fee_bps / 100).toFixed(2)}%`
											)
										) : !u.id ? (
											"Sample"
										) : (
											"—"
										)}
									</td>
									<td>
										{owner && u.status === "approved" ? (
											<button
												type="button"
												disabled={busy}
												onClick={async () => {
													const action = u.grant_id
														? "Remove admin access for"
														: "Grant admin access to";
													if (
														!window.confirm(
															action +
																" " +
																u.email +
																"?" +
																(u.grant_id
																	? " Their current admin session will stop working."
																	: " They can review applications and manage profiles."),
														)
													)
														return;
													issue(undefined);
													const result = await save(
														u.grant_id
															? {
																	action: "revoke",
																	id: u.id,
																	grantId: u.grant_id,
																}
															: { action: "grant", id: u.id },
													);
													if (result?.password)
														issue({
															email: u.email,
															password: result.password,
														});
												}}
											>
												{u.grant_id ? "Remove Admin" : "Make Admin"}
											</button>
										) : u.status !== "pending" ? (
											u.reason || "—"
										) : decline === u.id ? (
											<form
												className="grid gap-2"
												onSubmit={(e) => {
													e.preventDefault();
													save({
														action: "decline",
														id: u.id,
														reason: new FormData(e.currentTarget).get("reason"),
													});
													choose(0);
												}}
											>
												<select
													name="reason"
													aria-label="Decline reason"
													required
													defaultValue=""
												>
													<option value="">Choose reason</option>
													<option>Missing information</option>
													<option>Duplicate business</option>
													<option>Unsupported category</option>
												</select>
												<button type="submit" disabled={busy}>
													Confirm decline
												</button>
												<button type="button" onClick={() => choose(0)}>
													Cancel
												</button>
											</form>
										) : (
											<div className="row">
												<button
													type="button"
													disabled={busy}
													onClick={() => save({ action: "approve", id: u.id })}
												>
													Approve
												</button>
												<button
													type="button"
													disabled={busy}
													onClick={() => choose(u.id)}
												>
													Decline
												</button>
											</div>
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</Card>
	);
}
