import { sanitizeUrl } from "./db.ts";
import type { SiteContent, TestimonialItem } from "./types.ts";

export type PageSlug = "index" | "services" | "pricing" | "books" | "contact" | "tutorial";

export function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

const CLEAN_INTERNAL_LINKS: Record<string, string> = {
	"index.html": "/",
	"/index.html": "/",
	"/index": "/",
	index: "/",
	"services.html": "/services",
	"/services.html": "/services",
	services: "/services",
	"pricing.html": "/pricing",
	"/pricing.html": "/pricing",
	pricing: "/pricing",
	"books.html": "/books",
	"/books.html": "/books",
	books: "/books",
	"contact.html": "/contact",
	"/contact.html": "/contact",
	contact: "/contact",
	"tutorial.html": "/tutorial",
	"/tutorial.html": "/tutorial",
	tutorial: "/tutorial",
};

const LEGACY_ASSET_ALIASES: Record<string, string> = {
	"/images/logo.png": "/images/logo.svg",
	"/images/favicon.ico": "/images/favicon.svg",
	"/images/slider-11.jpg": "/images/hero-classroom.jpg",
};

function resolveAssetUrl(raw: string, fallback: string): string {
	const clean = sanitizeUrl(raw, fallback);
	if (clean === "#" || /^(https?:\/\/|mailto:|tel:|data:)/i.test(clean)) {
		return clean;
	}
	const rooted = clean.startsWith("/") ? clean : `/${clean}`;
	return LEGACY_ASSET_ALIASES[rooted] ?? rooted;
}

function resolveNavHref(raw: string, fallback = "#"): string {
	const clean = sanitizeUrl(raw, fallback);
	const mapped = CLEAN_INTERNAL_LINKS[clean];
	if (mapped) return mapped;
	return resolveAssetUrl(clean, fallback);
}

const KNOWN_GOOGLE_FORM_EMBEDS: Record<string, string> = {
	"https://forms.gle/PiA5Tod65Re4V3bv6":
		"https://docs.google.com/forms/d/e/1FAIpQLSebxI2cfWxjb3s-c5W6oIO7KTEM2grZoOAPlFhBd9A1ITStSQ/viewform?embedded=true",
	"https://forms.gle/8xPRpFU5N3kovArV6":
		"https://docs.google.com/forms/d/e/1FAIpQLScSZH0bI7oh1UPezyZ0GelJf9WtHOFFk8wKjmQIlFycE88Pxw/viewform?embedded=true",
};

function resolveGoogleFormEmbedUrl(href: string): string | null {
	try {
		const parsed = new URL(href);
		if (parsed.protocol !== "https:") return null;
		if (parsed.hostname === "forms.gle") {
			const canonical = `https://forms.gle${parsed.pathname.replace(/\/+$/, "")}`;
			return KNOWN_GOOGLE_FORM_EMBEDS[canonical] ?? href;
		}
		if (parsed.hostname === "docs.google.com" && parsed.pathname.startsWith("/forms/")) {
			parsed.searchParams.set("embedded", "true");
			return parsed.toString();
		}
		return null;
	} catch {
		return null;
	}
}

function buildActionLinkAttrs(href: string, label: string, openExternalFallback = false): string {
	const embedUrl = resolveGoogleFormEmbedUrl(href);
	if (embedUrl) {
		const cleanTitle = label.trim() || "Form";
		return ` data-form-popup="true" data-form-title="${escapeHtml(cleanTitle)}" data-form-embed="${escapeHtml(embedUrl)}"`;
	}
	if (openExternalFallback && /^https?:\/\//i.test(href)) {
		return ' target="_blank" rel="noopener noreferrer"';
	}
	return "";
}

