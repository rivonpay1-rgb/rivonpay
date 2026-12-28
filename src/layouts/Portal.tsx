import { Link, NavLink, Navigate, useParams } from "react-router-dom";
import {
	LayoutDashboard,
	ArrowLeftRight,
	Wallet,
	RotateCcw,
	ChartColumn,
	Code2,
	Settings,
	Headphones,
	Store,
} from "lucide-react";
import { Logo, Status } from "../components/common/ui";
import Workspace from "../pages/merchant/Workspace";
import Admin from "../pages/admin/Admin";
import "../styles/portal.css";
export default function Portal() {
	const { role, page = "overview" } = useParams(),
		admin = role === "admin";
	const names = admin
		? [
				"Overview",
				"Merchants",
				"Transactions",
				"Settlements",
				"Refunds",
				"Revenue Reports",
				"Support",
				"Settings",
			]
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
	const icons = [
		LayoutDashboard,
		...(admin ? [Store] : []),
		ArrowLeftRight,
		Wallet,
		RotateCcw,
		ChartColumn,
		...(admin ? [Headphones, Settings] : [Code2, Settings, Headphones]),
	];
	const paths = names.map((s) => s.toLowerCase().replace(" ", "-"));
	if (!paths.includes(page) || (!admin && role !== "merchant"))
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
								className={page === paths[i] ? "row active" : "row"}
								to={`/demo/${role}/${paths[i]}`}
							>
								<Icon size={18} />
								{name}
							</NavLink>
						);
					})}
				</div>
			</aside>
			<main>
				<div className="row flex-wrap">
					<Status value="Demo / Sandbox" />
					<small>
						{admin ? "Admin · All stores" : "Merchant · Fern Studio"} · Read
						only
					</small>
					<Link className="ml-auto text-sm text-emerald-300" to="/login">
						Switch view
					</Link>
				</div>
				<h1>{names[paths.indexOf(page)]}</h1>
				{admin ? <Admin page={page} /> : <Workspace page={page} />}
			</main>
		</div>
	);
}
