import { useState, useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Card, Field, money } from "../common/ui";
import { useReview } from "../../hooks/useReview";
export default function QR() {
	const { profiles, error } = useReview(),
		profile = profiles.find((p) => p.active);
	const canvas = useRef<HTMLCanvasElement>(null);
	const [qr, set] = useState<{
			url: string;
			amount: number;
			reference: string;
			profile: string;
		}>(),
		[msg, notify] = useState("");
	return (
		<Card>
			<h3>Generate a demo payment QR</h3>
			<p>
				Active profile · {profile?.label || error || "Loading…"}. Scanning opens
				a simulated checkout. No funds move.
			</p>
			<form
				className="grid gap-4 sm:grid-cols-2"
				onChange={() => {
					set(undefined);
					notify("");
				}}
				onSubmit={async (e) => {
					e.preventDefault();
					if (!profile) return;
					const fields = new FormData(e.currentTarget);
					const [whole, fraction = ""] = String(fields.get("amount")).split(
						".",
					);
					const params = new URLSearchParams({
						amount: String(
							Number(whole) * 100 + Number(fraction.padEnd(2, "0")),
						),
						reference: String(fields.get("reference")),
						profile: profile.label,
					});
					try {
						const res = await fetch(`/api/demo/checkout?${params}`);
						if (!res.ok) throw Error();
						const { data } = (await res.json()) as {
							data: {
								path: string;
								amount: number;
								reference: string;
								profile: string;
							};
						};
						set({ ...data, url: location.origin + data.path });
						notify("");
					} catch {
						notify("Use ₹0.01–₹1,00,000 and a DEMO reference.");
					}
				}}
			>
				<Field label="Amount (INR)">
					<input
						name="amount"
						required
						inputMode="decimal"
						pattern="[0-9]{1,6}([.][0-9]{1,2})?"
						defaultValue="2450.00"
					/>
				</Field>
				<Field label="Order reference">
					<input
						name="reference"
						required
						defaultValue="DEMO-1042"
						pattern="DEMO-[A-Z0-9]{1,20}"
					/>
				</Field>
				<button
					className="btn justify-center"
					type="submit"
					disabled={!profile}
				>
					Generate QR
				</button>
			</form>
			{qr && (
				<div className="mt-6 row flex-wrap">
					<QRCodeCanvas
						ref={canvas}
						value={qr.url}
						marginSize={4}
						size={240}
						level="M"
						title="Demo checkout QR"
					/>
					<div className="grid gap-3">
						<b>
							{qr.reference} · {money(qr.amount)}
						</b>
						<small>{qr.profile} · Demo only</small>
						<a href={qr.url} className="text-emerald-300">
							Open checkout →
						</a>
						<button
							type="button"
							onClick={() =>
								navigator.clipboard
									.writeText(qr.url)
									.then(() => notify("Link copied"))
									.catch(() => notify("Copy the checkout link manually."))
							}
						>
							Copy link
						</button>
						<button
							type="button"
							onClick={() => {
								if (canvas.current) {
									const link = document.createElement("a");
									link.download = `${qr.reference}.png`;
									link.href = canvas.current.toDataURL();
									link.click();
								}
							}}
						>
							Download PNG
						</button>
					</div>
				</div>
			)}
			{msg && <p role="status">{msg}</p>}
			<small>
				Localhost links work on this computer only. A phone needs a reachable
				demo URL.
			</small>
		</Card>
	);
}