function renderFormPopupModal(): string {
	return `<div id="cemc-form-modal" class="cemc-form-modal" role="dialog" aria-modal="true" aria-labelledby="cemc-form-modal-title" aria-hidden="true">
        <div class="cemc-form-dialog">
            <div class="cemc-form-header">
                <h4 id="cemc-form-modal-title" class="cemc-form-title">Form</h4>
                <button type="button" class="cemc-form-close" aria-label="Close form" title="Close">&times;</button>
            </div>
            <div class="cemc-form-body">
                <div class="cemc-form-loading">Loading form...</div>
                <iframe id="cemc-form-iframe" class="cemc-form-iframe" src="about:blank" title="CEMC Form" loading="eager"></iframe>
            </div>
        </div>
    </div>`;
}

function s(content: SiteContent, key: string, fallback = ""): string {
	return content.settings[key] ?? fallback;
}

function renderHead(content: SiteContent, title: string): string {
	const favUrl = resolveAssetUrl(
		s(content, "favicon_url", "/images/favicon.svg"),
		"/images/favicon.svg",
	);
	const favType = favUrl.toLowerCase().endsWith(".svg") ? "image/svg+xml" : "image/x-icon";
	return `<!DOCTYPE html>
<html lang="en">
<head>
    <!-- Basic -->
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">

    <!-- Mobile Metas -->
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <!-- Site Metas -->
    <title>${escapeHtml(title)}</title>
    <meta name="keywords" content="${escapeHtml(s(content, "meta_keywords"))}">
    <meta name="description" content="${escapeHtml(s(content, "meta_description"))}">
    <meta name="author" content="">

    <!-- Site Icons -->
    <link rel="shortcut icon" href="${escapeHtml(favUrl)}" type="${favType}" />
    <link rel="apple-touch-icon" href="/images/apple-touch-icon.png">

    <!-- Bootstrap CSS -->
    <link rel="stylesheet" href="/css/bootstrap.min.css">
    <!-- Site CSS -->
    <link rel="stylesheet" href="/style.css">
    <!-- ALL VERSION CSS -->
    <link rel="stylesheet" href="/css/versions.css">
    <!-- Responsive CSS -->
    <link rel="stylesheet" href="/css/responsive.css">
    <!-- Custom CSS -->
    <link rel="stylesheet" href="/css/custom.css?v=7">

    <!-- Modernizer for Portfolio -->
    <script src="/js/modernizer.js"></script>
</head>`;
}

function renderLoginModal(): string {
	return `<!-- Modal -->
	<div class="modal fade" id="login" tabindex="-1" role="dialog" aria-labelledby="myModalLabel">
	  <div class="modal-dialog modal-dialog-centered modal-lg" role="document">
		<div class="modal-content">
			<div class="modal-header tit-up">
				<button type="button" class="close" data-dismiss="modal" aria-hidden="true">&times;</button>
				<h4 class="modal-title">Customer Login</h4>
			</div>
			<div class="modal-body customer-box">
				<ul class="nav nav-tabs">
					<li><a class="active" href="#Login" data-toggle="tab">Login</a></li>
					<li><a href="#Registration" data-toggle="tab">Registration</a></li>
				</ul>
				<div class="tab-content">
					<div class="tab-pane active" id="Login">
						<form role="form" class="form-horizontal">
							<div class="form-group">
								<div class="col-sm-12">
									<input class="form-control" id="email1" placeholder="Name" type="text">
								</div>
							</div>
							<div class="form-group">
								<div class="col-sm-12">
									<input class="form-control" id="exampleInputPassword1" placeholder="Email" type="email">
								</div>
							</div>
							<div class="row">
								<div class="col-sm-10">
									<button type="submit" class="btn btn-light btn-radius btn-brd grd1">Submit</button>
									<a class="for-pwd" href="javascript:;">Forgot your password?</a>
								</div>
							</div>
						</form>
					</div>
					<div class="tab-pane" id="Registration">
						<form role="form" class="form-horizontal">
							<div class="form-group">
								<div class="col-sm-12">
									<input class="form-control" placeholder="Name" type="text">
								</div>
							</div>
							<div class="form-group">
								<div class="col-sm-12">
									<input class="form-control" id="email" placeholder="Email" type="email">
								</div>
							</div>
							<div class="form-group">
								<div class="col-sm-12">
									<input class="form-control" id="mobile" placeholder="Mobile" type="email">
								</div>
							</div>
							<div class="form-group">
								<div class="col-sm-12">
									<input class="form-control" id="password" placeholder="Password" type="password">
								</div>
							</div>
							<div class="row">
								<div class="col-sm-10">
									<button type="button" class="btn btn-light btn-radius btn-brd grd1">Save &amp; Continue</button>
									<button type="button" class="btn btn-light btn-radius btn-brd grd1">Cancel</button>
								</div>
							</div>
						</form>
					</div>
				</div>
			</div>
		</div>
	  </div>
	</div>`;
}

