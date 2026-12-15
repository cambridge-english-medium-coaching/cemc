import type {
	BookItem,
	ContactItem,
	NavLinkItem,
	PricingPlanItem,
	ServiceItem,
	SiteContent,
	SiteSettingRow,
	TestimonialItem,
	TutorialItem,
} from "./types.ts";

export interface SupabaseRuntimeEnv {
	SUPABASE_URL?: string;
	SUPABASE_PUBLISHABLE_KEY?: string;
	SUPABASE_SECRET_KEY?: string;
}

const READ_TIMEOUT_MS = 2500;
const WRITE_TIMEOUT_MS = 6000;

function normalizeBaseUrl(raw?: string): string {
	return (raw ?? "").trim().replace(/\/+$/, "");
}

function buildSupabaseHeaders(apiKey: string, extra?: Record<string, string>): HeadersInit {
	const headers: Record<string, string> = {
		apikey: apiKey,
		Accept: "application/json",
		...extra,
	};
	// Legacy JWT keys require Authorization Bearer; modern sb_* opaque keys must use apikey only.
	if (apiKey.startsWith("eyJ")) {
		headers.Authorization = `Bearer ${apiKey}`;
	}
	return headers;
}

export function isSupabaseReadConfigured(env: SupabaseRuntimeEnv): boolean {
	return (
		normalizeBaseUrl(env.SUPABASE_URL).startsWith("https://") &&
		(env.SUPABASE_PUBLISHABLE_KEY ?? "").trim().length > 10
	);
}

export function isSupabaseWriteConfigured(env: SupabaseRuntimeEnv): boolean {
	return (
		normalizeBaseUrl(env.SUPABASE_URL).startsWith("https://") &&
		(env.SUPABASE_SECRET_KEY ?? "").trim().length > 10
	);
}

async function fetchTable<T>(
	baseUrl: string,
	apiKey: string,
	pathAndQuery: string,
): Promise<T[] | null> {
	const res = await fetch(`${baseUrl}/rest/v1/${pathAndQuery}`, {
		method: "GET",
		headers: buildSupabaseHeaders(apiKey),
		signal: AbortSignal.timeout(READ_TIMEOUT_MS),
	});
	if (!res.ok) return null;
	const data = await res.json();
	return Array.isArray(data) ? (data as T[]) : null;
}

function toNum(val: unknown, fallback = 0): number {
	const n = typeof val === "number" ? val : Number(val);
	return Number.isFinite(n) ? n : fallback;
}

/**
 * Load all public site content from Supabase Postgres via Data API.
 * Returns null if Supabase is unconfigured, empty, or unreachable so the Worker fails over to D1.
 */
