import {
	DEFAULT_BOOKS,
	DEFAULT_CONTACT_ITEMS,
	DEFAULT_NAV_LINKS,
	DEFAULT_PRICING_PLANS,
	DEFAULT_SERVICES,
	DEFAULT_SETTINGS,
	DEFAULT_TESTIMONIALS,
	DEFAULT_TUTORIALS,
	SCHEMA_STATEMENTS,
} from "./seed.ts";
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

export function sanitizeUrl(raw: string, fallback = "#"): string {
	const value = raw.trim();
	if (!value) return fallback;
	if (value === "#" || value.startsWith("#")) return value;
	if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value;
	if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return value;
	return fallback;
}

function buildSeedStatements(db: D1Database): D1PreparedStatement[] {
	const stmts: D1PreparedStatement[] = [];
	for (const [key, value, label, category, sortOrder] of DEFAULT_SETTINGS) {
		stmts.push(
			db
				.prepare(
					"INSERT OR IGNORE INTO site_settings (key, value, label, category, sort_order) VALUES (?, ?, ?, ?, ?)",
				)
				.bind(key, value, label, category, sortOrder),
		);
	}
	for (const [id, label, href, matchPage, sortOrder, isActive] of DEFAULT_NAV_LINKS) {
		stmts.push(
			db
				.prepare(
					"INSERT INTO nav_links (id, label, href, match_page, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
				)
				.bind(id, label, href, matchPage, sortOrder, isActive),
		);
	}
	for (const row of DEFAULT_SERVICES) {
		stmts.push(
			db
				.prepare(
					"INSERT INTO services (id, title, image_url, line1, line2, rating, meta_schedule, meta_duration, meta_fee, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
				)
				.bind(...row),
		);
	}
	for (const row of DEFAULT_PRICING_PLANS) {
		stmts.push(
			db
				.prepare(
					"INSERT INTO pricing_plans (id, title, price, period, target_group, subjects_note, color_theme, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
				)
				.bind(...row),
		);
	}
	for (const row of DEFAULT_BOOKS) {
		stmts.push(
			db
				.prepare(
					"INSERT INTO books (id, category, title, subtitle, cover_url, download_url, cta_text, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
				)
				.bind(...row),
		);
	}
	for (const row of DEFAULT_CONTACT_ITEMS) {
		stmts.push(
			db
				.prepare(
					"INSERT INTO contact_items (id, heading, detail, link_href, sort_order) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
				)
				.bind(...row),
		);
	}
	for (const row of DEFAULT_TUTORIALS) {
		stmts.push(
			db
				.prepare(
					"INSERT INTO tutorials (id, category, title, embed_url, sort_order) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
				)
				.bind(...row),
		);
	}
	for (const row of DEFAULT_TESTIMONIALS) {
		stmts.push(
			db
				.prepare(
					"INSERT INTO testimonials (id, page_scope, name, headline, quote, avatar_url, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
				)
				.bind(...row),
		);
	}
	return stmts;
}

const HYBRID_SYNC_PENDING_KEY = "hybrid_sync_pending";

export async function isD1SyncPending(db: D1Database): Promise<boolean> {
	try {
		const row = await db
			.prepare("SELECT value FROM admin_config WHERE key = ?")
			.bind(HYBRID_SYNC_PENDING_KEY)
			.first<{ value: string }>();
		return row?.value === "1";
	} catch (error) {
		const msg = error instanceof Error ? error.message : String(error);
		if (msg.toLowerCase().includes("no such table")) {
			await ensureInitialized(db);
			return false;
		}
		throw error;
	}
}

export async function setD1SyncPending(db: D1Database, pending: boolean): Promise<void> {
	await db
		.prepare(
			"INSERT INTO admin_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
		)
		.bind(HYBRID_SYNC_PENDING_KEY, pending ? "1" : "0")
		.run();
}

/** Idempotently create missing tables and populate baseline LimestoneBD data. */
export async function ensureInitialized(db: D1Database): Promise<void> {
	await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
	const existing = await db
		.prepare("SELECT COUNT(*) AS cnt FROM site_settings")
		.first<{ cnt: number }>();
	if (!existing || existing.cnt === 0) {
		await db.batch(buildSeedStatements(db));
	}
}