function renderHeader(content: SiteContent, activePage: PageSlug): string {
	const logoUrl = resolveAssetUrl(s(content, "logo_url", "/images/logo.svg"), "/images/logo.svg");
	const linksHtml = content.navLinks
		.filter((item) => item.is_active !== 0)
		.map((item) => {
			const isActive = item.match_page === activePage ? " active" : "";
			const href = resolveNavHref(item.href, "#");
			const extraAttrs = buildActionLinkAttrs(href, item.label, false);
			return `<li class="nav-item${isActive}"><a class="nav-link" href="${escapeHtml(href)}"${extraAttrs}>${escapeHtml(item.label)}</a></li>`;
		})
		.join("\n                      ");

	return `<!-- Start header -->
	<header class="top-navbar">
		<nav class="navbar navbar-expand-lg navbar-light bg-light">
			<div class="container-fluid">
				<a class="navbar-brand" href="/">
					<img src="${escapeHtml(logoUrl)}" alt="CEMC" class="cemc-logo" />
				</a>
				<button class="navbar-toggler" type="button" data-toggle="collapse" data-target="#navbars-host" aria-controls="navbars-rs-food" aria-expanded="false" aria-label="Toggle navigation">
					<span class="icon-bar"></span>
                    <span class="icon-bar"></span>
                    <span class="icon-bar"></span>
				</button>
				<div class="collapse navbar-collapse" id="navbars-host">
					<ul class="navbar-nav ml-auto">
						${linksHtml}
					</ul>
				</div>
			</div>
		</nav>
	</header>
	<!-- End header -->`;
}

function renderTestimonials(
	content: SiteContent,
	scope: "pricing" | "books",
	subheadingKey: string,
): string {
	const items: TestimonialItem[] = content.testimonials.filter((t) => t.page_scope === scope);
	const bgImage = resolveAssetUrl(
		s(content, "testimonials_bg_image", "/images/parallax_04.jpg"),
		"/images/parallax_04.jpg",
	);
	const cards = items
		.map((t) => {
			const avatar = resolveAssetUrl(t.avatar_url, "/images/testi_01.png");
			return `<div class="testimonial clearfix">
							<div class="testi-meta">
                                <img src="${escapeHtml(avatar)}" alt="" class="img-fluid">
                                <h4>${escapeHtml(t.name)}</h4>
                            </div>
                            <div class="desc">
                                <h3><i class="fa fa-quote-left"></i> ${escapeHtml(t.headline)}</h3>
                                <p class="lead">${escapeHtml(t.quote)}</p>
                            </div>
                        </div>`;
		})
		.join("\n                        ");

	return `<div id="testimonials" class="parallax section db parallax-off" style="background-image:url('${escapeHtml(bgImage)}');">
        <div class="container">
            <div class="section-title text-center">
                <h3>${escapeHtml(s(content, "testimonials_heading", "Testimonials"))}</h3>
                <p>${escapeHtml(s(content, subheadingKey))}</p>
            </div><!-- end title -->

            <div class="row">
                <div class="col-md-12 col-sm-12">
                    <div class="testi-carousel owl-carousel owl-theme">
                        ${cards}
                    </div><!-- end carousel -->
                </div><!-- end col -->
            </div><!-- end row -->
        </div><!-- end container -->
    </div><!-- end section -->`;
}