export async function loadSiteContentFromSupabase(
	env: SupabaseRuntimeEnv,
): Promise<SiteContent | null> {
	if (!isSupabaseReadConfigured(env)) return null;
	const baseUrl = normalizeBaseUrl(env.SUPABASE_URL);
	const apiKey = (env.SUPABASE_PUBLISHABLE_KEY ?? "").trim();

	try {
		const [
			settingRowsRaw,
			navLinksRaw,
			servicesRaw,
			pricingRaw,
			booksRaw,
			contactRaw,
			tutorialsRaw,
			testimonialsRaw,
		] = await Promise.all([
			fetchTable<SiteSettingRow>(
				baseUrl,
				apiKey,
				"site_settings?select=key,value,label,category,sort_order,updated_at&order=sort_order.asc,key.asc",
			),
			fetchTable<NavLinkItem>(
				baseUrl,
				apiKey,
				"nav_links?select=id,label,href,match_page,sort_order,is_active&order=sort_order.asc,id.asc",
			),
			fetchTable<ServiceItem>(
				baseUrl,
				apiKey,
				"services?select=id,title,image_url,line1,line2,rating,meta_schedule,meta_duration,meta_fee,sort_order&order=sort_order.asc,id.asc",
			),
			fetchTable<PricingPlanItem>(
				baseUrl,
				apiKey,
				"pricing_plans?select=id,title,price,period,target_group,subjects_note,color_theme,sort_order&order=sort_order.asc,id.asc",
			),
			fetchTable<BookItem>(
				baseUrl,
				apiKey,
				"books?select=id,category,title,subtitle,cover_url,download_url,cta_text,sort_order&order=sort_order.asc,id.asc",
			),
			fetchTable<ContactItem>(
				baseUrl,
				apiKey,
				"contact_items?select=id,heading,detail,link_href,sort_order&order=sort_order.asc,id.asc",
			),
			fetchTable<TutorialItem>(
				baseUrl,
				apiKey,
				"tutorials?select=id,category,title,embed_url,sort_order&order=sort_order.asc,id.asc",
			),
			fetchTable<TestimonialItem>(
				baseUrl,
				apiKey,
				"testimonials?select=id,page_scope,name,headline,quote,avatar_url,sort_order&order=sort_order.asc,id.asc",
			),
		]);

		if (
			!settingRowsRaw ||
			settingRowsRaw.length === 0 ||
			!navLinksRaw ||
			!servicesRaw ||
			!pricingRaw ||
			!booksRaw ||
			!contactRaw ||
			!tutorialsRaw ||
			!testimonialsRaw
		) {
			return null;
		}

		const settings: Record<string, string> = {};
		const settingRows: SiteSettingRow[] = settingRowsRaw.map((r) => {
			settings[r.key] = r.value ?? "";
			return { ...r, sort_order: toNum(r.sort_order) };
		});

		return {
			settings,
			settingRows,
			navLinks: navLinksRaw.map((r) => ({
				...r,
				id: toNum(r.id),
				sort_order: toNum(r.sort_order),
				is_active: toNum(r.is_active, 1),
			})),
			services: servicesRaw.map((r) => ({
				...r,
				id: toNum(r.id),
				sort_order: toNum(r.sort_order),
			})),
			pricingPlans: pricingRaw.map((r) => ({
				...r,
				id: toNum(r.id),
				sort_order: toNum(r.sort_order),
			})),
			books: booksRaw.map((r) => ({ ...r, id: toNum(r.id), sort_order: toNum(r.sort_order) })),
			contactItems: contactRaw.map((r) => ({
				...r,
				id: toNum(r.id),
				sort_order: toNum(r.sort_order),
			})),
			tutorials: tutorialsRaw.map((r) => ({
				...r,
				id: toNum(r.id),
				sort_order: toNum(r.sort_order),
			})),
			testimonials: testimonialsRaw.map((r) => ({
				...r,
				id: toNum(r.id),
				sort_order: toNum(r.sort_order),
			})),
		};
	} catch {
		return null;
	}
}

export async function probeSupabaseHealth(env: SupabaseRuntimeEnv): Promise<{
	configured: boolean;
	writeConfigured: boolean;
	ok: boolean;
	settingsCount: number;
	latencyMs: number;
}> {
	const configured = isSupabaseReadConfigured(env);
	const writeConfigured = isSupabaseWriteConfigured(env);
	if (!configured) {
		return { configured: false, writeConfigured, ok: false, settingsCount: 0, latencyMs: 0 };
	}

	const start = Date.now();
	try {
		const baseUrl = normalizeBaseUrl(env.SUPABASE_URL);
		const apiKey = (env.SUPABASE_PUBLISHABLE_KEY ?? "").trim();
		const rows = await fetchTable<{ key: string }>(baseUrl, apiKey, "site_settings?select=key");
		const latencyMs = Date.now() - start;
		if (!rows) {
			return { configured: true, writeConfigured, ok: false, settingsCount: 0, latencyMs };
		}
		return {
			configured: true,
			writeConfigured,
			ok: rows.length > 0,
			settingsCount: rows.length,
			latencyMs,
		};
	} catch {
		return {
			configured: true,
			writeConfigured,
			ok: false,
			settingsCount: 0,
			latencyMs: Date.now() - start,
		};
	}
}