async function runContentQueryBatch(db: D1Database): Promise<SiteContent> {
	const [
		settingsRes,
		navRes,
		servicesRes,
		pricingRes,
		booksRes,
		contactRes,
		tutorialsRes,
		testimonialsRes,
	] = await db.batch([
		db.prepare(
			"SELECT key, value, label, category, sort_order, updated_at FROM site_settings ORDER BY sort_order ASC, key ASC",
		),
		db.prepare(
			"SELECT id, label, href, match_page, sort_order, is_active FROM nav_links ORDER BY sort_order ASC, id ASC",
		),
		db.prepare(
			"SELECT id, title, image_url, line1, line2, rating, meta_schedule, meta_duration, meta_fee, sort_order FROM services ORDER BY sort_order ASC, id ASC",
		),
		db.prepare(
			"SELECT id, title, price, period, target_group, subjects_note, color_theme, sort_order FROM pricing_plans ORDER BY sort_order ASC, id ASC",
		),
		db.prepare(
			"SELECT id, category, title, subtitle, cover_url, download_url, cta_text, sort_order FROM books ORDER BY sort_order ASC, id ASC",
		),
		db.prepare(
			"SELECT id, heading, detail, link_href, sort_order FROM contact_items ORDER BY sort_order ASC, id ASC",
		),
		db.prepare(
			"SELECT id, category, title, embed_url, sort_order FROM tutorials ORDER BY sort_order ASC, id ASC",
		),
		db.prepare(
			"SELECT id, page_scope, name, headline, quote, avatar_url, sort_order FROM testimonials ORDER BY sort_order ASC, id ASC",
		),
	]);

	const settingRows = (settingsRes.results ?? []) as SiteSettingRow[];
	const settings: Record<string, string> = {};
	for (const row of settingRows) {
		settings[row.key] = row.value;
	}

	return {
		settings,
		settingRows,
		navLinks: (navRes.results ?? []) as NavLinkItem[],
		services: (servicesRes.results ?? []) as ServiceItem[],
		pricingPlans: (pricingRes.results ?? []) as PricingPlanItem[],
		books: (booksRes.results ?? []) as BookItem[],
		contactItems: (contactRes.results ?? []) as ContactItem[],
		tutorials: (tutorialsRes.results ?? []) as TutorialItem[],
		testimonials: (testimonialsRes.results ?? []) as TestimonialItem[],
	};
}

export async function loadSiteContent(db: D1Database): Promise<SiteContent> {
	try {
		const content = await runContentQueryBatch(db);
		if (content.settingRows.length === 0) {
			await ensureInitialized(db);
			return await runContentQueryBatch(db);
		}
		return content;
	} catch (error) {
		const msg = error instanceof Error ? error.message : String(error);
		if (msg.toLowerCase().includes("no such table")) {
			await ensureInitialized(db);
			return await runContentQueryBatch(db);
		}
		throw error;
	}
}

export async function updateSettingsBatch(
	db: D1Database,
	updates: Record<string, string>,
): Promise<number> {
	const entries = Object.entries(updates).filter(([key]) => key.length > 0 && key.length <= 120);
	if (entries.length === 0) return 0;
	const stmts = entries.map(([key, value]) =>
		db
			.prepare("UPDATE site_settings SET value = ?, updated_at = datetime('now') WHERE key = ?")
			.bind(String(value).slice(0, 10_000), key),
	);
	await db.batch(stmts);
	return entries.length;
}

export async function resetAllContentToDefaults(db: D1Database): Promise<void> {
	await db.batch([
		db.prepare("DELETE FROM site_settings"),
		db.prepare("DELETE FROM nav_links"),
		db.prepare("DELETE FROM services"),
		db.prepare("DELETE FROM pricing_plans"),
		db.prepare("DELETE FROM books"),
		db.prepare("DELETE FROM contact_items"),
		db.prepare("DELETE FROM tutorials"),
		db.prepare("DELETE FROM testimonials"),
		...buildSeedStatements(db),
	]);
}

export async function saveNavLink(
	db: D1Database,
	item: Partial<NavLinkItem> & { label: string; href: string },
): Promise<void> {
	const label = item.label.trim().slice(0, 120);
	const href = sanitizeUrl(item.href, "#").slice(0, 500);
	const matchPage = (item.match_page ?? "").trim().slice(0, 50);
	const sortOrder = Number.isFinite(item.sort_order) ? Number(item.sort_order) : 0;
	const isActive = item.is_active === 0 ? 0 : 1;

	if (item.id && item.id > 0) {
		await db
			.prepare(
				"UPDATE nav_links SET label = ?, href = ?, match_page = ?, sort_order = ?, is_active = ? WHERE id = ?",
			)
			.bind(label, href, matchPage, sortOrder, isActive, item.id)
			.run();
	} else {
		await db
			.prepare(
				"INSERT INTO nav_links (label, href, match_page, sort_order, is_active) VALUES (?, ?, ?, ?, ?)",
			)
			.bind(label, href, matchPage, sortOrder, isActive)
			.run();
	}
}