function renderLogosSection(): string {
	const logos = [1, 2, 3, 4, 5, 6]
		.map(
			(i) => `<div class="col-md-2 col-sm-2 col-xs-6">
                    <a href="#"><img src="/images/logo_0${i}.png" alt="" class="img-repsonsive"></a>
                </div>`,
		)
		.join("\n                ");

	return `<div class="parallax section dbcolor">
        <div class="container">
            <div class="row logos">
                ${logos}
            </div><!-- end row -->
        </div><!-- end container -->
    </div><!-- end section -->`;
}

function renderFullFooter(content: SiteContent): string {
	const email = s(content, "footer_contact_email", "info@yoursite.com");
	return `<footer class="footer">
        <div class="container">
            <div class="row">
                <div class="col-lg-4 col-md-4 col-xs-12">
                    <div class="widget clearfix">
                        <div class="widget-title">
                            <h3>${escapeHtml(s(content, "footer_about_title", "About US"))}</h3>
                        </div>
                        <p>${escapeHtml(s(content, "footer_about_text"))}</p>
                        <div class="footer-right">
							<ul class="footer-links-soi">
								<li><a href="#"><i class="fa fa-facebook"></i></a></li>
								<li><a href="#"><i class="fa fa-github"></i></a></li>
								<li><a href="#"><i class="fa fa-twitter"></i></a></li>
								<li><a href="#"><i class="fa fa-dribbble"></i></a></li>
								<li><a href="#"><i class="fa fa-pinterest"></i></a></li>
							</ul><!-- end links -->
						</div>
                    </div><!-- end clearfix -->
                </div><!-- end col -->

				<div class="col-lg-4 col-md-4 col-xs-12">
                    <div class="widget clearfix">
                        <div class="widget-title">
                            <h3>${escapeHtml(s(content, "footer_links_title", "Information Link"))}</h3>
                        </div>
                        <ul class="footer-links">
                            <li><a href="/">Home</a></li>
                            <li><a href="/services">Services</a></li>
                            <li><a href="/pricing">Pricing</a></li>
							<li><a href="/books">Books</a></li>
							<li><a href="/contact">Contact</a></li>
                        </ul><!-- end links -->
                    </div><!-- end clearfix -->
                </div><!-- end col -->

                <div class="col-lg-4 col-md-4 col-xs-12">
                    <div class="widget clearfix">
                        <div class="widget-title">
                            <h3>${escapeHtml(s(content, "footer_contact_title", "Contact Details"))}</h3>
                        </div>

                        <ul class="footer-links">
                            <li><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></li>
                            <li><a href="#">${escapeHtml(s(content, "footer_contact_website", "www.yoursite.com"))}</a></li>
                            <li>${escapeHtml(s(content, "footer_contact_address"))}</li>
                            <li>${escapeHtml(s(content, "footer_contact_phone"))}</li>
                        </ul><!-- end links -->
                    </div><!-- end clearfix -->
                </div><!-- end col -->
            </div><!-- end row -->
        </div><!-- end container -->
    </footer><!-- end footer -->`;
}

function getCurrentYear(): string {
	try {
		return new Intl.DateTimeFormat("en-US", {
			timeZone: "Asia/Dhaka",
			year: "numeric",
		}).format(new Date());
	} catch {
		return String(new Date().getFullYear());
	}
}

function resolveAutoYear(text: string): string {
	const year = getCurrentYear();
	if (/\{year\}/i.test(text)) {
		return text.replace(/\{year\}/gi, year);
	}
	return text.replace(/©\s*\d{4}\b/, `© ${year}`);
}

function renderCopyrights(content: SiteContent): string {
	const brandUrl = sanitizeUrl(s(content, "copyright_brand_url", "#"), "#");
	const creditUrl = sanitizeUrl(
		s(content, "copyright_credit_url", "https://html.design/"),
		"https://html.design/",
	);
	const copyrightText = resolveAutoYear(
		s(content, "copyright_text", "All Rights Reserved. © {year}"),
	);
	return `<div class="copyrights">
        <div class="container">
            <div class="footer-distributed">
                <div class="footer-center">
                    <p class="footer-company-name">${escapeHtml(copyrightText)} <a href="${escapeHtml(brandUrl)}">${escapeHtml(s(content, "copyright_brand", "SmartEDU"))}</a> ${escapeHtml(s(content, "copyright_credit_prefix", "Design By :"))} <a href="${escapeHtml(creditUrl)}">${escapeHtml(s(content, "copyright_credit_name", "html design"))}</a></p>
                </div>
            </div>
        </div><!-- end container -->
    </div><!-- end copyrights -->

    ${renderFormPopupModal()}

    <a href="#" id="scroll-to-top" class="dmtop global-radius"><i class="fa fa-angle-up"></i></a>`;
}

