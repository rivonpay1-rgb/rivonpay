import Integration from "../Integration";
import QR from "./QR";
import { useState } from "react";
import { Card, Field } from "../common/ui";
import { Docs } from "../../pages/public/Info";
export default function Api() {
	const [path, set] = useState("/api/health"),
		[response, show] = useState(""),
		[busy, wait] = useState(false);
	async function run() {
		wait(true);
		try {
			const res = await fetch(path);
			show(JSON.stringify(await res.json(), null, 2));
		} catch {
			show("Could not reach the sandbox. Try again.");
		} finally {
			wait(false);
		}
	}
	return (
		<>
			<Integration />
			<QR />
			<Card>
				<h3>Sandbox endpoints</h3>
				<p>These sample endpoints are read-only.</p>
				<div className="row flex-wrap">
					<Field label="Test endpoint">
						<select
							disabled={busy}
							value={path}
							onChange={(e) => {
								set(e.target.value);
								show("");
							}}
						>
							{[
								"/api/health",
								"/api/demo/checkout?amount=245000&reference=DEMO-1042&profile=Sandbox+A",
								"/api/demo/admin/overview",
								"/api/demo/admin/merchants",
								"/api/demo/merchant/transactions/RP-1042",
							].map((x) => (
								<option key={x}>{x}</option>
							))}
						</select>
					</Field>
					<button
						className="btn self-end"
						type="button"
						disabled={busy}
						onClick={run}
					>
						{busy ? "Running…" : "Run request"}
					</button>
				</div>
				<pre aria-live="polite" className="max-h-72 overflow-auto">
					{response}
				</pre>
			</Card>
			<Docs />
		</>
	);
}
