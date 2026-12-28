import { useEffect, useState } from "react";
import { read } from "../services/api";
import type { Result } from "../types/demo";
export function useDemo<T>(path: string) {
	const [state, set] = useState<{
		path: string;
		result?: Result<T>;
		error?: string;
	}>({ path: "" });
	useEffect(() => {
		const ctrl = new AbortController();
		read<T>(path, ctrl.signal)
			.then((result) => set({ path, result }))
			.catch((e) => {
				if (!ctrl.signal.aborted) set({ path, error: e.message });
			});
		return () => ctrl.abort();
	}, [path]);
	return state.path === path ? state : { result: undefined, error: undefined };
}
