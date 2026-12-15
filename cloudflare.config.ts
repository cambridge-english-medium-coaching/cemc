import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "cemc",
		compatibilityDate: "2026-12-15",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint,
		assets: {
			htmlHandling: "none",
			notFoundHandling: "none",
			runWorkerFirst: [
				"/",
				"/index",
				"/services",
				"/pricing",
				"/books",
				"/contact",
				"/tutorial",
				"/*.html",
				"/admin",
				"/admin/*",
				"/api/*",
			],
		},
		observability: {
			enabled: true,
			logs: { enabled: true, headSamplingRate: 1 },
			traces: { enabled: true, headSamplingRate: 0.01 },
		},
		env: {
			DB: bindings.d1({ id: "8a2f9032-10ac-4cbe-9909-1798439b5b50" }),
			ASSETS: bindings.assets(),
			SUPABASE_URL: bindings.text("https://iwmijzkrvnhdbnvrstkd.supabase.co"),
			SUPABASE_PUBLISHABLE_KEY: bindings.text("sb_publishable_Tds1JivJqa3mpO6PM3JpgA_BkuH4zmR"),
		},
	},
});
