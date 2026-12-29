import { sandboxProof } from "../../services/team";
import { editable } from "../../services/review";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Card, Field } from "../../components/common/ui";
export default function Login() {
	const go = useNavigate();
	const [password] = useState(() => crypto.randomUUID().slice(0, 8));
	const [visible, show] = useState(false),
		[error, set] = useState(""),
		[busy, wait] = useState(false);
	const email = "merchant@fern.example";
	return (
		<div className="split">
			<div>
				<h1>Sign in</h1>
				<p>
					{editable
						? "Enter your email and password to open your dashboard."
						: "Use the sample credentials to explore this sandbox. Never enter a real password."}
				</p>
				<Link className="text-emerald-300" to="/contact">
					Contact us →
				</Link>
			</div>
			<Card>
				<form
					className="grid gap-4"
					onChange={() => set("")}
					onSubmit={async (e) => {
						e.preventDefault();
						const form = e.currentTarget;
						const credentials = Object.fromEntries(new FormData(form));
						credentials.email = String(credentials.email).trim().toLowerCase();
						const sample =
							String(credentials.email).trim().toLowerCase() === email;
						if (sample ? credentials.password !== password : !editable) {
							set("Incorrect email or password.");
							return;
						}
						wait(true);
						set("");
						try {
							if (editable) {
								if (!sample)
									credentials.password = await sandboxProof(
										String(credentials.email),
										String(credentials.password),
									);
								const res = await fetch(
									sample ? "/api/local/logout" : "/api/local/login",
									{
										method: "POST",
										headers: { "Content-Type": "application/json" },
										body: JSON.stringify(sample ? {} : credentials),
									},
								);
								if (res.ok && !sample) {
									const { status } = (await res.json()) as { status: string };
									if (status === "pending" || status === "declined") {
										form.reset();
										go("/registration-status", { replace: true });
										return;
									}
								}
								if (!res.ok) {
									set(((await res.json()) as { error: string }).error);
									return;
								}
							}
							form.reset();
							go("/demo/merchant", { replace: true });
						} catch {
							set("Unable to reach the sandbox.");
						} finally {
							wait(false);
						}
					}}
				>
					<Field label="Email">
						<input name="email" type="email" required autoComplete="username" />
					</Field>
					<div className="relative">
						<Field label="Password">
							<input
								name="password"
								required
								type={visible ? "text" : "password"}
								autoComplete="current-password"
								className="pr-14"
							/>
						</Field>
						<button
							type="button"
							aria-label={visible ? "Hide password" : "Show password"}
							className="absolute right-1 bottom-1"
							onClick={() => show(!visible)}
						>
							{visible ? <EyeOff size={16} /> : <Eye size={16} />}
						</button>
					</div>
					{error && (
						<div role="alert" className="text-rose-300">
							{error}
						</div>
					)}
					<button className="btn justify-center" disabled={busy} type="submit">
						Sign in <ArrowRight size={16} />
					</button>

					<button
						type="button"
						disabled={busy}
						onClick={(e) => {
							const fields = e.currentTarget.form?.elements;
							if (fields) {
								(fields.namedItem("email") as HTMLInputElement).value = email;
								(fields.namedItem("password") as HTMLInputElement).value =
									password;
								set("");
							}
						}}
					>
						Fill demo credentials
					</button>
				</form>
				<a
					className="inline-block mt-4 text-emerald-300"
					href="/reset-password"
				>
					Forgot password?
				</a>
			</Card>
		</div>
	);
}
