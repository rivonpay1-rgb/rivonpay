import { useLocation } from "react-router-dom";
import { useState } from "react";
import { useDemo } from "../../hooks/useDemo";
import { Card, money, Notice, Status } from "../../components/common/ui";
export default function Checkout() {
	const { search } = useLocation();
	const { result, error } = useDemo<{
		amount: number;
		reference: string;
		profile: string;
	}>(`checkout${search}`);
	const [status, set] = useState("pending");
	if (!result)
		return (
			<Notice>
				{error ? "Invalid demo checkout link." : "Loading checkout…"}
			</Notice>
		);
	const { amount, profile, reference } = result.data;
	return (
		<div className="max-w-lg mx-auto">
			<Card>
				<h2>Demo checkout</h2>
				<Status value={status} />
				<p>
					{profile} · {reference}
				</p>
				<strong className="text-4xl">{money(amount)}</strong>
				<p>
					This editable sample link is for testing only. No money moves and no
					transaction is recorded.
				</p>
				{status === "pending" ? (
					<div className="row flex-wrap">
						<button
							type="button"
							className="btn"
							onClick={() => set("successful")}
						>
							Simulate success
						</button>
						<button type="button" onClick={() => set("failed")}>
							Simulate failure
						</button>
					</div>
				) : (
					<button type="button" onClick={() => set("pending")}>
						Reset demo
					</button>
				)}
			</Card>
		</div>
	);
}
