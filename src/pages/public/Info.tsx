import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Card, CTA, Field } from "../../components/common/ui";
import { Code } from "../../components/public/Code";
import { policies } from "../../config/content";
import { Actions, Products } from "./Home";
export function Practice({ register = false }: { register?: boolean }) {
	const [done, set] = useState(false);
	return (
		<Card>
			<form
				className="grid gap-5"
				onChange={() => set(false)}
				onSubmit={(e) => {
					e.preventDefault();
					set(true);
				}}
			>
				Fictional examples only. Nothing is sent or saved.
				{[
					register ? "Sample business" : "Example topic",
					register ? "Business type" : "Example request",
				].map((label, i) => (
					<Field key={label} label={label}>
						<select required defaultValue="">
							<option value="">Choose an example</option>
							{(register
								? i
									? ["Retail", "Services"]
									: ["Fern Studio", "Moon Loom"]
								: i
									? ["Explain a pending status", "Show a sample report"]
									: ["Dashboard", "Integration", "Pricing", "Grievance"]
							).map((x) => (
								<option key={x}>{x}</option>
							))}
						</select>
					</Field>
				))}
				<button type="submit">Validate example</button>
				{done && (
					<div role="status">
						Example valid. No{" "}
						{register ? "account created" : "request submitted"}.{" "}
						<CTA to="/demo/merchant">View demo</CTA>
					</div>
				)}
			</form>
		</Card>
	);
}
export function Docs() {
	return (
		<div className="split">
			<div>
				<h3>Sandbox API</h3>
				<p>
					Public, read-only JSON. No key required. Query GET
					/api/demo/merchant/transactions with page, limit (1–50), q, status,
					from and to (inclusive UTC dates). Amounts are integer paise. Use a
					transaction ID to retrieve its status.
				</p>
				<a className="text-emerald-300" href="/openapi.json">
					OpenAPI specification ↗
				</a>
			</div>
			<Code />
		</div>
	);
}
export default function Info() {
	const key = useLocation().pathname.slice(1);
	if (key === "products")
		return (
			<>
				<Products />
				<section className="wrap">
					<Actions />
				</section>
			</>
		);
	const info = Object.hasOwn(policies, key)
		? policies[key as keyof typeof policies]
		: undefined;
	return (
		<section className="wrap inner">
			<div className="kicker">RivonPay sandbox</div>
			{info ? (
				<>
					<h1>{info[0]}</h1>
					<p className="max-w-2xl">{info[1]}</p>
					{key === "pricing" ? (
						<CTA to="/contact">Preview pricing inquiry</CTA>
					) : (
						<Actions />
					)}
				</>
			) : key === "developers" ? (
				<>
					<h1>Developer documentation</h1>
					<Docs />
					<CTA to="/demo/merchant">Explore sandbox</CTA>
				</>
			) : key === "login" ? (
				<>
					<h1>Sign in to the demo</h1>
					<p>Choose a public view. No password or account needed.</p>
					<div className="row flex-wrap">
						<CTA to="/demo/merchant">Merchant demo</CTA>
						<CTA secondary to="/demo/admin">
							Admin demo
						</CTA>
					</div>
				</>
			) : (
				<div className="split">
					<div>
						<h1>
							{key === "register" ? "Try registration" : "Contact and support"}
						</h1>
						<p>
							Live onboarding and verified support channels are pending. Preview
							the workflow with a sample scenario.
						</p>
						<CTA secondary to="/login">
							Skip to demo
						</CTA>
					</div>
					<Practice register={key === "register"} />
				</div>
			)}
		</section>
	);
}
