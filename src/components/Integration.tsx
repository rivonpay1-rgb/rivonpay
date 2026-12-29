import { useEffect, useState } from "react";
import { Card, Field } from "./common/ui";
type EventSample = { body: string; signature: string };
type State = {
	keys?: { api_key: string; enabled: number; hook_url: string };
	secret?: string;
	webhook_secret?: string;
	events: EventSample[];
};
async function request(body?: unknown) {
	const r = await fetch(
		"/api/local/integration",
		body
			? {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(body),
				}
			: {},
	);
	const result = (await r.json()) as State & { error?: string };
	if (!r.ok) throw Error(result.error || "Integration unavailable");
	return result as State;
}
export default function Integration() {
	const [data, set] = useState<State>(),
		[message, report] = useState(""),
		[busy, wait] = useState(false);
	useEffect(() => {
		let active = true;
		request()
			.then((v) => {
				if (active) set(v);
			})
			.catch((e) => {
				if (active) report(e.message);
			});
		return () => {
			active = false;
		};
	}, []);
	async function update(body?: unknown) {
		wait(true);
		report("");
		try {
			const next = await request(body);
			set(next);
			report("Settings refreshed.");
		} catch (e) {
			report((e as Error).message);
		} finally {
			wait(false);
		}
	}
	async function replay(event: EventSample) {
		const bytes = new TextEncoder();
		const key = await crypto.subtle.importKey(
			"raw",
			bytes.encode(data?.webhook_secret),
			{ name: "HMAC", hash: "SHA-256" },
			false,
			["verify"],
		);
		const ok = await crypto.subtle.verify(
			"HMAC",
			key,
			Uint8Array.from(event.signature.match(/../g) ?? [], (v) =>
				Number.parseInt(v, 16),
			),
			bytes.encode(event.body),
		);
		report(
			ok
				? "Local replay passed. Signature verified."
				: "Signature mismatch. Check for key rotation.",
		);
	}
	return (
		<Card>
			<h3>API &amp; webhooks</h3>
			<p>Sandbox credentials · Only simulated payments</p>
			{data && (
				<div className="grid gap-4 min-w-0 break-all">
					{data.keys && (
						<>
							<code>X-Api-Key · {data.keys.api_key}</code>
							{data.secret && (
								<div>
									<strong>Save this secret now. It appears once.</strong>
									<br />
									<code>X-Api-Secret · {data.secret}</code>
								</div>
							)}
							<details>
								<summary>Reveal webhook signing secret</summary>
								<code>{data.webhook_secret}</code>
							</details>
						</>
					)}
					<button
						type="button"
						disabled={busy}
						className="btn justify-self-start"
						onClick={() => {
							if (
								!data.keys ||
								confirm(
									"Replace both secrets immediately? Old integrations will stop working.",
								)
							)
								update({ action: "rotate" });
						}}
					>
						{data.keys ? "Rotate credentials" : "Generate test credentials"}
					</button>
					{data.keys && (
						<>
							<form
								key={data.keys.hook_url + data.keys.enabled}
								className="grid gap-3"
								onSubmit={(e) => {
									e.preventDefault();
									const f = new FormData(e.currentTarget);
									update({
										action: "configure",
										url: f.get("url"),
										enabled: f.has("enabled"),
									});
								}}
							>
								<Field label="Simulated webhook destination">
									<input
										type="url"
										name="url"
										required
										defaultValue={data.keys.hook_url}
										placeholder="https://example.com/events"
									/>
								</Field>
								<label>
									<input
										type="checkbox"
										style={{ width: "auto" }}
										name="enabled"
										defaultChecked={!!data.keys.enabled}
									/>{" "}
									Capture signed events
								</label>
								<small>
									No network delivery. Use a sample URL without tokens.
								</small>
								<button
									className="btn justify-self-start"
									disabled={busy}
									type="submit"
								>
									Save webhook settings
								</button>
							</form>
							<div className="row justify-between">
								<h3>Recent events</h3>
								<button type="button" disabled={busy} onClick={() => update()}>
									Refresh
								</button>
							</div>
							{!data.events.length && (
								<p>
									Simulate a checkout with event capture enabled, then refresh.
								</p>
							)}
							{data.events.map((event) => (
								<details key={event.signature}>
									<summary>
										{JSON.parse(event.body).event} ·{" "}
										{JSON.parse(event.body).order_no}
									</summary>
									<pre className="whitespace-pre-wrap">{event.body}</pre>
									<p>X-RivonPay-Signature · {event.signature}</p>
									<button
										type="button"
										className="text-emerald-300"
										onClick={() => replay(event)}
									>
										Replay and verify locally
									</button>
								</details>
							))}
						</>
					)}
				</div>
			)}
			<div role="status">{message}</div>
		</Card>
	);
}
