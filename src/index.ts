import { renderAdminPage } from "./admin.ts";
import {
	clearSessionCookie,
	createSessionCookie,
	hashPassword,
	isAdminConfigured,
	isAuthenticated,
	verifyAdminCredentials,
} from "./auth.ts";
import {
	type DeletableTable,
	deleteRowById,
	ensureInitialized,
	isD1SyncPending,
	loadSiteContent,
	resetAllContentToDefaults,
	saveBook,
	saveContactItem,
	saveNavLink,
	savePricingPlan,
	saveService,
	saveTestimonial,
	saveTutorial,
	setD1SyncPending,
	updateSettingsBatch,
} from "./db.ts";
import {
	isSupabaseReadConfigured,
	isSupabaseWriteConfigured,
	loadSiteContentFromSupabase,
	probeSupabaseHealth,
	type SupabaseRuntimeEnv,
	syncAllContentToSupabase,
} from "./supabase.ts";
import { type PageSlug, renderPage } from "./templates.ts";
import type { HybridDataSource, SiteContent } from "./types.ts";

const PAGE_ROUTES: Record<string, PageSlug> = {
	"/": "index",
	"/services": "services",
	"/pricing": "pricing",
	"/books": "books",
	"/contact": "contact",
	"/tutorial": "tutorial",
};

const LEGACY_REDIRECTS: Record<string, string> = {
	"/index": "/",
	"/index/": "/",
	"/index.html": "/",
	"/services/": "/services",
	"/services.html": "/services",
	"/pricing/": "/pricing",
	"/pricing.html": "/pricing",
	"/books/": "/books",
	"/books.html": "/books",
	"/contact/": "/contact",
	"/contact.html": "/contact",
	"/tutorial/": "/tutorial",
	"/tutorial.html": "/tutorial",
};

const VALID_TABLES = new Set<DeletableTable>([
	"nav_links",
	"services",
	"pricing_plans",
	"books",
	"contact_items",
	"tutorials",
	"testimonials",
]);

function htmlResponse(html: string, status = 200, extraHeaders?: HeadersInit): Response {
	const headers = new Headers(extraHeaders);
	headers.set("Content-Type", "text/html; charset=utf-8");
	headers.set("Cache-Control", "no-store");
	return new Response(html, { status, headers });
}

async function readJsonBody<T>(request: Request): Promise<T | null> {
	try {
		const lenHeader = request.headers.get("Content-Length");
		if (lenHeader && Number.parseInt(lenHeader, 10) > 1_000_000) {
			return null;
		}
		return (await request.json()) as T;
	} catch {
		return null;
	}
}

function asStr(val: unknown, fallback = ""): string {
	if (typeof val === "string") return val;
	if (typeof val === "number" || typeof val === "boolean") return String(val);
	return fallback;
}

function asNum(val: unknown, fallback = 0): number {
	const parsed = typeof val === "number" ? val : Number(asStr(val, ""));
	return Number.isFinite(parsed) ? parsed : fallback;
}

function getEdgeCache(): Cache | null {
	try {
		const storage = caches as unknown as { default?: Cache };
		return storage.default ?? null;
	} catch {
		return null;
	}
}

const EDGE_CACHE_VERSION = "v7";
const MEMORY_CACHE_TTL_MS = 15_000;
let memoryContentCache: {
	content: SiteContent;
	source: HybridDataSource;
	expiresAt: number;
} | null = null;

function buildEdgeCacheKey(origin: string, routePath: string): Request {
	return new Request(`${origin}${routePath}?__v=${EDGE_CACHE_VERSION}`, { method: "GET" });
}

async function purgePublicPageCache(origin: string): Promise<void> {
	memoryContentCache = null;
	const cache = getEdgeCache();
	if (!cache) return;
	await Promise.all(
		Object.keys(PAGE_ROUTES).map((routePath) => cache.delete(buildEdgeCacheKey(origin, routePath))),
	);
}