function renderHeroButton(label: string, href: string): string {
	const extraAttrs = buildActionLinkAttrs(href, label, true);
	return `<a href="${escapeHtml(href)}" class="hover-btn-new"${extraAttrs}><span>${escapeHtml(label)}</span></a>`;
}

export function renderIndexPage(content: SiteContent): string {
	const heroBg = resolveAssetUrl(
		s(content, "hero_bg_image", "/images/hero-classroom.jpg"),
		"/images/hero-classroom.jpg",
	);
	const heroButtons: Array<[string, string]> = [
		[
			s(content, "hero_btn3_text", "ADMISSION"),
			resolveNavHref(
				s(content, "hero_btn3_url", "https://forms.gle/PiA5Tod65Re4V3bv6"),
				"https://forms.gle/PiA5Tod65Re4V3bv6",
			),
		],
		[
			s(content, "hero_btn4_text", "BECOME A TUTOR"),
			resolveNavHref(
				s(content, "hero_btn4_url", "https://forms.gle/8xPRpFU5N3kovArV6"),
				"https://forms.gle/8xPRpFU5N3kovArV6",
			),
		],
		[
			s(content, "hero_btn1_text", "Contact Us"),
			resolveNavHref(s(content, "hero_btn1_url", "/contact"), "/contact"),
		],
		[
			s(content, "hero_btn2_text", "Read More"),
			resolveNavHref(s(content, "hero_btn2_url", "#"), "#"),
		],
	];
	const buttonsHtml = heroButtons
		.filter(([label]) => label.trim().length > 0)
		.map(([label, href]) => renderHeroButton(label, href))
		.join("\n\t\t\t\t\t\t\t\t\t\t\t");

	return `${renderHead(content, s(content, "site_title", "Limestone English Medium Coaching"))}
<body class="host_version">
	${renderHeader(content, "index")}

	<div id="carouselExampleControls" class="carousel slide bs-slider box-slider" data-ride="carousel" data-pause="hover" data-interval="false" >
		<!-- Indicators -->
		<ol class="carousel-indicators">
			<li data-target="#carouselExampleControls" data-slide-to="0" class="active"></li>
			<li data-target="#carouselExampleControls" data-slide-to="1"></li>
			<li data-target="#carouselExampleControls" data-slide-to="2"></li>
		</ol>
		<div class="carousel-inner" role="listbox">
			<div class="carousel-item active">
				<div id="home" class="first-section" style="background-image:url('${escapeHtml(heroBg)}');">
					<div class="dtab">
						<div class="container">
							<div class="row">
								<div class="col-md-12 col-sm-12 text-right">
									<div class="big-tagline">
										<h2><strong>${escapeHtml(s(content, "hero_heading_strong", "Limestone"))}  </strong> ${escapeHtml(s(content, "hero_heading_rest", "English Medium Coaching"))}</h2>
										<p class="lead">${escapeHtml(s(content, "hero_subtitle"))} </p>
										<div class="hero-cta-group">
											${buttonsHtml}
										</div>
									</div>
								</div>
							</div><!-- end row -->
						</div><!-- end container -->
					</div>
				</div><!-- end section -->
			</div>
		</div>
	</div>

    ${renderCopyrights(content)}

    <!-- ALL JS FILES -->
    <script src="/js/all.js"></script>
    <!-- ALL PLUGINS -->
    <script src="/js/custom.js?v=7"></script>
	<script src="/js/timeline.min.js"></script>
	<script>
		timeline(document.querySelectorAll('.timeline'), {
			forceVerticalMode: 700,
			mode: 'horizontal',
			verticalStartPosition: 'left',
			visibleItems: 4
		});
	</script>
</body>
</html>`;
}

