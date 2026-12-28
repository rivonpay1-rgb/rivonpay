import { useState } from "react";
import { Mail, ArrowRight, ClipboardCheck } from "lucide-react";
import { Card, Field } from "../../components/common/ui";
const sample = {
	"Full name": "Mira Demo",
	"Work email": "mira@fern.example",
	Phone: "0000000000",
	"Telegram username": "@demo_mira",
	Company: "Fern Studio",
	Website: "https://fern.example",
	City: "Pune",
	"Business type": "Retail",
	"Monthly volume": "Under ₹1 lakh",
	Topic: "API integration",
	Message: "How can I check the status of a sandbox transaction?",
};
const choices: Record<string, string[]> = {
	"Business type": ["Retail", "Services", "Software", "Other"],
	"Monthly volume": ["Under ₹1 lakh", "₹1–10 lakh", "Above ₹10 lakh", "Unsure"],
	Topic: [
		"API integration",
		"Pricing",
		"Onboarding",
		"Dashboard",
		"Grievance",
		"Other",
	],
};
export default function Contact() {
	const [review, set] = useState<Record<string, string> | null>(null);
	const [filled, fill] = useState(false);
	return (
		<div className="grid gap-8 lg:grid-cols-[1fr_1.6fr] items-start">
			<div>
				<Mail className="text-emerald-300 mb-5" size={32} />
				<h1>Contact us</h1>
				<p>
					Try a business inquiry with fictional details. Use a .example address
					and a dummy phone number. Nothing is sent or saved.
				</p>
				{!review && (
					<button type="button" onClick={() => fill(!filled)}>
						{filled ? "Clear form" : "Fill sample data"}
					</button>
				)}
			</div>
			<Card>
				<form
					key={String(filled)}
					hidden={!!review}
					autoComplete="off"
					onSubmit={(e) => {
						e.preventDefault();
						const data = new FormData(e.currentTarget);
						set(
							Object.fromEntries(
								Object.keys(sample).map((key) => [
									key,
									String(data.get(key)).trim(),
								]),
							),
						);
					}}
				>
					<div className="grid gap-4 sm:grid-cols-2">
						{Object.entries(sample).map(([key, value]) => {
							const props = {
								name: key,
								required: true,
								defaultValue: filled ? value : "",
								placeholder: value,
							};
							return (
								<div
									key={key}
									className={
										["Message", "Topic"].includes(key) ? "sm:col-span-2" : ""
									}
								>
									<Field label={key}>
										{choices[key] ? (
											<select {...props}>
												<option value="">Select</option>
												{choices[key].map((x) => (
													<option key={x}>{x}</option>
												))}
											</select>
										) : key === "Message" ? (
											<textarea
												{...props}
												minLength={10}
												maxLength={600}
												rows={4}
												onChange={(e) =>
													e.target.setCustomValidity(
														e.target.value.trim().length < 10
															? "Write at least ten characters."
															: "",
													)
												}
												className="rounded-xl bg-slate-950 p-4 text-white w-full"
											/>
										) : (
											<input
												{...props}
												maxLength={100}
												type={
													key === "Work email"
														? "email"
														: key === "Phone"
															? "tel"
															: key === "Website"
																? "url"
																: "text"
												}
												pattern={
													key === "Telegram username"
														? "@demo_[A-Za-z0-9_]{2,26}"
														: key === "Work email"
															? ".+@.+[.]example"
															: key === "Phone"
																? "0{10}"
																: key === "Website"
																	? "https://.+[.]example"
																	: ".*[^ ].*"
												}
												title={
													key === "Phone"
														? "Use ten zeros for this demo"
														: value
												}
											/>
										)}
									</Field>
								</div>
							);
						})}
					</div>
					<button className="btn mt-6" type="submit">
						Review inquiry <ArrowRight size={16} />
					</button>
				</form>
				{review && (
					<div role="status">
						<ClipboardCheck className="text-emerald-300 mb-4" />
						<h3>Inquiry preview</h3>
						<p>Demo only. No request was submitted.</p>
						<dl className="grid gap-3">
							{Object.entries(review).map(([k, v]) => (
								<div key={k}>
									<dt className="text-slate-400 text-sm">{k}</dt>
									<dd className="break-all">{v}</dd>
								</div>
							))}
						</dl>
						<button className="mt-6" type="button" onClick={() => set(null)}>
							Edit inquiry
						</button>
					</div>
				)}
			</Card>
		</div>
	);
}
