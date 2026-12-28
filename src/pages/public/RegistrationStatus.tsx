import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
	CircleCheck,
	Clock3,
	Send,
	ClipboardList,
	ChevronRight,
} from "lucide-react";
import { CTA } from "../../components/common/ui";
import { editable } from "../../services/review";
type State = {
	application?: { status: string; id: number; reason: string };
	telegram: string;
};
export default function RegistrationStatus() {
	const [state, set] = useState<State>(),
		[error, report] = useState(false);
	useEffect(() => {
		if (!editable) return;
		const controller = new AbortController();
		async function load() {
			try {
				const res = await fetch("/api/local/session", {
					signal: controller.signal,
				});
				if (!res.ok) throw Error();
				set((await res.json()) as State);
				report(false);
			} catch {
				if (!controller.signal.aborted) report(true);
			}
		}
		load();
		const timer = setInterval(load, 5000);
		return () => {
			controller.abort();
			clearInterval(timer);
		};
	}, []);
	const app = state?.application,
		handle = state?.telegram;
	if (!app)
		return (
			<section className="wrap inner">
				<h2>
					{error
						? "Retrying status check…"
						: editable && !state
							? "Checking your application…"
							: "Sign in to check your application"}
				</h2>
				<CTA to="/login">Sign in</CTA>
			</section>
		);
	const approved = app.status === "approved",
		pending = app.status === "pending";
	const Icon = approved ? CircleCheck : pending ? Clock3 : ClipboardList;
	return (
		<section className="wrap inner">
			<div className="enroll review-page">
				<div className="review-icon">
					<Icon size={38} />
				</div>
				<div className="text-xs tracking-widest uppercase text-emerald-300">
					Sandbox · Application #{app.id}
				</div>
				<div aria-live="polite">
					<h1>
						{pending
							? "Waiting for admin approval"
							: approved
								? "Your application is approved"
								: "Application declined"}
					</h1>
					<p>
						{pending
							? "We’ve received your application. This page updates automatically when the review is complete."
							: approved
								? "Your dashboard is ready. Sign in with the password you chose during registration."
								: app.reason}
					</p>
				</div>
				<div className="review-steps">
					<span>
						<CircleCheck size={17} />
						Submitted
					</span>
					<ChevronRight size={15} />
					<span>
						<Icon size={17} />
						{pending ? "In review" : approved ? "Approved" : "Declined"}
					</span>
					<ChevronRight size={15} />
					<span className={approved ? "" : "text-slate-400"}>Dashboard</span>
				</div>
				{approved ? (
					<CTA to="/login">Sign in to dashboard</CTA>
				) : (
					<div className="telegram-box">
						<Send size={26} />
						<div>
							{handle ? (
								<>
									<b>Please contact us on Telegram</b>
									<a
										className="block text-emerald-300 break-all"
										href={`https://t.me/${handle.slice(1)}`}
										target="_blank"
										rel="noopener noreferrer"
									>
										{handle} ↗
									</a>
								</>
							) : (
								<b>Telegram contact pending setup</b>
							)}
							<small className="block">
								Never share your password or verification codes.
							</small>
						</div>
					</div>
				)}
				{error && <p role="alert">Connection interrupted. Retrying…</p>}
				{!approved && (
					<Link className="block mt-6 text-slate-300" to="/login">
						Back to sign in
					</Link>
				)}
			</div>
		</section>
	);
}