async function loadHybridSiteContent(
	env: Env,
): Promise<{ content: SiteContent; source: HybridDataSource }> {
	const now = Date.now();
	if (memoryContentCache && now < memoryContentCache.expiresAt) {
		return { content: memoryContentCache.content, source: memoryContentCache.source };
	}

	const supaEnv = env as Env & SupabaseRuntimeEnv;
	const d1Ahead = await isD1SyncPending(env.DB);
	let resolved: { content: SiteContent; source: HybridDataSource };
	if (d1Ahead) {
		resolved = { content: await loadSiteContent(env.DB), source: "d1-authoritative" };
	} else if (isSupabaseReadConfigured(supaEnv)) {
		const remote = await loadSiteContentFromSupabase(supaEnv);
		resolved = remote
			? { content: remote, source: "supabase" }
			: { content: await loadSiteContent(env.DB), source: "d1-fallback" };
	} else {
		resolved = { content: await loadSiteContent(env.DB), source: "d1-fallback" };
	}

	memoryContentCache = {
		content: resolved.content,
		source: resolved.source,
		expiresAt: Date.now() + MEMORY_CACHE_TTL_MS,
	};
	return resolved;
}

async function finalizeAdminWrite(
	request: Request,
	env: Env,
): Promise<{ syncedToSupabase: boolean; syncError?: string }> {
	const origin = new URL(request.url).origin;
	await purgePublicPageCache(origin);
	const supaEnv = env as Env & SupabaseRuntimeEnv;

	if (isSupabaseWriteConfigured(supaEnv)) {
		const snapshot = await loadSiteContent(env.DB);
		const syncRes = await syncAllContentToSupabase(supaEnv, snapshot);
		if (syncRes.ok) {
			await setD1SyncPending(env.DB, false);
			return { syncedToSupabase: true };
		}
		await setD1SyncPending(env.DB, true);
		return { syncedToSupabase: false, syncError: syncRes.reason };
	}

	await setD1SyncPending(env.DB, true);
	return { syncedToSupabase: false };
}

