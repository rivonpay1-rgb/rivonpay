import { useState, useEffect } from "react";
import {
	ShoppingBag,
	ScanLine,
	ReceiptText,
	ChartColumn,
	Pause,
	Play,
	Check,
	ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
const scenes = [
	{
		title: "Create an order",
		description: "Match the checkout amount to a unique order reference.",
		icon: ShoppingBag,
	},
	{
		title: "Simulate checkout",
		description: "Test a successful or failed payment without using a card.",
		icon: ScanLine,
	},
	{
		title: "Verify the status",
		description:
			"Inspect the transaction ID and result before updating an order.",
		icon: ReceiptText,
	},
	{
		title: "Review the day",
		description: "Compare trends and export a page of sample records.",
		icon: ChartColumn,
	},
];
export default function Walkthrough() {
	const [step, select] = useState(0),
		[paused, pause] = useState(
			() => matchMedia("(prefers-reduced-motion: reduce)").matches,
		);
	useEffect(() => {
		if (paused) return;
		const id = setInterval(() => select((v) => (v + 1) % 4), 4000);
		return () => clearInterval(id);
	}, [paused]);
	const Icon = scenes[step].icon;
	return (
		<>
			<section className="wrap split tour">
				<div>
					<div className="kicker">Interactive tour · USD demo</div>
					<h2>
						One order, <em>start to finish.</em>
					</h2>
					{scenes.map((s, i) => (
						<button
							key={s.title}
							type="button"
							className="tour-step"
							aria-pressed={step === i}
							onClick={() => {
								select(i);
								pause(true);
							}}
						>
							<s.icon size={21} />
							<span>
								{s.title}
								<small>{s.description}</small>
							</span>
						</button>
					))}
				</div>
				<div className="movie" data-paused={paused}>
					<div className="row justify-between">
						<span>Fern Studio · Demo</span>
						<button
							type="button"
							aria-label={paused ? "Play tour" : "Pause tour"}
							onClick={() => pause(!paused)}
						>
							{paused ? <Play size={16} /> : <Pause size={16} />}
						</button>
					</div>
					<div className="movie-scene" key={step}>
						<div className="orbit">
							<Icon size={32} />
						</div>
						<small>
							{step === 3 ? "Today’s collections" : "Order US-1042"}
						</small>
						<strong>{step === 3 ? "$8,425.00" : "$49.00"}</strong>
						{step === 3 ? (
							<div className="spark">
								{[25, 48, 41, 64, 58, 82, 73, 98].map((n, i) => (
									<i
										key={n}
										style={{ height: `${n}%`, animationDelay: `${i * 0.09}s` }}
									/>
								))}
							</div>
						) : step === 1 ? (
							<div className="scan">Simulating checkout</div>
						) : (
							<div className="row text-emerald-300">
								<Check size={18} />
								{step === 0 ? "Order created" : "Successful · Verified in demo"}
							</div>
						)}
					</div>
					<div className="row justify-between text-xs text-slate-400">
						<span>0{step + 1} / 04</span>
						<span>No funds move</span>
					</div>
					<div className="track" key={scenes[step].title} />
				</div>
			</section>
			<section className="wrap">
				<div className="kicker">Service overview</div>
				<h2>What you can test</h2>
				<div className="service-list">
					{[
						[
							"Merchant onboarding",
							"Register a website, choose a password and track admin approval.",
							"/register",
							"Apply",
						],
						[
							"Payment tracking",
							"Search by reference, filter by date and inspect a sample order.",
							"/demo/merchant/transactions",
							"View transactions",
						],
						[
							"Reports and settlements",
							"Compare payment outcomes with fictional settlement batches.",
							"/demo/merchant/reports",
							"Explore reports",
						],
						[
							"API and QR checkout",
							"Build a simulated checkout link and inspect a JSON response.",
							"/developers",
							"Read the docs",
						],
					].map(([name, copy, path, cta]) => (
						<div key={name}>
							<b>{name}</b>
							<span>{copy}</span>
							<Link to={path}>{cta} ↗</Link>
						</div>
					))}
				</div>
			</section>
			<section className="wrap">
				<div className="safe-panel">
					<ShieldCheck size={36} />
					<div>
						<h3>Keep testing free of fraud</h3>
						<p>
							Never send money to activate a test account. A sandbox receipt has
							no cash value. If someone requests payment, stop and verify the
							request with your team.
						</p>
					</div>
					<Link to="/terms">Terms and Conditions →</Link>
				</div>
			</section>
		</>
	);
}