export function renderServicesPage(content: SiteContent): string {
	const rows: string[] = [];
	for (let i = 0; i < content.services.length; i += 2) {
		const pair = content.services.slice(i, i + 2);
		const cols = pair
			.map((svc, idx) => {
				const imgUrl = resolveAssetUrl(svc.image_url, "/images/blog_1.jpg");
				const descClass = idx === 1 && i === 0 ? "blog-desc" : "course-desc";
				return `<div class="col-lg-6 col-md-6 col-12">
                    <div class="course-item">
						<div class="image-blog">
							<img src="${escapeHtml(imgUrl)}" alt="" class="img-fluid">
						</div>
						<div class="course-br">
							<div class="course-title">
								<h2><a href="#" title="">${escapeHtml(svc.title)}</a></h2>
							</div>
							<div class="${descClass}">
								${svc.line1 ? `<h4>${escapeHtml(svc.line1)}</h4>` : ""}
                              	${svc.line2 ? `<h4>${escapeHtml(svc.line2)}</h4>` : ""}
							</div>
							<div class="course-rating">
								${escapeHtml(svc.rating)}
								<i class="fa fa-star"></i>
								<i class="fa fa-star"></i>
								<i class="fa fa-star"></i>
								<i class="fa fa-star"></i>
								<i class="fa fa-star-half"></i>
							</div>
						</div>
						<div class="course-meta-bot">
							<ul>
								${svc.meta_schedule ? `<li><i class="fa fa-calendar" aria-hidden="true"></i> ${escapeHtml(svc.meta_schedule)}</li>` : ""}
								${svc.meta_duration ? `<li><i class="fa fa-users" aria-hidden="true"></i> ${escapeHtml(svc.meta_duration)}</li>` : ""}
								${svc.meta_fee ? `<li><i class="fa fa-book" aria-hidden="true"></i>${escapeHtml(svc.meta_fee)}</li>` : ""}
							</ul>
						</div>
					</div>
                </div><!-- end col -->`;
			})
			.join("\n                ");
		rows.push(`<div class="row">\n                ${cols}\n            </div><!-- end row -->`);
	}

	return `${renderHead(content, s(content, "site_title", "Limestone English Medium Coaching"))}
<body class="host_version">
	${renderHeader(content, "services")}

	<div class="all-title-box">
		<div class="container text-center">
			<h1>${escapeHtml(s(content, "services_banner_title", "Our Services"))}<span class="m_1">${escapeHtml(s(content, "services_banner_subtitle"))}</span></h1>
		</div>
	</div>

    <div id="overviews" class="section wb">
        <div class="container">
            <div class="section-title row text-center">
                <div class="col-md-8 offset-md-2">
                    <p class="lead">${escapeHtml(s(content, "services_intro_text"))}</p>
                </div>
            </div><!-- end title -->

            <hr class="invis">

            ${rows.join('\n\n            <hr class="hr3">\n\n            ')}
        </div><!-- end container -->
    </div><!-- end section -->

    ${renderCopyrights(content)}

    <!-- ALL JS FILES -->
    <script src="/js/all.js"></script>
    <!-- ALL PLUGINS -->
    <script src="/js/custom.js?v=7"></script>
</body>
</html>`;
}