async function handleAdminApi(request: Request, url: URL, env: Env): Promise<Response> {
	await ensureInitialized(env.DB);
	const path = url.pathname;
	const method = request.method.toUpperCase();

	if (path === "/api/admin/setup" && method === "POST") {
		if (await isAdminConfigured(env.DB)) {
			return Response.json({ error: "Admin password is already configured." }, { status: 409 });
		}
		const body = await readJsonBody<{ password?: string }>(request);
		const password = body?.password ?? "";
		if (password.length < 6 || password.length > 128) {
			return Response.json(
				{ error: "Password must be between 6 and 128 characters." },
				{ status: 400 },
			);
		}
		const hash = await hashPassword(password);
		await env.DB.prepare(
			"INSERT INTO admin_config (key, value) VALUES ('password_hash', ?) ON CONFLICT(key) DO NOTHING",
		)
			.bind(hash)
			.run();
		const cookie = await createSessionCookie(request, env.DB);
		return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie } });
	}

	if (path === "/api/admin/login" && method === "POST") {
		const body = await readJsonBody<{ password?: string }>(request);
		const password = body?.password ?? "";
		const valid = await verifyAdminCredentials(env.DB, password);
		if (!valid) {
			return Response.json({ error: "Invalid password." }, { status: 401 });
		}
		const cookie = await createSessionCookie(request, env.DB);
		return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie } });
	}

	if (path === "/api/admin/logout" && method === "POST") {
		return Response.json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie(request) } });
	}

	const authed = await isAuthenticated(request, env.DB);
	if (!authed) {
		return Response.json({ error: "Unauthorized" }, { status: 401 });
	}

	if (path === "/api/admin/content" && method === "GET") {
		const [content, d1SyncPending] = await Promise.all([
			loadSiteContent(env.DB),
			isD1SyncPending(env.DB),
		]);
		content.hybrid = {
			supabaseReadConfigured: isSupabaseReadConfigured(env),
			supabaseWriteConfigured: isSupabaseWriteConfigured(env),
			d1SyncPending,
			edgeCacheEnabled: getEdgeCache() !== null,
		};
		return Response.json(content, { headers: { "Cache-Control": "no-store" } });
	}

	if (path === "/api/admin/sync" && method === "POST") {
		await purgePublicPageCache(url.origin);
		if (!isSupabaseWriteConfigured(env)) {
			return Response.json(
				{
					error:
						"SUPABASE_SECRET_KEY secret is not configured on Cloudflare Worker yet. Add it with `npx cf workers secrets update SUPABASE_SECRET_KEY` to push edits to Supabase.",
				},
				{ status: 400 },
			);
		}
		const snapshot = await loadSiteContent(env.DB);
		const syncRes = await syncAllContentToSupabase(env, snapshot);
		if (!syncRes.ok) {
			return Response.json({ error: syncRes.reason || "Supabase sync failed." }, { status: 502 });
		}
		await setD1SyncPending(env.DB, false);
		return Response.json({ ok: true, syncedToSupabase: true });
	}

	if (path === "/api/admin/settings" && method === "PUT") {
		const body = await readJsonBody<{ settings?: Record<string, string> }>(request);
		if (!body?.settings || typeof body.settings !== "object") {
			return Response.json({ error: "Missing settings payload." }, { status: 400 });
		}
		const updated = await updateSettingsBatch(env.DB, body.settings);
		const sync = await finalizeAdminWrite(request, env);
		return Response.json({ ok: true, updated, ...sync });
	}

	if (path === "/api/admin/password" && method === "PUT") {
		const body = await readJsonBody<{ password?: string }>(request);
		const password = body?.password ?? "";
		if (password.length < 6 || password.length > 128) {
			return Response.json(
				{ error: "Password must be between 6 and 128 characters." },
				{ status: 400 },
			);
		}
		const hash = await hashPassword(password);
		await env.DB.prepare(
			"INSERT INTO admin_config (key, value) VALUES ('password_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
		)
			.bind(hash)
			.run();
		return Response.json({ ok: true });
	}

	if (path === "/api/admin/reset" && method === "POST") {
		await resetAllContentToDefaults(env.DB);
		const sync = await finalizeAdminWrite(request, env);
		return Response.json({ ok: true, ...sync });
	}

	const itemMatch = path.match(/^\/api\/admin\/items\/([a-z_]+)(?:\/(\d+))?$/);
	if (itemMatch) {
		const table = itemMatch[1] as DeletableTable;
		const idParam = itemMatch[2] ? Number.parseInt(itemMatch[2], 10) : null;
		if (!VALID_TABLES.has(table)) {
			return Response.json({ error: "Unknown content table." }, { status: 404 });
		}

		if (method === "DELETE" && idParam && idParam > 0) {
			await deleteRowById(env.DB, table, idParam);
			const sync = await finalizeAdminWrite(request, env);
			return Response.json({ ok: true, ...sync });
		}

		if (method === "POST") {
			const payload = await readJsonBody<Record<string, unknown>>(request);
			if (!payload) {
				return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
			}
			switch (table) {
				case "nav_links":
					if (!asStr(payload.label).trim()) {
						return Response.json({ error: "Label is required." }, { status: 400 });
					}
					await saveNavLink(env.DB, {
						id: typeof payload.id === "number" ? payload.id : undefined,
						label: asStr(payload.label),
						href: asStr(payload.href, "#"),
						match_page: asStr(payload.match_page),
						sort_order: asNum(payload.sort_order, 0),
						is_active: asNum(payload.is_active, 1),
					});
					break;
				case "services":
					if (!asStr(payload.title).trim()) {
						return Response.json({ error: "Title is required." }, { status: 400 });
					}
					await saveService(env.DB, {
						id: typeof payload.id === "number" ? payload.id : undefined,
						title: asStr(payload.title),
						image_url: asStr(payload.image_url, "/images/blog_1.jpg"),
						line1: asStr(payload.line1),
						line2: asStr(payload.line2),
						rating: asStr(payload.rating, "4.5"),
						meta_schedule: asStr(payload.meta_schedule),
						meta_duration: asStr(payload.meta_duration),
						meta_fee: asStr(payload.meta_fee),
						sort_order: asNum(payload.sort_order, 0),
					});
					break;
				case "pricing_plans":
					if (!asStr(payload.title).trim() || !asStr(payload.price).trim()) {
						return Response.json({ error: "Title and price are required." }, { status: 400 });
					}
					await savePricingPlan(env.DB, {
						id: typeof payload.id === "number" ? payload.id : undefined,
						title: asStr(payload.title),
						price: asStr(payload.price),
						period: asStr(payload.period),
						target_group: asStr(payload.target_group),
						subjects_note: asStr(payload.subjects_note),
						color_theme: asStr(payload.color_theme),
						sort_order: asNum(payload.sort_order, 0),
					});
					break;
				case "books":
					if (!asStr(payload.title).trim()) {
						return Response.json({ error: "Title is required." }, { status: 400 });
					}
					await saveBook(env.DB, {
						id: typeof payload.id === "number" ? payload.id : undefined,
						category: asStr(payload.category, "igcse"),
						title: asStr(payload.title),
						subtitle: asStr(payload.subtitle),
						cover_url: asStr(payload.cover_url, "/images/logo.svg"),
						download_url: asStr(payload.download_url, "#"),
						cta_text: asStr(payload.cta_text, "click to download"),
						sort_order: asNum(payload.sort_order, 0),
					});
					break;
				case "contact_items":
					if (!asStr(payload.heading).trim() || !asStr(payload.detail).trim()) {
						return Response.json({ error: "Heading and detail are required." }, { status: 400 });
					}
					await saveContactItem(env.DB, {
						id: typeof payload.id === "number" ? payload.id : undefined,
						heading: asStr(payload.heading),
						detail: asStr(payload.detail),
						link_href: asStr(payload.link_href),
						sort_order: asNum(payload.sort_order, 0),
					});
					break;
				case "tutorials":
					if (!asStr(payload.title).trim() || !asStr(payload.embed_url).trim()) {
						return Response.json({ error: "Title and embed URL are required." }, { status: 400 });
					}
					await saveTutorial(env.DB, {
						id: typeof payload.id === "number" ? payload.id : undefined,
						category: asStr(payload.category, "MATHS"),
						title: asStr(payload.title),
						embed_url: asStr(payload.embed_url),
						sort_order: asNum(payload.sort_order, 0),
					});
					break;
				case "testimonials":
					if (!asStr(payload.name).trim() || !asStr(payload.quote).trim()) {
						return Response.json({ error: "Name and quote are required." }, { status: 400 });
					}
					await saveTestimonial(env.DB, {
						id: typeof payload.id === "number" ? payload.id : undefined,
						page_scope: asStr(payload.page_scope, "pricing"),
						name: asStr(payload.name),
						headline: asStr(payload.headline, "Wonderful Support!"),
						quote: asStr(payload.quote),
						avatar_url: asStr(payload.avatar_url, "images/testi_01.png"),
						sort_order: asNum(payload.sort_order, 0),
					});
					break;
			}
			const sync = await finalizeAdminWrite(request, env);
			return Response.json({ ok: true, ...sync });
		}
	}

	return Response.json({ error: "Not Found" }, { status: 404 });
}

