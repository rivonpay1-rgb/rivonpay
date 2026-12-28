import { useReview } from "../../hooks/useReview";
import { editable } from "../../services/review";
import { Link } from "react-router-dom";
import Workspace from "../merchant/Workspace";
import { platform } from "../../components/admin/metrics";
import Accounts from "../../components/admin/Accounts";
import Api from "../../components/admin/Api";
export const reports = [
	"Merchants",
	"Transactions",
	"Settlements",
	"Refunds",
	"Revenue Reports",
	"Support",
	"Settings",
];
function ReviewQueue() {
	const { authorized, applications, error } = useReview();
	if (!authorized) return null;
	const pending = applications.filter((a) => a.status === "pending");
	return (
		<Link
			className="row flex-wrap justify-between rounded-xl bg-emerald-400/10 p-4 text-emerald-200"
			to="/demo/admin/users-tool"
		>
			{error || `${pending.length} applications pending review`}
			<span>All users →</span>
		</Link>
	);
}
export default function Admin({ page }: { page: string }) {
	if (page === "users-tool" || page === "account-details")
		return <Accounts details={page === "account-details"} />;
	if (page === "api-management") return <Api />;
	return (
		<>
			{editable && page === "summary" && <ReviewQueue />}
			<div className="row flex-wrap text-sm text-emerald-300">
				{reports.map((name) => (
					<Link
						key={name}
						to={`/demo/admin/${name.toLowerCase().replace(" ", "-")}`}
					>
						{name}
					</Link>
				))}
			</div>
			<Workspace
				page={page === "summary" ? "overview" : page}
				admin={platform}
			/>
		</>
	);
}
