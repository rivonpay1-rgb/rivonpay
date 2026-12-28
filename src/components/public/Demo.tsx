import { useEffect, useState } from "react";
import {
	Check,
	Pause,
	Play,
	ShoppingBag,
	Activity,
	ShieldCheck,
} from "lucide-react";
import { Status } from "../common/ui";
const steps = ["Checkout", "Confirmation", "Tracking", "Dashboard"];
export function Trend() {
	return (
		<svg
			viewBox="0 0 400 96"
			width="100%"
			role="img"
			aria-label="Demo collections rising over seven days"
		>
			<defs>
				<linearGradient id="mint" x2="0" y2="1">
					<stop stopColor="#34d399" stopOpacity=".38" />
					<stop offset="1" stopColor="#34d399" stopOpacity="0" />
				</linearGradient>
			</defs>
			<path
				fill="url(#mint)"
				d="M0 74L30 57 48 65 82 40 109 50 141 34 168 53 196 44 227 21 252 38 277 31 305 43 343 16 363 22 400 5V96H0Z"
			/>
			<path
				fill="none"
				stroke="#34d399"
				strokeWidth="3"
				strokeLinejoin="round"
				d="M0 74L30 57 48 65 82 40 109 50 141 34 168 53 196 44 227 21 252 38 277 31 305 43 343 16 363 22 400 5"
			/>
		</svg>
	);
}
export function Demo() {
	const [i, set] = useState(0),
		[pause, stop] = useState(
			() => matchMedia("(prefers-reduced-motion: reduce)").matches,
		);
	useEffect(() => {
		if (pause) return;
		const id = setInterval(() => set((x) => (x + 1) % 4), 3800);
		return () => clearInterval(id);
	}, [pause]);
	return (
		<div className="stage">
			<div className="screen">
				<div className="row justify-between">
					<div className="row">
						<img width="30" alt="" src="/icons/wave.svg" />
						RivonPay
					</div>
					<Status value="Demo" />
				</div>
				<div key={i} className="slide">
					{i === 3 ? (
						<>
							<small>Total collections</small>
							<strong>₹1,84,250</strong>
							<Trend />
						</>
					) : (
						<>
							<div className="symbol">
								{i === 0 ? <ShoppingBag /> : i === 1 ? <Check /> : <Activity />}
							</div>
							<small>
								{
									[
										"Fern Studio · Order #1042",
										"Payment confirmed",
										"Transaction RP-1042",
									][i]
								}
							</small>
							<strong>₹2,450.00</strong>
							{i === 0 ? (
								<button
									type="button"
									className="btn w-full justify-center"
									onClick={() => {
										set(1);
										stop(true);
									}}
								>
									Simulate payment
								</button>
							) : (
								<Status value="Successful" />
							)}
						</>
					)}
				</div>
				<div className="row justify-center text-xs text-slate-400">
					<ShieldCheck size={16} />
					Sandbox · No funds move
				</div>
			</div>
			<div className="row mt-6 justify-center">
				{steps.map((s, n) => (
					<button
						type="button"
						key={s}
						aria-label={s}
						aria-pressed={i === n}
						onClick={() => {
							set(n);
							stop(true);
						}}
						className="dot"
					/>
				))}
				<small>{steps[i]}</small>
				<button
					type="button"
					aria-label={pause ? "Play" : "Pause"}
					onClick={() => stop(!pause)}
				>
					{pause ? <Play size={15} /> : <Pause size={15} />}
				</button>
			</div>
		</div>
	);
}
