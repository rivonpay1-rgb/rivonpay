import Terms from "./Terms";
import Register from "./Register";
import Contact from "./Contact";
import Login from "./Login";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Card, CTA, Field } from "../../components/common/ui";
import { Code } from "../../components/public/Code";
import { policies } from "../../config/content";
import { Actions, Products } from "./Home";
export function Practice() {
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
				{["Example topic", "Example request"].map((label, i) => (
					<Field key={label} label={label}>
						<select required defaultValue="">
							<option value="">Choose an example</option>
							{(i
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
						Example valid. No request submitted.{" "}
						<CTA to="/demo/merchant">View demo</CTA>
					</div>
				)}
			</form>
		</Card>
	);
}
export function Docs() {
	return (
		<>
			<article className="grid gap-4 my-6">
				<a download className="btn justify-self-start" href="/rivonpay-api.pdf">
					Download API guide (PDF)
				</a>
				<h3>Orders &amp; webhooks · Sandbox</h3>
				<p>
					Generate credentials in API Integration. Send JSON from your server
					with X-Api-Key and X-Api-Secret. Use fictional customers only. Keep
					secrets out of browser code.
				</p>
				<pre className="overflow-auto">{`POST /api/v1/order/create
{"order_no":"TEST-1042","amount":"125.50","customer_name":"Sample Buyer","udf_1":"TEST-A"}

POST /api/v1/order/check
{"order_no":"TEST-1042"}`}</pre>
				<p>
					Use a unique 3–20 character order number (letters, digits, hyphens or
					underscores) and INR 0.01–100000.00. Optional fields include
					customer_email, customer_mobile and udf_1 through udf_3. Only email
					and udf_1 tags are retained for the three-pending-order limit.
					Duplicates return 409 and limits return 429.
				</p>
				<p>
					Open data.payment_page or data.qr_url within 20 minutes by default.
					Optional mode “random_qr” reserves an extra 1–98 paise for 10 minutes.
					Compare requested_amount and amount. Only simulated receipts are
					supported. Check by order_no or order_id. Read data.status for
					pending, expired, failed, success or extra. A failed simulation can
					still succeed. A successful payment uses your rate at confirmation.
					Check fee and net_amount in INR. Extra payments stay under review. No
					UPI or bank transfer occurs.
				</p>
				<p>
					Enable webhook testing before checkout. Copy the exact body and
					X-RivonPay-Signature from event history. Verify the lowercase hex
					HMAC-SHA256 with your webhook secret before parsing, deduplicate
					event_id and recheck the order. Events include payment.success,
					payment.failed and payment.extra. Delivery is simulated locally.
				</p>
			</article>
			<div className="split">
				<div>
					<h3>Sandbox API</h3>
					<p>
						Public, read-only JSON. No key required. Query GET
						/api/demo/merchant/transactions with page, limit (1–50), q, status,
						from and to (inclusive UTC dates). Amounts are integer paise. Use a
						transaction ID to retrieve its status.
					</p>
					<h3>Demo QR checkout</h3>
					<p>
						Send a GET request with integer paise (1 to 10000000), a DEMO-
						reference with up to 20 uppercase letters or digits, and a Sandbox
						profile. Encode the current origin plus data.path as the QR payload.
						Invalid inputs return 400. Links are editable previews and provide
						no proof of payment.
					</p>
					<pre>
						/api/demo/checkout?amount=245000&amp;reference=DEMO-1042&amp;profile=Sandbox+A
					</pre>
					<a className="text-emerald-300" href="/openapi.json">
						OpenAPI specification ↗
					</a>
				</div>
				<Code />
			</div>
		</>
	);
}
export default function Info() {
	const key = useLocation().pathname.slice(1);
	if (key === "terms") return <Terms />;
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
				<Login />
			) : key === "contact" ? (
				<Contact />
			) : (
				<Register />
			)}
		</section>
	);
}
