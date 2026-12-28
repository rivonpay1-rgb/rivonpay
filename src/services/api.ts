import type { Result } from "../types/demo";
export async function read<T>(
	path: string,
	signal: AbortSignal,
): Promise<Result<T>> {
	const response = await fetch(`/api/demo/${path}`, { signal });
	if (!response.ok)
		throw Error(
			"Sandbox data unavailable. Check the filters and local database.",
		);
	return response.json();
}