export async function saveService(
	db: D1Database,
	item: Partial<ServiceItem> & { title: string },
): Promise<void> {
	const title = item.title.trim().slice(0, 200);
	const imageUrl = sanitizeUrl(item.image_url ?? "images/blog_1.jpg", "images/blog_1.jpg").slice(
		0,
		500,
	);
	const line1 = (item.line1 ?? "").trim().slice(0, 500);
	const line2 = (item.line2 ?? "").trim().slice(0, 500);
	const rating = (item.rating ?? "4.5").trim().slice(0, 20);
	const metaSchedule = (item.meta_schedule ?? "").trim().slice(0, 200);
	const metaDuration = (item.meta_duration ?? "").trim().slice(0, 200);
	const metaFee = (item.meta_fee ?? "").trim().slice(0, 200);
	const sortOrder = Number.isFinite(item.sort_order) ? Number(item.sort_order) : 0;

	if (item.id && item.id > 0) {
		await db
			.prepare(
				"UPDATE services SET title = ?, image_url = ?, line1 = ?, line2 = ?, rating = ?, meta_schedule = ?, meta_duration = ?, meta_fee = ?, sort_order = ? WHERE id = ?",
			)
			.bind(
				title,
				imageUrl,
				line1,
				line2,
				rating,
				metaSchedule,
				metaDuration,
				metaFee,
				sortOrder,
				item.id,
			)
			.run();
	} else {
		await db
			.prepare(
				"INSERT INTO services (title, image_url, line1, line2, rating, meta_schedule, meta_duration, meta_fee, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
			)
			.bind(title, imageUrl, line1, line2, rating, metaSchedule, metaDuration, metaFee, sortOrder)
			.run();
	}
}

export async function savePricingPlan(
	db: D1Database,
	item: Partial<PricingPlanItem> & { title: string; price: string },
): Promise<void> {
	const title = item.title.trim().slice(0, 120);
	const price = item.price.trim().slice(0, 120);
	const period = (item.period ?? "").trim().slice(0, 200);
	const targetGroup = (item.target_group ?? "").trim().slice(0, 200);
	const subjectsNote = (item.subjects_note ?? "").trim().slice(0, 300);
	const allowedThemes = new Set(["", "pink", "orange"]);
	const rawTheme = (item.color_theme ?? "").trim();
	const colorTheme = allowedThemes.has(rawTheme) ? rawTheme : "";
	const sortOrder = Number.isFinite(item.sort_order) ? Number(item.sort_order) : 0;

	if (item.id && item.id > 0) {
		await db
			.prepare(
				"UPDATE pricing_plans SET title = ?, price = ?, period = ?, target_group = ?, subjects_note = ?, color_theme = ?, sort_order = ? WHERE id = ?",
			)
			.bind(title, price, period, targetGroup, subjectsNote, colorTheme, sortOrder, item.id)
			.run();
	} else {
		await db
			.prepare(
				"INSERT INTO pricing_plans (title, price, period, target_group, subjects_note, color_theme, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
			)
			.bind(title, price, period, targetGroup, subjectsNote, colorTheme, sortOrder)
			.run();
	}
}

export async function saveBook(
	db: D1Database,
	item: Partial<BookItem> & { title: string },
): Promise<void> {
	const allowedCats = new Set(["igcse", "alevel", "edexcel"]);
	const rawCat = (item.category ?? "igcse").trim().toLowerCase();
	const category = allowedCats.has(rawCat) ? rawCat : "igcse";
	const title = item.title.trim().slice(0, 200);
	const subtitle = (item.subtitle ?? "").trim().slice(0, 200);
	const coverUrl = sanitizeUrl(item.cover_url ?? "images/logo.png", "images/logo.png").slice(
		0,
		500,
	);
	const downloadUrl = sanitizeUrl(item.download_url ?? "#", "#").slice(0, 1000);
	const ctaText = (item.cta_text ?? "click to download").trim().slice(0, 100);
	const sortOrder = Number.isFinite(item.sort_order) ? Number(item.sort_order) : 0;

	if (item.id && item.id > 0) {
		await db
			.prepare(
				"UPDATE books SET category = ?, title = ?, subtitle = ?, cover_url = ?, download_url = ?, cta_text = ?, sort_order = ? WHERE id = ?",
			)
			.bind(category, title, subtitle, coverUrl, downloadUrl, ctaText, sortOrder, item.id)
			.run();
	} else {
		await db
			.prepare(
				"INSERT INTO books (category, title, subtitle, cover_url, download_url, cta_text, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
			)
			.bind(category, title, subtitle, coverUrl, downloadUrl, ctaText, sortOrder)
			.run();
	}
}

