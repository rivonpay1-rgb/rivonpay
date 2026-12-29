import Ledger from "../components/merchant/Ledger";
import { editable } from "../services/review";
import { useState, useEffect } from "react";
import { Link, NavLink, Navigate, useParams } from "react-router-dom";
import {
	ShieldCheck,
	LayoutDashboard,
	ArrowLeftRight,
	Wallet,
	RotateCcw,
	ChartColumn,
	Code2,
	Settings,
	Headphones,
	Users,
	Contact,
} from "lucide-react";
import { Logo, Status } from "../components/common/ui";
import Workspace from "../pages/merchant/Workspace";
import Admin, { reports } from "../pages/admin/Admin";
import "../styles/portal.css";
export default function Portal() {
	const { role, page = "overview" } = useParams(),
		admin = role === "admin";
	const [personal, identify] = useState(false);
	const [waiting, redirect] = useState(false);
	const [signed, set] = useState<boolean | null>(editable ? null : false);
	useEffect(() => {
		if (!editable) return;
		const check = async () => {
			try {
				const res = await fetch("/api/local/session");
				const data = (await res.json()) as {
					authenticated: boolean;
					application?: { status: string };
				};
				redirect(!!data.application && data.application.status !== "approved");
				identify(data.authenticated || data.application?.status === "approved");
				set(data.authenticated);
			} catch {
				identify(false);
				set(false);
			}
		};
		check();
		const timer = setInterval(check, 5000);
		return () => clearInterval(timer);
	}, []);
	if (waiting) return <Navigate to="/registration-status" replace />;
	if (signed === null) return <p role="status">Opening dashboard…</p>;
	if (admin && !signed) return <Navigate to="/demo/merchant" replace />;
	const names = admin
		? ["Summary", "Users Tool", "Account Details", "API Management"]
		: [
				"Overview",
				"Transactions",
				"Settlements",
				"Refunds",
				"Reports",
				"API Integration",
				"Settings",
				"Support",
			];
	const icons = admin
		? [LayoutDashboard, Users, Contact, Code2]
		: [
				LayoutDashboard,
				ArrowLeftRight,
				Wallet,
				RotateCcw,
				ChartColumn,
				Code2,
				Settings,
				Headphones,
			];
	const current = admin && page === "overview" ? "summary" : page;
	const titles = admin ? [...names, ...reports] : names;
	const paths = titles.map((x) => x.toLowerCase().replace(" ", "-"));
	if (!paths.includes(current) || (!admin && role !== "merchant"))
		return <Navigate to="/login" replace />;
	return (
		<div className="portal">
			<aside>
				<Logo />
				<div className="side">
					{names.map((name, i) => {
						const Icon = icons[i];
						return (
							<NavLink
								key={name}
								className={current === paths[i] ? "row active" : "row"}
								to={`/demo/${role}/${paths[i]}`}
							>
								<Icon size={18} />
								{name}
							</NavLink>
						);
					})}
					{signed && !admin && (
						<Link className="row" to="/demo/admin">
							<ShieldCheck size={18} />
							Admin Console
						</Link>
					)}
				</div>
			</aside>
			<main>
				<div className="row flex-wrap">
					<Status value="Demo / Sandbox" />
					{admin && (
						<Link className="text-emerald-300" to="/demo/merchant">
							← Dashboard
						</Link>
					)}
					<small>
						{admin
							? "Admin · All stores"
							: personal
								? "My account"
								: "Sample data"}{" "}
						· {personal ? "Signed in" : "Read only"}
					</small>
					{editable ? (
						<button
							type="button"
							className="ml-auto"
							onClick={async () => {
								const res = await fetch("/api/local/logout", {
									method: "POST",
									headers: { "Content-Type": "application/json" },
									body: "{}",
								});
								if (res.ok) location.replace("/login");
							}}
						>
							Sign out
						</button>
					) : (
						<Link className="ml-auto text-sm text-emerald-300" to="/login">
							Sign out
						</Link>
					)}
				</div>
				<h1>{titles[paths.indexOf(current)]}</h1>
				{admin ? (
					<Admin page={current} />
				) : personal &&
					[
						"overview",
						"transactions",
						"reports",
						"settlements",
						"refunds",
					].includes(page) ? (
					page === "refunds" ? (
						<p>No sandbox refunds have been issued.</p>
					) : (
						<Ledger key={page} view={page} />
					)
				) : (
					<Workspace page={page} />
				)}
			</main>
		</div>
	);
}
