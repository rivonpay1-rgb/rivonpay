import { useState } from "react";
const path = "/api/demo/merchant/transactions/RP-1042";
export function Code() {
	const [js, set] = useState(false),
		[msg, copy] = useState("Copy code");
	const snippet = js
		? "const response = await fetch('" +
			path +
			"')\nconsole.log(await response.json())"
		: `curl ${location.origin}${path}`;
	return (
		<div className="card">
			<div className="row justify-between">
				<select
					aria-label="Language"
					onChange={() => {
						set(!js);
						copy("Copy code");
					}}
				>
					<option>cURL</option>
					<option>JavaScript</option>
				</select>
				<button
					type="button"
					onClick={() =>
						navigator.clipboard
							.writeText(snippet)
							.then(() => copy("Copied"))
							.catch(() => copy("Select text manually"))
					}
				>
					{msg}
				</button>
			</div>
			<pre>
				<em>{snippet.split(" ")[0]}</em>
				{snippet.slice(snippet.indexOf(" "))}
			</pre>
			<small>200 · Response excerpt</small>
			<pre>
				{'{\n  "demo": '}
				<em>true</em>
				{',\n  "data": {\n    "id": '}
				<em>"RP-1042"</em>
				{',\n    "status": '}
				<em>"successful"</em>
				{"\n  }\n}"}
			</pre>
		</div>
	);
}
