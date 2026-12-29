import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Card } from "../../components/common/ui";
type Result = { amount: string; status: string; error?: string };
export default function Pay() {
	const { id } = useParams();
	const path = `/api/v1/checkout/${id}`;
	const [data, set] = useState<{ amount: string; status: string }>(),
		[error, report] = useState(""),
		[busy, wait] = useState(false);
	useEffect(() => {
		let active = true;
		fetch(path)
			.then((r) => r.json<Result>())
			.then((v) => {
				if (active) {
					if (v.error) report(v.error);
					else set(v);
				}
			})
			.catch(() => report("Checkout unavailable"));
		return () => {
			active = false;
		};
	}, [path]);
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
							<QRCodeSVG
								className="bg-white p-2"
								size={180}
								value={location.origin + location.pathname}
							/>
							<h3>
								₹{data.amount} · {data.status}
							</h3>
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