export function renderPricingPage(content: SiteContent): string {
	const planCards = content.pricingPlans
		.map((plan) => {
			const theme = plan.color_theme ? ` ${escapeHtml(plan.color_theme)}` : "";
			return `<div class="col-md-4 col-sm-6">
                    <div class="pricingTable${theme}">
                        <div class="pricingTable-header">
                            <span class="heading">
                                <h3>${escapeHtml(plan.title)}</h3>
                            </span>
                            <span class="price-value">${escapeHtml(plan.price)}<span class="month">${escapeHtml(plan.period)}</span><span>${escapeHtml(plan.target_group)}</span> <span>${escapeHtml(plan.subjects_note)}</span> </span>
                        </div>
                    </div>
                </div>`;
		})
		.join("\n\n                ");

	return `${renderHead(content, s(content, "pricing_page_title", "SmartEDU - Education Responsive HTML5 Template"))}
<body class="host_version">
	${renderLoginModal()}
	${renderHeader(content, "pricing")}

	<div class="all-title-box">
		<div class="container text-center">
			<h1>${escapeHtml(s(content, "pricing_banner_title", "PAYMENT INFORMATION"))}
              <span class="m_1">${escapeHtml(s(content, "pricing_banner_line1"))}</span>
              <span class="m_1">${escapeHtml(s(content, "pricing_banner_line2"))}</span></h1>
          <h1>
            ${escapeHtml(s(content, "pricing_banner_highlight"))}
          </h1>
		</div>
	</div>

    <div id="pricing-box" class="section wb">
        <div class="container">
			<div class="row">
                ${planCards}
            </div>
		</div>
    </div><!-- end section -->

    ${renderTestimonials(content, "pricing", "testimonials_subheading")}
    ${renderLogosSection()}
    ${renderFullFooter(content)}
    ${renderCopyrights(content)}

    <!-- ALL JS FILES -->
    <script src="/js/all.js"></script>
    <!-- ALL PLUGINS -->
    <script src="/js/custom.js?v=7"></script>
</body>
</html>`;
}

function renderBookCards(items: SiteContent["books"]): string {
	return items
		.map((book) => {
			const cover = resolveAssetUrl(book.cover_url, "/images/logo.svg");
			const href = resolveAssetUrl(book.download_url, "#");
			return `<div class="col-lg-3 col-md-6 col-12">
                 <a href="${escapeHtml(href)}">
                  <div class="our-team">
						<div class="team-img">
                          <img src="${escapeHtml(cover)}" alt="${escapeHtml(book.title)}">
							<div class="social">
								<ul>
									<li>${escapeHtml(book.cta_text)}</li>
								</ul>
							</div>
						</div>
                      <div class="team-content">
                          <h3 class="title">${escapeHtml(book.title)}</h3>
							<span class="post">${escapeHtml(book.subtitle)}</span>
						</div>
					</div>
                   </a>
				</div>`;
		})
		.join("\n\n               ");
}

export function renderBooksPage(content: SiteContent): string {
	const igcseBooks = content.books.filter((b) => b.category === "igcse");
	const alevelBooks = content.books.filter((b) => b.category === "alevel");
	const edexcelBooks = content.books.filter((b) => b.category === "edexcel");

	return `${renderHead(content, s(content, "site_title", "Limestone English Medium Coaching"))}
<body class="host_version">
	${renderHeader(content, "books")}

	<div class="all-title-box">
		<div class="container text-center">
			<h1>${escapeHtml(s(content, "books_banner_title", "BOOKS"))}<span class="m_1">${escapeHtml(s(content, "books_banner_subtitle", "BOOKS"))}</span></h1>
		</div>
	</div>

  <div class="container text-center">
			<h1>${escapeHtml(s(content, "books_igcse_heading", "BOOKS"))}<span class="m_1">${escapeHtml(s(content, "books_igcse_subheading", "IGCSE CAMBRIDGE BOOKS"))}</span></h1>
		</div>

	<div id="teachers" class="section wb">
        <div class="container">
            <div class="row">
				${renderBookCards(igcseBooks)}

              <div class="container text-center">
			<h1>${escapeHtml(s(content, "books_alevel_heading", "BOOKS"))}<span class="m_1">${escapeHtml(s(content, "books_alevel_subheading", "A Level CAMBRIDGE BOOKS"))}</span></h1>
		</div>

              ${renderBookCards(alevelBooks)}
            </div><!-- end row -->
        </div><!-- end container -->
    </div><!-- end section -->

  <div class="container text-center">
			<h1>${escapeHtml(s(content, "books_edexcel_heading", "BOOKS"))}<span class="m_1">${escapeHtml(s(content, "books_edexcel_subheading", "edexcel BOOKS"))}</span></h1>
		</div>
  ${edexcelBooks.length > 0 ? `<div class="section wb"><div class="container"><div class="row">${renderBookCards(edexcelBooks)}</div></div></div>` : ""}

  <div class="all-title-box">
		<div class="container text-center">
			<h1>${escapeHtml(s(content, "books_bottom_banner_title", "BOOKS"))}<span class="m_1">${escapeHtml(s(content, "books_bottom_banner_subtitle", "IGCSE CAMBRIDGE BOOKS"))}</span></h1>
		</div>
	</div>

    ${renderTestimonials(content, "books", "books_testimonials_subheading")}
    ${renderLogosSection()}
    ${renderFullFooter(content)}
    ${renderCopyrights(content)}

    <!-- ALL JS FILES -->
    <script src="/js/all.js"></script>
    <!-- ALL PLUGINS -->
    <script src="/js/custom.js?v=7"></script>
</body>
</html>`;
}

