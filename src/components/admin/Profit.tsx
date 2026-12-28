import { useState } from "react";
import { Card, Field, money } from "../common/ui";
import type { Summary } from "../../types/demo";
export default function Profit({ data }: { data: Summary }) {
	const [bps, set] = useState("80");
	const cost = Math.round((data.collections * Number(bps)) / 10000);
	return (
		<Card>
			<div className="row flex-wrap justify-between">
				<div>
					<h3>Estimated gross profit</h3>
					<small>
						Commission less simulated provider cost on successful payments
					</small>
				</div>
				<Field label="Cost in basis points (100 = 1%)">
					<input
						type="number"
						min="0"
						max="10000"
						value={bps}
						onChange={(e) => {
							if (
								/^\d{0,5}$/.test(e.target.value) &&
								Number(e.target.value) <= 10000
							)
								set(e.target.value);
						}}
					/>
				</Field>
			</div>
			{bps !== "" ? (
				<div className="row flex-wrap justify-between mt-5">
					<span>Commission {money(data.revenue)}</span>
					<span>Cost {money(cost)}</span>
					<strong className="text-2xl">{money(data.revenue - cost)}</strong>
				</div>
			) : (
				<p>Enter an example cost.</p>
			)}
			<small>
				Illustration only. Excludes tax, refunds, disputes and overhead.
			</small>
		</Card>
	);
}
