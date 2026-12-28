import { useEffect, useState, useCallback } from "react";
import { change, editable, type Review } from "../services/review";
export function useReview() {
	const [authorized, authorize] = useState(false);
	const [data, set] = useState<Review>({
		applications: [],
		profiles: editable
			? []
			: [
					{ id: 1, label: "Sandbox A", active: 1 },
					{ id: 2, label: "Sandbox B", active: 0 },
				],
	});
	const [error, report] = useState(""),
		[busy, wait] = useState(false);
	const load = useCallback(async () => {
		if (!editable) return;
		try {
			const res = await fetch("/api/local/review");
			if (res.status === 401) {
				authorize(false);
				set({
					applications: [],
					profiles: [{ id: 1, label: "Sandbox A", active: 1 }],
				});
				return;
			}
			if (!res.ok) throw Error();
			authorize(true);
			set(((await res.json()) as { data: Review }).data);
		} catch {
			report("Could not load local reviews. Check local migrations.");
		}
	}, []);
	useEffect(() => {
		load();
		if (!editable) return;
		const timer = setInterval(load, 5000);
		return () => clearInterval(timer);
	}, [load]);
	async function save(command: Record<string, unknown>) {
		wait(true);
		report("");
		try {
			const result = await change(command);
			await load();
			return result;
		} catch (e) {
			report((e as Error).message);
			await load();
		} finally {
			wait(false);
		}
	}
	return { authorized, ...data, busy, error, save };
}
