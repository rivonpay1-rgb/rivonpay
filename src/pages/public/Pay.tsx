import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Card } from "../../components/common/ui";
type Result = {
	adjustment: number;
	mode: string;
	requested_amount: string;
	expires_at: string;
	amount: string;
	status: string;
	error?: string;
};
export default function Pay() {
	const { id } = useParams();
	const path = `/api/v1/checkout/${id}`;
	const [data, set] = useState<Result>(),
		[error, report] = useState(""),
		[busy, wait] = useState(false);
	useEffect(() => {
		if (busy) return;
		let active = true;
		let timer: number;
		async function refresh() {
			try {
				const v = await (await fetch(path)).json<Result>();
				if (!active) return;
				report(v.error ?? "");
				if (!v.error) set(v);
				if (v.mode === "random_qr" && ["pending", "failed"].includes(v.status))
					timer = window.setTimeout(refresh, 5000);
			} catch {
				if (active) {
					report("Checkout unavailable. Retrying…");
					timer = window.setTimeout(refresh, 10000);
				}
			}
		}
		void refresh();
		return () => {
			active = false;
			clearTimeout(timer);
		};
	}, [path, busy]);
	async function simulate(result: string) {
		wait(true);
		try {
			const r = await fetch(path, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ result }),
			});
			const v = await r.json<Result>();
			if (v.error) report(v.error);
			else set(v);
		} catch {
			report("Refresh to check the result.");
		} finally {
			wait(false);
		}
	}
	return (
		<section className="wrap inner">
			<div className="max-w-lg mx-auto">
				<Card>
					<h2>Sandbox checkout</h2>
					<p>No money moves. Scan to open this simulation on another device.</p>
					{error ? (
						<p role="alert">{error}</p>
					) : data ? (
						<>
							{data.mode === "random_qr" && (
								<p>
									Requested ₹{data.requested_amount} · QR adjustment +
									{data.adjustment} paise
								</p>
							)}
							<QRCodeSVG
								className="bg-white p-2"
								size={180}
								value={location.origin + location.pathname}
							/>
							<h3 aria-live="polite">
								₹{data.amount} · {data.status}
							</h3>
							{data.mode === "random_qr" &&
								["pending", "failed"].includes(data.status) && (
									<p>
										Status refreshes every 5 seconds until{" "}
										{new Date(data.expires_at).toLocaleTimeString()}. Simulate
										success to issue a fictional receipt.
									</p>
								)}
							<div className="row flex-wrap">
								{(data.status === "pending"
									? ["success", "failed", "extra"]
									: data.status === "failed"
										? ["success"]
										: []
								).map((value) => (
									<button
										key={value}
										type="button"
										disabled={busy}
										className="btn"
										onClick={() => simulate(value)}
									>
										Simulate {value}
									</button>
								))}
							</div>
						</>
					) : (
						"Loading…"
					)}
				</Card>
			</div>
		</section>
	);
}