export function renderContactPage(content: SiteContent): string {
	const itemsHtml = content.contactItems
		.map((item) => {
			const detailHtml = item.link_href
				? `<a href="${escapeHtml(sanitizeUrl(item.link_href, "#"))}">${escapeHtml(item.detail)}</a>`
				: escapeHtml(item.detail);
			return `<h3>${escapeHtml(item.heading)}</h3>
                <p class="lead">${detailHtml}</p>`;
		})
		.join("\n              ");

	return `${renderHead(content, s(content, "secondary_page_title", "LIMESTONE"))}
<body class="host_version">
	${renderLoginModal()}
	${renderHeader(content, "contact")}

	<div class="all-title-box">
		<div class="container text-center">
			<h1>${escapeHtml(s(content, "contact_banner_title", "OFFICE HOUR: 3PM TO 9PM EXCEPT FRIDAY"))}</h1>
		</div>
	</div>

    <div id="contact" class="section wb">
        <div class="container">
            <div class="section-title text-center">
                ${itemsHtml}
            </div><!-- end title -->
        </div><!-- end container -->
    </div><!-- end section -->

	${renderLogosSection()}
    ${renderCopyrights(content)}

    <!-- ALL JS FILES -->
    <script src="/js/all.js"></script>
    <!-- ALL PLUGINS -->
    <script src="/js/custom.js?v=7"></script>
</body>
</html>`;
}

export function renderTutorialPage(content: SiteContent): string {
	const videosHtml = content.tutorials
		.map((tut) => {
			const embed = sanitizeUrl(
				tut.embed_url,
				"https://www.youtube-nocookie.com/embed/BAicdS_Ud8c",
			);
			return `<p class="lead">${escapeHtml(tut.title)}</p>
              <iframe width="560" height="315" src="${escapeHtml(embed)}" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
		})
		.join("\n\n               ");

	return `${renderHead(content, s(content, "secondary_page_title", "LIMESTONE"))}
<body class="host_version">
	${renderLoginModal()}
	${renderHeader(content, "tutorial")}

	<div class="all-title-box">
		<div class="container text-center">
			<h1>${escapeHtml(s(content, "tutorial_banner_title", "tutorials"))}</h1>
		</div>
	</div>

    <div id="contact" class="section wb">
        <div class="container">
            <div class="section-title text-center">
                <h3>${escapeHtml(s(content, "tutorial_section_heading", "MATHS"))}</h3>
                ${videosHtml}
            </div><!-- end title -->
        </div><!-- end container -->
    </div><!-- end section -->

	${renderLogosSection()}
    ${renderCopyrights(content)}

    <!-- ALL JS FILES -->
    <script src="/js/all.js"></script>
    <!-- ALL PLUGINS -->
    <script src="/js/custom.js?v=7"></script>
</body>
</html>`;
}

export function renderPage(page: PageSlug, content: SiteContent): string {
	switch (page) {
		case "index":
			return renderIndexPage(content);
		case "services":
			return renderServicesPage(content);
		case "pricing":
			return renderPricingPage(content);
		case "books":
			return renderBooksPage(content);
		case "contact":
			return renderContactPage(content);
		case "tutorial":
			return renderTutorialPage(content);
	}
}
