export interface SiteSettingRow {
	key: string;
	value: string;
	label: string;
	category: string;
	sort_order: number;
	updated_at: string;
}

export interface NavLinkItem {
	id: number;
	label: string;
	href: string;
	match_page: string;
	sort_order: number;
	is_active: number;
}

export interface ServiceItem {
	id: number;
	title: string;
	image_url: string;
	line1: string;
	line2: string;
	rating: string;
	meta_schedule: string;
	meta_duration: string;
	meta_fee: string;
	sort_order: number;
}

export interface PricingPlanItem {
	id: number;
	title: string;
	price: string;
	period: string;
	target_group: string;
	subjects_note: string;
	color_theme: string;
	sort_order: number;
}

export interface BookItem {
	id: number;
	category: string;
	title: string;
	subtitle: string;
	cover_url: string;
	download_url: string;
	cta_text: string;
	sort_order: number;
}

export interface ContactItem {
	id: number;
	heading: string;
	detail: string;
	link_href: string;
	sort_order: number;
}

export interface TutorialItem {
	id: number;
	category: string;
	title: string;
	embed_url: string;
	sort_order: number;
}

export interface TestimonialItem {
	id: number;
	page_scope: string;
	name: string;
	headline: string;
	quote: string;
	avatar_url: string;
	sort_order: number;
}

export type HybridDataSource = "supabase" | "d1-authoritative" | "d1-fallback";

export interface HybridStatus {
	supabaseReadConfigured: boolean;
	supabaseWriteConfigured: boolean;
	d1SyncPending: boolean;
	edgeCacheEnabled: boolean;
}

export interface SiteContent {
	settings: Record<string, string>;
	settingRows: SiteSettingRow[];
	navLinks: NavLinkItem[];
	services: ServiceItem[];
	pricingPlans: PricingPlanItem[];
	books: BookItem[];
	contactItems: ContactItem[];
	tutorials: TutorialItem[];
	testimonials: TestimonialItem[];
	hybrid?: HybridStatus;
}
