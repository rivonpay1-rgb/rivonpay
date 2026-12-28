import Workspace from "../merchant/Workspace";
import { platform } from "../../components/admin/metrics";
export default function Admin({ page }: { page: string }) {
	return <Workspace page={page} admin={platform} />;
}