async function replaceSupabaseTableRows(
	baseUrl: string,
	secretKey: string,
	table: string,
	pkColumn: string,
	rows: ReadonlyArray<Record<string, unknown>>,
): Promise<void> {
	const deleteFilter = pkColumn === "key" ? `${pkColumn}=neq.__none__` : `${pkColumn}=gt.-1`;
	const delRes = await fetch(`${baseUrl}/rest/v1/${table}?${deleteFilter}`, {
		method: "DELETE",
		headers: buildSupabaseHeaders(secretKey),
		signal: AbortSignal.timeout(WRITE_TIMEOUT_MS),
	});
	if (!delRes.ok) {
		throw new Error(`Supabase delete ${table} failed (${delRes.status})`);
	}

	if (rows.length === 0) return;

	const insRes = await fetch(`${baseUrl}/rest/v1/${table}`, {
		method: "POST",
		headers: buildSupabaseHeaders(secretKey, {
			"Content-Type": "application/json",
			Prefer: "resolution=merge-duplicates",
		}),
		body: JSON.stringify(rows),
		signal: AbortSignal.timeout(WRITE_TIMEOUT_MS),
	});
	if (!insRes.ok) {
		throw new Error(`Supabase insert ${table} failed (${insRes.status})`);
	}
}

/**
 * Push the authoritative D1 snapshot cleanly into Supabase Postgres.
 * Requires SUPABASE_SECRET_KEY (server secret); returns false cleanly if unconfigured or unreachable.
 */
export async function syncAllContentToSupabase(
	env: SupabaseRuntimeEnv,
	content: SiteContent,
): Promise<{ ok: boolean; reason?: string }> {
	if (!isSupabaseWriteConfigured(env)) {
		return { ok: false, reason: "SUPABASE_SECRET_KEY is not configured on this Worker." };
	}

	const baseUrl = normalizeBaseUrl(env.SUPABASE_URL);
	const secretKey = (env.SUPABASE_SECRET_KEY ?? "").trim();

	try {
		await Promise.all([
			replaceSupabaseTableRows(
				baseUrl,
				secretKey,
				"site_settings",
				"key",
				content.settingRows.map((r) => ({
					key: r.key,
					value: r.value,
					label: r.label,
					category: r.category,
					sort_order: r.sort_order,
					updated_at: new Date().toISOString(),
				})),
			),
			replaceSupabaseTableRows(
				baseUrl,
				secretKey,
				"nav_links",
				"id",
				content.navLinks.map((r) => ({ ...r })),
			),
			replaceSupabaseTableRows(
				baseUrl,
				secretKey,
				"services",
				"id",
				content.services.map((r) => ({ ...r })),
			),
			replaceSupabaseTableRows(
				baseUrl,
				secretKey,
				"pricing_plans",
				"id",
				content.pricingPlans.map((r) => ({ ...r })),
			),
			replaceSupabaseTableRows(
				baseUrl,
				secretKey,
				"books",
				"id",
				content.books.map((r) => ({ ...r })),
			),
			replaceSupabaseTableRows(
				baseUrl,
				secretKey,
				"contact_items",
				"id",
				content.contactItems.map((r) => ({ ...r })),
			),
			replaceSupabaseTableRows(
				baseUrl,
				secretKey,
				"tutorials",
				"id",
				content.tutorials.map((r) => ({ ...r })),
			),
			replaceSupabaseTableRows(
				baseUrl,
				secretKey,
				"testimonials",
				"id",
				content.testimonials.map((r) => ({ ...r })),
			),
		]);
		return { ok: true };
	} catch (error) {
		return { ok: false, reason: error instanceof Error ? error.message : String(error) };
	}
}
