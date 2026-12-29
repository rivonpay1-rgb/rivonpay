import { termsVersion } from "../../config/version";
import { sandboxProof } from "../../services/team";
import { useEffect, useState } from "react";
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
	const [pending, setPending] = useState<{
		body: Record<string, unknown>;
		challenge: string;
	}>();
	const [seconds, count] = useState(0);
	useEffect(() => {
		if (seconds) {
			const t = setTimeout(() => count(seconds - 1), 1000);
			return () => clearTimeout(t);
		}
	}, [seconds]);
	async function requestCode(body: Record<string, unknown>) {
		const { challenge } = await change(body);
		if (!challenge) throw Error("Please refresh and try again.");
		setPending({ body, challenge });
		count(60);
	}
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
					Choose a password, verify your email and follow its progress here.
				</p>
				<ol className="journey">
					{[
						"Business details",
						"Verify email",
						"Admin review",
						"Dashboard access",
					].map((title, i) => (
						<li
							key={title}
							className={i === (pending ? 1 : 0) ? "current" : ""}
						>
							<span>0{i + 1}</span>
							{title}
						</li>
					))}
				</ol>
				<Link className="text-emerald-300" to="/login">
					Already registered? Sign in →
				</Link>
			</div>
			{pending ? (
				<form
					key={pending.challenge}
					className="enroll grid gap-5"
					onSubmit={async (e) => {
						e.preventDefault();
						if (busy) return;
						const code = new FormData(e.currentTarget).get("code");
						wait(true);
						report("");
						try {
							await change({
								...pending.body,
								verification: { challenge: pending.challenge, code },
							});
							go("/registration-status", { replace: true });
						} catch (err) {
							report((err as Error).message);
						} finally {
							wait(false);
						}
					}}
				>
					<h3 className="row">
						<ShieldCheck />
						Verify your email
					</h3>
					<p>
						We sent a six-digit code to{" "}
						<strong className="break-all">{String(pending.body.email)}</strong>.
						It expires in 10 minutes.
					</p>
					<Field label="Verification code">
						<input
							className="text-center tracking-[.5em] text-xl"
							name="code"
							pattern="[0-9]{6}"
							maxLength={6}
							required
							inputMode="numeric"
							autoComplete="one-time-code"
							placeholder="000000"
						/>
					</Field>
					<small>
						Only verified requests reach the admin team. Never share this code.
					</small>
					{error && (
						<div role="alert" className="text-rose-300">
							{error}
						</div>
					)}
					<button className="btn justify-center" type="submit" disabled={busy}>
						Verify and submit for review <ArrowRight size={18} />
					</button>
					<div className="row justify-between">
						<button
							type="button"
							disabled={busy || seconds > 0}
							onClick={async () => {
								wait(true);
								report("");
								try {
									await requestCode(pending.body);
								} catch (err) {
									report((err as Error).message);
								} finally {
									wait(false);
								}
							}}
						>
							Resend code {seconds > 0 && `in ${seconds}s`}
						</button>
						<button
							type="button"
							disabled={busy}
							onClick={() => {
								setPending(undefined);
								report("");
								toggle(false);
							}}
						>
							Start over
						</button>
					</div>
				</form>
			) : (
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
						values.set(
							"email",
							String(values.get("email")).trim().toLowerCase(),
						);
						wait(true);
						try {
							values.set(
								"password",
								await sandboxProof(String(values.get("email")), password),
							);
							await requestCode({
								action: "apply",
								...Object.fromEntries(values),
							});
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
						<button
							className="row"
							type="button"
							onClick={() => toggle(!shown)}
						>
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
						<button
							type="submit"
							className="btn justify-center"
							disabled={busy}
						>
							{busy ? "Sending…" : "Send verification code"}
							<ArrowRight size={18} />
						</button>
					) : (
						<small>Open the official RivonPay demo to register.</small>
					)}
				</form>
			)}
		</div>
	);
}
