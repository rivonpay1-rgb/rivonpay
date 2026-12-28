import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
const id = config.env.demo.d1_databases[0].database_id;
if (
	!id ||
	!process.env.CLOUDFLARE_ACCOUNT_ID ||
	process.env.RIVONPAY_APPROVED !== "fictional-demo"
) {
	throw Error(
		"Deployment blocked. Complete the account, database and fictional-data review in README.md.",
	);
}
const run = (bin, ...args) =>
	execFileSync(process.execPath, [bin, ...args], {
		stdio: "inherit",
		env: { ...process.env, CLOUDFLARE_ENV: "demo" },
	});
run("node_modules/vite/bin/vite.js", "build");
const file = "dist/rivonpay/wrangler.json";
const built = JSON.parse(readFileSync(file, "utf8"));
if (
	built.name !== "rivonpay-demo" ||
	!built.ratelimits?.length ||
	built.vars.STAGE !== "demo" ||
	built.d1_databases[0].database_id !== id
)
	throw Error("Unexpected deployment target");
run(
	"node_modules/wrangler/bin/wrangler.js",
	"deploy",
	"--config",
	file,
	"--name",
	"rivonpay-demo",
	...(process.env.RIVONPAY_SECRETS_FILE
		? ["--secrets-file", process.env.RIVONPAY_SECRETS_FILE]
		: []),
);