export async function saveContactItem(
	db: D1Database,
	item: Partial<ContactItem> & { heading: string; detail: string },
): Promise<void> {
	const heading = item.heading.trim().slice(0, 200);
	const detail = item.detail.trim().slice(0, 1000);
	const linkHref = item.link_href?.trim() ? sanitizeUrl(item.link_href, "").slice(0, 500) : "";
	const sortOrder = Number.isFinite(item.sort_order) ? Number(item.sort_order) : 0;

	if (item.id && item.id > 0) {
		await db
			.prepare(
				"UPDATE contact_items SET heading = ?, detail = ?, link_href = ?, sort_order = ? WHERE id = ?",
			)
			.bind(heading, detail, linkHref, sortOrder, item.id)
			.run();
	} else {
		await db
			.prepare(
				"INSERT INTO contact_items (heading, detail, link_href, sort_order) VALUES (?, ?, ?, ?)",
			)
			.bind(heading, detail, linkHref, sortOrder)
			.run();
	}
}

export async function saveTutorial(
	db: D1Database,
	item: Partial<TutorialItem> & { title: string; embed_url: string },
): Promise<void> {
	const category = (item.category ?? "MATHS").trim().slice(0, 120);
	const title = item.title.trim().slice(0, 300);
	const embedUrl = sanitizeUrl(normalizeYoutubeEmbed(item.embed_url), "").slice(0, 500);
	const sortOrder = Number.isFinite(item.sort_order) ? Number(item.sort_order) : 0;

	if (item.id && item.id > 0) {
		await db
			.prepare(
				"UPDATE tutorials SET category = ?, title = ?, embed_url = ?, sort_order = ? WHERE id = ?",
			)
			.bind(category, title, embedUrl, sortOrder, item.id)
			.run();
	} else {
		await db
			.prepare("INSERT INTO tutorials (category, title, embed_url, sort_order) VALUES (?, ?, ?, ?)")
			.bind(category, title, embedUrl, sortOrder)
			.run();
	}
}

/** Convert standard YouTube watch/share links into privacy-enhanced embed URLs automatically. */
export function normalizeYoutubeEmbed(raw: string): string {
	const trimmed = raw.trim();
	if (!trimmed) return "";
	try {
		const url = new URL(trimmed);
		if (url.hostname === "youtu.be") {
			const id = url.pathname.replace(/^\//, "").split("/")[0];
			if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
		}
		if (url.hostname.includes("youtube.com") || url.hostname.includes("youtube-nocookie.com")) {
			const v = url.searchParams.get("v");
			if (v) return `https://www.youtube-nocookie.com/embed/${v}`;
			if (url.pathname.startsWith("/embed/")) {
				return `https://www.youtube-nocookie.com${url.pathname}`;
			}
		}
	} catch {
		// Fall through if not a full URL
	}
	return trimmed;
}

export async function saveTestimonial(
	db: D1Database,
	item: Partial<TestimonialItem> & { name: string; quote: string },
): Promise<void> {
	const allowedScopes = new Set(["pricing", "books"]);
	const rawScope = (item.page_scope ?? "pricing").trim().toLowerCase();
	const pageScope = allowedScopes.has(rawScope) ? rawScope : "pricing";
	const name = item.name.trim().slice(0, 150);
	const headline = (item.headline ?? "Wonderful Support!").trim().slice(0, 200);
	const quote = item.quote.trim().slice(0, 2000);
	const avatarUrl = sanitizeUrl(
		item.avatar_url ?? "images/testi_01.png",
		"images/testi_01.png",
	).slice(0, 500);
	const sortOrder = Number.isFinite(item.sort_order) ? Number(item.sort_order) : 0;

	if (item.id && item.id > 0) {
		await db
			.prepare(
				"UPDATE testimonials SET page_scope = ?, name = ?, headline = ?, quote = ?, avatar_url = ?, sort_order = ? WHERE id = ?",
			)
			.bind(pageScope, name, headline, quote, avatarUrl, sortOrder, item.id)
			.run();
	} else {
		await db
			.prepare(
				"INSERT INTO testimonials (page_scope, name, headline, quote, avatar_url, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
			)
			.bind(pageScope, name, headline, quote, avatarUrl, sortOrder)
			.run();
	}
}

const DELETABLE_TABLES = {
	nav_links: "DELETE FROM nav_links WHERE id = ?",
	services: "DELETE FROM services WHERE id = ?",
	pricing_plans: "DELETE FROM pricing_plans WHERE id = ?",
	books: "DELETE FROM books WHERE id = ?",
	contact_items: "DELETE FROM contact_items WHERE id = ?",
	tutorials: "DELETE FROM tutorials WHERE id = ?",
	testimonials: "DELETE FROM testimonials WHERE id = ?",
} as const;

export type DeletableTable = keyof typeof DELETABLE_TABLES;

export async function deleteRowById(
	db: D1Database,
	table: DeletableTable,
	id: number,
): Promise<void> {
	const sql = DELETABLE_TABLES[table];
	await db.prepare(sql).bind(id).run();
}
