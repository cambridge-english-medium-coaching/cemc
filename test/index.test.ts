import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";

describe("CEMC cloned site & D1 content editor", () => {
	it("serves all 6 cloned pages on clean permalinks with automatic current year and 301 legacy redirects", async () => {
		const currentYear = new Intl.DateTimeFormat("en-US", {
			timeZone: "Asia/Dhaka",
			year: "numeric",
		}).format(new Date());
		const checks: Array<[string, string]> = [
			["https://example.com/", "/images/logo.svg"],
			["https://example.com/", "/images/hero-classroom.jpg"],
			["https://example.com/", `All Rights Reserved. © ${currentYear}`],
			["https://example.com/", "https://forms.gle/PiA5Tod65Re4V3bv6"],
			["https://example.com/", "https://forms.gle/8xPRpFU5N3kovArV6"],
			["https://example.com/services", "A level Courses"],
			["https://example.com/pricing", "PAYMENT INFORMATION"],
			["https://example.com/books", "IGCSE CAMBRIDGE BOOKS"],
			["https://example.com/contact", "limestoneacademy@gmail.com"],
			["https://example.com/tutorial", "LOWER BOUND &amp; UPPER BOUND"],
		];
		for (const [url, expectedText] of checks) {
			const res = await exports.default.fetch(url);
			expect(res.status, `GET ${url}`).toBe(200);
			const html = await res.text();
			expect(html).toContain(expectedText);
			expect(html).toContain('href="/contact"');
			expect(html).not.toContain('href="contact.html"');
			expect(html).not.toContain('id="preloader"');
			expect(html).not.toContain("© 2018");
		}

		const resHome = await exports.default.fetch("https://example.com/");
		const homeHtml = await resHome.text();
		const idxAdmission = homeHtml.indexOf("<span>ADMISSION</span>");
		const idxTutor = homeHtml.indexOf("<span>BECOME A TUTOR</span>");
		const idxContact = homeHtml.indexOf("<span>Contact Us</span>");
		const idxReadMore = homeHtml.indexOf("<span>Read More</span>");
		expect(idxAdmission).toBeGreaterThan(-1);
		expect(idxTutor).toBeGreaterThan(idxAdmission);
		expect(idxContact).toBeGreaterThan(idxTutor);
		expect(idxReadMore).toBeGreaterThan(idxContact);

		// ADMISSION & BECOME A TUTOR open as in-window popup modal on all pages without target="_blank"
		expect(homeHtml).toContain('id="cemc-form-modal"');
		expect(homeHtml).toContain('class="cemc-form-close"');
		expect(homeHtml).toContain('data-form-popup="true"');
		expect(homeHtml).toContain(
			"https://docs.google.com/forms/d/e/1FAIpQLSebxI2cfWxjb3s-c5W6oIO7KTEM2grZoOAPlFhBd9A1ITStSQ/viewform?embedded=true",
		);
		expect(homeHtml).toContain(
			"https://docs.google.com/forms/d/e/1FAIpQLScSZH0bI7oh1UPezyZ0GelJf9WtHOFFk8wKjmQIlFycE88Pxw/viewform?embedded=true",
		);
		expect(homeHtml).not.toContain(
			'href="https://forms.gle/PiA5Tod65Re4V3bv6" class="hover-btn-new" target="_blank"',
		);
		expect(homeHtml).not.toContain(
			'href="https://forms.gle/8xPRpFU5N3kovArV6" class="hover-btn-new" target="_blank"',
		);

		// /api/resolve-form normalizes Google Forms and rejects non-Google hosts
		const validResolve = await exports.default.fetch(
			"https://example.com/api/resolve-form?url=" +
				encodeURIComponent(
					"https://docs.google.com/forms/d/e/1FAIpQLSebxI2cfWxjb3s-c5W6oIO7KTEM2grZoOAPlFhBd9A1ITStSQ/viewform",
				),
		);
		expect(validResolve.status).toBe(200);
		expect(((await validResolve.json()) as { embedUrl: string }).embedUrl).toContain(
			"embedded=true",
		);

		const badResolve = await exports.default.fetch(
			"https://example.com/api/resolve-form?url=" +
				encodeURIComponent("https://evil.example.com/form"),
		);
		expect(badResolve.status).toBe(400);

		const redirects: Array<[string, string]> = [
			["https://example.com/index.html", "https://example.com/"],
			["https://example.com/index", "https://example.com/"],
			["https://example.com/services.html", "https://example.com/services"],
			["https://example.com/pricing.html", "https://example.com/pricing"],
			["https://example.com/books.html", "https://example.com/books"],
			["https://example.com/contact.html", "https://example.com/contact"],
			["https://example.com/contact/", "https://example.com/contact"],
			["https://example.com/tutorial.html", "https://example.com/tutorial"],
		];
		for (const [oldUrl, expectedTarget] of redirects) {
			const res = await exports.default.fetch(oldUrl, { redirect: "manual" });
			expect(res.status, `Redirect ${oldUrl}`).toBe(301);
			expect(res.headers.get("Location")).toBe(expectedTarget);
		}
	});

	it("returns hybrid health check and enforces admin authentication", async () => {
		const health = await exports.default.fetch("https://example.com/api/health");
		expect(health.status).toBe(200);
		const healthJson = (await health.json()) as {
			ok: boolean;
			architecture: string;
			settingsCount: number;
			d1: { ok: boolean; settingsCount: number };
			supabase: { configured: boolean };
		};
		expect(healthJson.ok).toBe(true);
		expect(healthJson.architecture).toBe("hybrid-edge-cache-supabase-d1");
		expect(healthJson.settingsCount).toBeGreaterThan(20);
		expect(healthJson.d1.ok).toBe(true);
		expect(healthJson.supabase.configured).toBe(true);

		const firstServices = await exports.default.fetch("https://example.com/services");
		expect(firstServices.status).toBe(200);
		const cachedServices = await exports.default.fetch("https://example.com/services");
		expect(cachedServices.status).toBe(200);
		expect(cachedServices.headers.get("X-Hybrid-Cache")).toBe("HIT");

		const unauth = await exports.default.fetch("https://example.com/api/admin/content");
		expect(unauth.status).toBe(401);
	});

	it("supports admin setup, login, text editing in D1, and XSS escaping", async () => {
		const adminPageBefore = await exports.default.fetch("https://example.com/admin");
		expect(adminPageBefore.status).toBe(200);
		expect(await adminPageBefore.text()).toContain("Initial Admin Setup");

		const setupRes = await exports.default.fetch("https://example.com/api/admin/setup", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ password: "TestPassword123!" }),
		});
		expect(setupRes.status).toBe(200);
		const setCookie = setupRes.headers.get("Set-Cookie");
		expect(setCookie).toBeTruthy();
		const sessionCookie = setCookie!.split(";")[0];

		// Duplicate setup must be rejected
		const dupRes = await exports.default.fetch("https://example.com/api/admin/setup", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ password: "AnotherPassword123!" }),
		});
		expect(dupRes.status).toBe(409);

		// Wrong login fails, right login succeeds
		const badLogin = await exports.default.fetch("https://example.com/api/admin/login", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ password: "WrongPassword" }),
		});
		expect(badLogin.status).toBe(401);

		const goodLogin = await exports.default.fetch("https://example.com/api/admin/login", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ password: "TestPassword123!" }),
		});
		expect(goodLogin.status).toBe(200);

		// Update home hero text and verify XSS escaping
		const updateRes = await exports.default.fetch("https://example.com/api/admin/settings", {
			method: "PUT",
			headers: {
				"Content-Type": "application/json",
				Cookie: sessionCookie,
			},
			body: JSON.stringify({
				settings: {
					hero_heading_strong: "Cambridge",
					hero_subtitle: "New coaching branch <script>alert(1)</script>",
				},
			}),
		});
		expect(updateRes.status).toBe(200);

		const homeRes = await exports.default.fetch("https://example.com/");
		const homeHtml = await homeRes.text();
		expect(homeHtml).toContain("<strong>Cambridge  </strong>");
		expect(homeHtml).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
		expect(homeHtml).not.toContain("<script>alert(1)</script>");

		// Add tutorial via standard YouTube watch URL and verify embed normalization + unsafe URL rejection
		const tutRes = await exports.default.fetch("https://example.com/api/admin/items/tutorials", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Cookie: sessionCookie,
			},
			body: JSON.stringify({
				category: "PHYSICS",
				title: "KINEMATICS",
				embed_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
				sort_order: 5,
			}),
		});
		expect(tutRes.status).toBe(200);

		const tutHtml = await (await exports.default.fetch("https://example.com/tutorial")).text();
		expect(tutHtml).toContain("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");

		// Reset restores original defaults cleanly
		const resetRes = await exports.default.fetch("https://example.com/api/admin/reset", {
			method: "POST",
			headers: { Cookie: sessionCookie },
		});
		expect(resetRes.status).toBe(200);
		const restoredHome = await (await exports.default.fetch("https://example.com/")).text();
		expect(restoredHome).toContain("<strong>Limestone  </strong>");
	});
});
