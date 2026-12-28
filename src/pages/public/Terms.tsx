import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { termsVersion } from "../../config/version";
const clauses = [
	[
		"Scope and acceptance",
		"These terms govern access to the RivonPay testing environment. By checking the acceptance box you agree to this version for yourself and confirm you have authority to test for your business. If you disagree, do not register. You must have legal capacity to enter this agreement.",
	],
	[
		"No real payments",
		"RivonPay currently demonstrates payment workflows. No real payment, bank transfer, currency conversion, custody, refund or settlement takes place. All amounts and payment statuses are examples. Never treat a QR code, confirmation or dashboard entry as proof of payment. Do not ship goods or provide services in reliance on a test result.",
	],
	[
		"Applications and websites",
		"Provide business details you are authorized to share and use a unique password. Submit your business website or a test domain you control. Do not impersonate another business, misrepresent site ownership or test someone else’s systems without permission. Approval gives sandbox access only. Live processing requires separate provider authorization, verification and commercial terms.",
	],
	[
		"Fraud and prohibited use",
		"Never use RivonPay to deceive anyone, create fake receipts, collect money under false pretences, or solicit, send, receive, route or disguise stolen, disputed, unauthorized or illegal funds. Do not knowingly pay with proceeds of fraud. Phishing, identity theft, laundering, scams, prohibited goods and efforts to bypass controls are forbidden. Do not request real funds even for a test.",
	],
	[
		"Merchant responsibilities",
		"Merchants must supervise their staff, secure integrations, verify the legitimacy of orders and funds before any real transaction outside this sandbox, and handle complaints and disputes about their goods or conduct. To the extent permitted by law, the merchant is responsible for losses, claims and costs caused by its fraud, unlawful actions, misleading instructions or failure to safeguard its account.",
	],
	[
		"If fraud is suspected",
		"Stop immediately. Do not pay, forward money or disclose passwords, OTPs or payment codes. If money moved outside RivonPay, contact your bank or payment provider promptly, preserve evidence and report suspected crime to the appropriate authorities. Notify your verified team administrator. Never send financial data through a demo form or Telegram.",
	],
	[
		"Accounts and permissions",
		"Keep login details private. Do not share accounts, reuse production passwords or grant untrusted people admin rights. Promptly report lost access. Administrators may review applications, decline access or revoke privileges. The original administrator controls role changes.",
	],
	[
		"Data and privacy",
		"The sandbox stores the business name, business type, website, email address, Telegram username, password verifier, agreement version and acceptance time, application decisions and session records. Administrators can review applications. Demo financial records are shared examples. Do not upload customer data, identity documents, live API keys or bank credentials. See the privacy notice for storage and support details.",
	],
	[
		"API and platform use",
		"Use the interface and documented endpoints only for authorized testing. Do not disrupt availability, automate abusive submissions, attempt unauthorized access, extract other users’ data or publish deceptive results. You retain rights in your own materials and permit their use for testing and review. No rights to RivonPay branding or software are transferred.",
	],
	[
		"Availability and suspension",
		"The sandbox may change, reset or become unavailable. Keep your own test records. Access may be suspended for suspected abuse, legal requirements or service protection. You may stop using the service at any time. Contact your team administrator to request account removal or review of a decision.",
	],
	[
		"Limits of responsibility",
		"To the extent permitted by applicable law, RivonPay is not responsible for fraud by merchants or users, third-party scams, external transfers, or losses caused by reliance on simulated data. No guarantee of uninterrupted service or suitability for live payments is given. Nothing excludes liability for RivonPay’s own fraud or limits rights, duties or remedies that cannot lawfully be excluded.",
	],
	[
		"Changes and disputes",
		"Material changes will be identified by a new version. Review the version presented before accepting. Raise disputes with your verified team administrator first. Applicable mandatory law and access to competent authorities or courts remain unaffected. Final company details, jurisdiction, support contacts and live merchant terms are pending legal review.",
	],
];
export default function Terms() {
	return (
		<section className="wrap inner">
			<div className="kicker">Team sandbox · {termsVersion}</div>
			<h1>Terms and Conditions</h1>
			<div className="terms-layout">
				<aside>
					<ShieldCheck className="text-emerald-300 mb-4" />
					<h3>Test safely</h3>
					<p>
						Never send real money. Never share a password or verification code.
					</p>
					<Link to="/privacy">Privacy notice →</Link>
				</aside>
				<article>
					{clauses.map(([title, body], i) => (
						<div key={title}>
							<h3>
								{i + 1}. {title}
							</h3>
							<p>{body}</p>
						</div>
					))}
					<Link className="btn" to="/register">
						Return to registration
					</Link>
				</article>
			</div>
		</section>
	);
}
