import Walkthrough from "../../components/public/Walkthrough";
import "../../styles/tour.css";
import {
	ArrowRight,
	Code2,
	Link2,
	ChartColumn,
	ScanLine,
	CheckCheck,
	Store,
	Activity,
	ShoppingBag,
} from "lucide-react";
import { Card, CTA, Status } from "../../components/common/ui";
import { Demo, Trend } from "../../components/public/Demo";
import { Code } from "../../components/public/Code";
import { pricing } from "../../config/content";
export function Actions() {
	return (
		<div className="row flex-wrap">
			<CTA />
			<CTA to="/developers" secondary>
				Explore Developers
			</CTA>
		</div>
	);
}
export function Products() {
	return (
		<section className="wrap">
			<div className="kicker">Products</div>
			<h2>One connected payment experience</h2>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				{[ShoppingBag, Link2, Activity, ChartColumn].map((Icon, i) => (
					<Card key={Icon.displayName}>
						<Icon className="text-emerald-300 mb-8" />
						<h3>
							{
								[
									"Online checkout",
									"Payment links",
									"Transaction tracking",
									"Payment reporting",
								][i]
							}
						</h3>
						<p>
							{
								[
									"Try a simulated order from checkout to confirmation.",
									"Share a checkout link without building a store.",
									"Find a payment by reference and inspect its status.",
									"See daily trends and export sample transactions.",
								][i]
							}
						</p>
						<Status value={i === 1 ? "Planned" : "Demo"} />
					</Card>
				))}
			</div>
		</section>
	);
}
const faq = [
	[
		"What is RivonPay?",
		"A payment technology platform in development for online businesses.",
	],
	[
		"How do merchants get started?",
		"Choose Get Started, provide your business details and website, then follow the review status. Approval is for testing only.",
	],
	[
		"How does API integration work?",
		"Use the Developers page to query fictional transactions by ID.",
	],
	[
		"What is sandbox mode?",
		"Team registrations are saved for review. All payments, amounts and settlement records are fictional.",
	],
	[
		"How are payment statuses verified?",
		"Demo statuses come from sample records. Live verification will require authenticated provider events and reconciliation.",
	],
	[
		"How will settlements work?",
		"An authorised provider will handle settlement under agreed terms. Timelines are pending.",
	],
	[
		"How can merchants contact support?",
		"Preview the support workflow under Contact. Verified contact channels are pending.",
	],
];
export default function Home() {
	return (
		<>
			<div className="hero">
				<section className="wrap split">
					<div>
						<div className="kicker">Keep your business flowing.</div>
						<h1>
							Payments that keep your business <em>moving.</em>
						</h1>
						<p>
							Connect your business to a unified payment experience, with
							intuitive reporting and developer-friendly integration.
						</p>
						<div className="row flex-wrap">
							<CTA />
							<CTA secondary to="/developers">
								<Code2 size={18} />
								Explore API
							</CTA>
						</div>
					</div>
					<Demo />
				</section>
			</div>
			<Products />
			<Walkthrough />
			<section className="wrap">
				<h2>How it works</h2>
				<div className="flow grid gap-6 md:grid-cols-5">
					{[Store, Code2, ScanLine, CheckCheck, ChartColumn].map((Icon, i) => (
						<div key={Icon.displayName}>
							<Icon />
							<b>0{i + 1}</b>{" "}
							{
								[
									"Merchant registration",
									"API integration",
									"Customer checkout",
									"Payment confirmation",
									"Transaction reporting",
								][i]
							}
						</div>
					))}
				</div>
				<p>
					Actual processing and settlement will require an authorised payment
					provider.
				</p>
			</section>
			<section className="wrap split">
				<div>
					<h2>Follow every transaction</h2>
					<p>
						Track collections, review settlements and inspect individual orders.
					</p>
					<CTA to="/demo/merchant">Open merchant demo</CTA>
				</div>
				<Card>
					<Status value="Demo" />
					<h3 className="my-4">Total collections · $8,425.00</h3>
					<Trend />
					<p>86 successful · 4 pending · Settlement pending</p>Recent
					transactions
					<small className="block">
						US-1042 · $49.00 · Successful
						<br />
						US-1041 · $18.00 · Pending
					</small>
				</Card>
			</section>
			<section className="wrap split">
				<div>
					<div className="kicker">Developers</div>
					<h2>One integration, clear answers</h2>
					<p>
						Try the transaction status API in the sandbox. Follow the
						documentation from your first request to a working response.
					</p>
					<CTA to="/developers">Read the docs</CTA>
				</div>
				<Code />
			</section>
			<section className="wrap split">
				<Card>
					<h3>Security and reliability</h3>
					<p>
						Our production plan includes encrypted communication, role-based
						access, merchant data isolation, provider verification, monitoring
						and daily reconciliation. This demo is public.
					</p>
				</Card>
				<div>
					<h2>Pricing</h2>
					<p>{pricing}</p>
					<CTA to="/pricing" secondary>
						Pricing details <ArrowRight size={16} />
					</CTA>
				</div>
			</section>
			<section className="wrap">
				<h2>Frequently asked questions</h2>
				{faq.map(([q, a]) => (
					<details key={q}>
						<summary>{q}</summary>
						<p>{a}</p>
					</details>
				))}
			</section>
			<section className="wrap">
				<h2>Ready to move your business forward?</h2>
				<Actions />
			</section>
		</>
	);
}
