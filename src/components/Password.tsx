import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Field, Card } from "./common/ui";
import { sandboxProof } from "../services/team";
export default function Password({ reset = false }: { reset?: boolean }) {
	const [challenge, set] = useState<{
			email: string;
			next: string;
			challenge: string;
		}>(),
		[busy, wait] = useState(false),
		[error, report] = useState(""),
		[done, finish] = useState(false);
	const [seconds, count] = useState(0);
	useEffect(() => {
		if (!challenge) return;
		const until = Date.now() + 30000;
		count(30);
		const timer = setInterval(() => {
			const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
			count(remaining);
			if (!remaining) clearInterval(timer);
		}, 500);
		return () => clearInterval(timer);
	}, [challenge]);
	if (done)
		return (
			<Card>
				<h3>Password updated</h3>
				<p>Use your new password to sign in.</p>
				<a className="btn" href="/login">
					Sign in again
				</a>
			</Card>
		);
	return (
		<Card>
			<form
				key={challenge?.challenge ?? "new"}
				className="grid gap-4 max-w-lg"
				onSubmit={async (e) => {
					e.preventDefault();
					if (busy) return;
					const f = new FormData(e.currentTarget),
						email =
							challenge?.email ?? String(f.get("email")).trim().toLowerCase(),
						password = String(f.get("next"));
					if (
						!challenge &&
						(password !== f.get("confirm") ||
							password.trim().length < 8 ||
							new TextEncoder().encode(password).length > 72)
					)
						return report(
							"Use 8 or more characters, up to 72 bytes, and match both passwords.",
						);
					wait(true);
					report("");
					try {
						const next =
							challenge?.next ?? (await sandboxProof(email, password));
						const current = reset
							? undefined
							: await sandboxProof(email, String(f.get("current")));
						const resend =
							(e.nativeEvent as SubmitEvent).submitter?.getAttribute("name") ===
							"resend";
						const verification =
							challenge && !resend
								? { challenge: challenge.challenge, code: f.get("code") }
								: undefined;
						const response = await fetch("/api/local/password", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ email, next, current, verification }),
						});
						const result = await response.json<{
							error?: string;
							data?: { challenge?: string; changed?: boolean };
						}>();
						if (!response.ok) throw Error(result.error ?? "Please try again.");
						if (result.data?.challenge)
							set({ email, next, challenge: result.data.challenge });
						else if (result.data?.changed) finish(true);
						else throw Error("Please start again.");
					} catch (err) {
						report((err as Error).message);
					} finally {
						wait(false);
					}
				}}
			>
				<h2>
					{challenge
						? "Check your inbox"
						: reset
							? "Reset password"
							: "Change password"}
				</h2>
				{challenge ? (
					<>
						<p className="break-all">
							If an account exists for {challenge.email}, enter the code we sent
							within 10 minutes.
						</p>
						<Field label="Verification code">
							<input
								required
								name="code"
								inputMode="numeric"
								autoComplete="one-time-code"
								pattern="[0-9]{6}"
								maxLength={6}
							/>
						</Field>
						<button
							disabled={busy}
							type="button"
							onClick={() => {
								set(undefined);
								report("");
							}}
						>
							Start over
						</button>
					</>
				) : (
					<>
						<p>Choose a unique sandbox password with at least 8 characters.</p>
						<Field label="Account email">
							<input
								type="email"
								required
								name="email"
								autoComplete="username"
							/>
						</Field>
						{!reset && (
							<Field label="Current password">
								<input
									type="password"
									name="current"
									required
									autoComplete="current-password"
								/>
							</Field>
						)}
						<Field label="New password">
							<input
								required
								type="password"
								autoComplete="new-password"
								name="next"
								minLength={8}
								maxLength={72}
							/>
						</Field>
						<Field label="Confirm new password">
							<input
								required
								type="password"
								autoComplete="new-password"
								name="confirm"
								minLength={8}
								maxLength={72}
							/>
						</Field>
					</>
				)}
				{error && (
					<p role="alert" className="text-rose-300">
						{error}
					</p>
				)}
				<button type="submit" disabled={busy} className="btn justify-center">
					{busy
						? "Please wait…"
						: reset && !challenge
							? "Send reset code"
							: "Update password"}
				</button>
				{challenge && (
					<button
						type="submit"
						name="resend"
						formNoValidate
						disabled={busy || seconds > 0}
						className="text-emerald-300 disabled:opacity-60"
					>
						{seconds ? `Resend code in ${seconds}s` : "Resend code"}
					</button>
				)}{" "}
				<Link
					className="text-emerald-300"
					to={reset ? "/login" : "/reset-password"}
				>
					{reset ? "Back to sign in" : "Forgot password?"}
				</Link>
			</form>
		</Card>
	);
}
