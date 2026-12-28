import { useState } from "react";
import { Send } from "lucide-react";
import { change } from "../../services/review";
import { Field } from "../common/ui";
export default function Telegram({ handle }: { handle: string }) {
	const [busy, wait] = useState(false),
		[message, set] = useState("");
	return (
		<details className="mb-6">
			<summary>
				<Send size={18} className="inline mx-2 text-emerald-300" />
				Telegram{" "}
				<small className="ml-2 break-all">
					{handle || "Set support username"}
				</small>
			</summary>
			<form
				className="telegram-box flex-wrap"
				onChange={() => set("")}
				onSubmit={async (e) => {
					e.preventDefault();
					const value = String(
						new FormData(e.currentTarget).get("handle"),
					).trim();
					wait(true);
					try {
						await change({ action: "telegram", handle: value });
						set(`Saved. The waiting page now shows ${value}`);
					} catch (err) {
						set((err as Error).message);
					} finally {
						wait(false);
					}
				}}
			>
				<div className="flex-1 min-w-0">
					<Field label="Support Telegram username">
						<input
							required
							name="handle"
							placeholder="@your_support"
							defaultValue={handle}
							pattern="@[A-Za-z][A-Za-z0-9_]{2,31}"
							title="Enter @ followed by 3–32 letters, digits or underscores"
						/>
					</Field>
					<small>
						Use a verified support account. This link appears on customer review
						pages.
					</small>
				</div>
				<button type="submit" className="btn" disabled={busy}>
					Save Telegram
				</button>
				{message && (
					<div role="status" className="w-full break-all">
						{message}
					</div>
				)}
			</form>
		</details>
	);
}
