import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ command }) => {
	if (command === "build") process.env.CLOUDFLARE_ENV = "demo";
	return {
		plugins: [
			react(),
			tailwind(),
			cloudflare({ viteEnvironment: { name: "rivonpay" } }),
		],
	};
});