function normalizeGoogleFormUrl(parsed: URL): string | null {
	if (parsed.protocol !== "https:") return null;
	if (parsed.hostname === "docs.google.com" && parsed.pathname.startsWith("/forms/")) {
		parsed.searchParams.set("embedded", "true");
		return parsed.toString();
	}
	return null;
}

async function resolveGoogleFormEmbed(rawUrl: string): Promise<string | null> {
	let current: URL;
	try {
		current = new URL(rawUrl);
	} catch {
		return null;
	}
	const direct = normalizeGoogleFormUrl(current);
	if (direct) return direct;
	if (current.protocol !== "https:" || current.hostname !== "forms.gle") {
		return null;
	}

	for (let hop = 0; hop < 3; hop += 1) {
		const res = await fetch(current.toString(), { method: "HEAD", redirect: "manual" });
		const location = res.headers.get("Location");
		if (!location || res.status < 300 || res.status >= 400) break;
		const next = new URL(location, current);
		const normalized = normalizeGoogleFormUrl(next);
		if (normalized) return normalized;
		if (next.protocol !== "https:" || next.hostname !== "forms.gle") return null;
		current = next;
	}
	return null;
}

export default {
	async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		try {
			if (url.pathname === "/api/resolve-form" && request.method === "GET") {
				const rawUrl = url.searchParams.get("url") ?? "";
				const embedUrl = await resolveGoogleFormEmbed(rawUrl);
				if (!embedUrl) {
					return Response.json({ error: "Invalid Google Form URL" }, { status: 400 });
				}
				return Response.json(
					{ embedUrl },
					{ headers: { "Cache-Control": "public, max-age=3600" } },
				);
			}

			if (url.pathname === "/api/health") {
				await ensureInitialized(env.DB);
				const [probe, d1SyncPending, supabaseHealth] = await Promise.all([
					env.DB.prepare("SELECT COUNT(*) AS settingsCount FROM site_settings").first<{
						settingsCount: number;
					}>(),
					isD1SyncPending(env.DB),
					probeSupabaseHealth(env),
				]);
				const d1Ok = (probe?.settingsCount ?? 0) > 0;
				return Response.json(
					{
						ok: d1Ok || supabaseHealth.ok,
						architecture: "hybrid-edge-cache-supabase-d1",
						settingsCount: probe?.settingsCount ?? supabaseHealth.settingsCount,
						edgeCacheEnabled: getEdgeCache() !== null,
						d1: {
							ok: d1Ok,
							settingsCount: probe?.settingsCount ?? 0,
							syncPending: d1SyncPending,
						},
						supabase: supabaseHealth,
					},
					{ headers: { "Cache-Control": "no-store" } },
				);
			}

			if (url.pathname.startsWith("/api/admin/")) {
				return await handleAdminApi(request, url, env);
			}

			if (url.pathname === "/admin" || url.pathname === "/admin/") {
				await ensureInitialized(env.DB);
				const configured = await isAdminConfigured(env.DB);
				const authenticated = configured ? await isAuthenticated(request, env.DB) : false;
				return htmlResponse(renderAdminPage({ authenticated, configured }));
			}

			const redirectTarget = LEGACY_REDIRECTS[url.pathname];
			if (redirectTarget && (request.method === "GET" || request.method === "HEAD")) {
				const targetUrl = new URL(redirectTarget, url.origin);
				targetUrl.search = url.search;
				return Response.redirect(targetUrl.toString(), 301);
			}

			const pageSlug = PAGE_ROUTES[url.pathname];
			if (pageSlug && (request.method === "GET" || request.method === "HEAD")) {
				const cache = getEdgeCache();
				const cacheKey = buildEdgeCacheKey(url.origin, url.pathname);
				if (cache) {
					const cached = await cache.match(cacheKey);
					if (cached) {
						const hitHeaders = new Headers(cached.headers);
						hitHeaders.set("X-Hybrid-Cache", "HIT");
						return new Response(request.method === "HEAD" ? null : cached.body, {
							status: cached.status,
							headers: hitHeaders,
						});
					}
				}

				const { content, source } = await loadHybridSiteContent(env);
				const html = renderPage(pageSlug, content);
				const headers = new Headers({
					"Content-Type": "text/html; charset=utf-8",
					"Cache-Control": "public, max-age=30, s-maxage=300, stale-while-revalidate=60",
					"X-Hybrid-Cache": cache ? "MISS" : "BYPASS",
					"X-Hybrid-Source": source,
				});

				if (cache) {
					const toCache = new Response(html, { status: 200, headers });
					const putPromise = cache.put(cacheKey, toCache);
					if (ctx) {
						ctx.waitUntil(putPromise);
					} else {
						await putPromise;
					}
				}

				return new Response(request.method === "HEAD" ? null : html, { status: 200, headers });
			}

			const assetResponse = await env.ASSETS.fetch(request);
			if (assetResponse.status !== 404) {
				return assetResponse;
			}

			console.log(
				JSON.stringify({
					message: "route not found",
					method: request.method,
					path: url.pathname,
				}),
			);
			return new Response("Not Found", { status: 404 });
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			console.error(
				JSON.stringify({
					message: "unhandled worker error",
					method: request.method,
					path: url.pathname,
					error: message,
				}),
			);
			if (url.pathname.startsWith("/api/")) {
				return Response.json({ error: "Internal server error" }, { status: 500 });
			}
			return new Response("Internal server error", { status: 500 });
		}
	},
} satisfies ExportedHandler<Env>;
