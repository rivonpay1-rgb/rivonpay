import { termsVersion } from "../../config/version";
import { sandboxProof } from "../../services/team";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
	ArrowRight,
	Building2,
	KeyRound,
	Eye,
	EyeOff,
	ShieldCheck,
} from "lucide-react";
import { Field } from "../../components/common/ui";
import { change, editable } from "../../services/review";
export default function Register() {
	const go = useNavigate();
	const [error, report] = useState(""),
		[shown, toggle] = useState(false),
		[busy, wait] = useState(false);
	return (
		<div className="onboard">
			<div>
				<h1>
					Set up your <em>business.</em>
				</h1>
				<p>
					Choose a password, submit your application and follow its progress
					here.
				</p>
				<ol className="journey">
					{["Business details", "Admin review", "Dashboard access"].map(
						(title, i) => (
							<li key={title} className={i === 0 ? "current" : ""}>
								<span>0{i + 1}</span>
								{title}
							</li>
						),
					)}
				</ol>
				<Link className="text-emerald-300" to="/login">
					Already registered? Sign in →
				</Link>
			</div>
			<form
				className="enroll grid gap-5"
				autoComplete="off"
				onChange={() => report("")}
				onSubmit={async (e) => {
					e.preventDefault();
					if (!editable || busy) return;
					const values = new FormData(e.currentTarget);
					const password = String(values.get("password"));
					if (password !== values.get("confirm"))
						return report("Passwords do not match.");
					if (
						password.trim().length < 10 ||
						new TextEncoder().encode(password).length > 72
					)
						return report(
							"Use at least 10 characters and no more than 72 bytes.",
						);
					values.delete("confirm");
					values.set("email", String(values.get("email")).trim().toLowerCase());
					wait(true);
					try {
						values.set(
							"password",
							await sandboxProof(String(values.get("email")), password),
						);
						await change({ action: "apply", ...Object.fromEntries(values) });
						go("/registration-status", { replace: true });
					} catch (err) {
						report((err as Error).message);
					} finally {
						wait(false);
					}
				}}
			>
				<h3 className="row">
					<Building2 />
					Business details
				</h3>
				<small>
					Enter your business details for admin review. Payments remain
					simulated.
				</small>
				<div className="grid gap-4 sm:grid-cols-2">
					<Field label="Business name">
						<input
							name="company"
							required
							maxLength={120}
							autoComplete="organization"
							placeholder="Your business name"
						/>
					</Field>
					<Field label="Business type">
						<select name="category">
							<option>Retail</option>
							<option>Services</option>
							<option>Software</option>
							<option>Other</option>
						</select>
					</Field>
					<div className="sm:col-span-2">
						<Field label="Website where you plan to integrate RivonPay">
							<input
								type="text"
								inputMode="url"
								autoComplete="url"
								name="website"
								required
								maxLength={255}
								placeholder="yourbusiness.com"
							/>
						</Field>
						<small>
							Enter your business domain or HTTPS website address. No
							credentials or private links.
						</small>
					</div>
					<Field label="Business email">
						<input
							name="email"
							type="email"
							required
							autoComplete="email"
							maxLength={254}
							placeholder="you@yourbusiness.com"
						/>
					</Field>
					<Field label="Telegram username">
						<input
							name="telegram"
							required
							pattern="@?[A-Za-z0-9_]{3,32}"
							title="Enter a Telegram username with or without @."
							placeholder="@yourusername"
						/>
					</Field>
				</div>
				<div className="row justify-between border-t border-slate-700 pt-5">
					<h3 className="row">
						<KeyRound />
						Password
					</h3>
					<button className="row" type="button" onClick={() => toggle(!shown)}>
						{shown ? <EyeOff size={16} /> : <Eye size={16} />}
						{shown ? "Hide" : "Show"}
					</button>
				</div>
				<div className="grid gap-4 sm:grid-cols-2">
					{["password", "confirm"].map((name) => (
						<Field
							key={name}
							label={
								name === "password" ? "Create password" : "Confirm password"
							}
						>
							<input
								disabled={!editable}
								name={name}
								required
								type={shown ? "text" : "password"}
								minLength={10}
								maxLength={72}
								autoComplete="new-password"
								placeholder={
									name === "password" ? "10+ characters" : "Repeat password"
								}
							/>
						</Field>
					))}
				</div>
				<small>
					<ShieldCheck className="inline mr-2" size={16} />
					Use a unique password for this test account. Do not enter bank or
					payment credentials.
				</small>
				<label className="flex gap-3 items-start">
					<input
						className="mt-1"
						style={{ width: "auto", accentColor: "#34d399" }}
						type="checkbox"
						name="terms"
						value={termsVersion}
						required
					/>
					<span>
						I accept the{" "}
						<a
							className="text-emerald-300 underline"
							href="/terms"
							target="_blank"
							rel="noreferrer"
						>
							Terms and Conditions
						</a>{" "}
						and have read the{" "}
						<a
							className="text-emerald-300 underline"
							href="/privacy"
							target="_blank"
							rel="noreferrer"
						>
							privacy notice
						</a>
						. I will never request real funds or use RivonPay for fraud.
					</span>
				</label>
				{error && (
					<div role="alert" className="text-rose-300">
						{error}
					</div>
				)}
				{editable ? (
					<button type="submit" className="btn justify-center" disabled={busy}>
						{busy ? "Submitting…" : "Submit for review"}
						<ArrowRight size={18} />
					</button>
				) : (
					<small>Open the official RivonPay demo to register.</small>
				)}
			</form>
		</div>
	);
}
