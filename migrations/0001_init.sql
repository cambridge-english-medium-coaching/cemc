-- Initial schema and LimestoneBD baseline content for CEMC
CREATE TABLE IF NOT EXISTS site_settings (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL,
	label TEXT NOT NULL,
	category TEXT NOT NULL,
	sort_order INTEGER NOT NULL DEFAULT 0,
	updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS nav_links (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	label TEXT NOT NULL,
	href TEXT NOT NULL,
	match_page TEXT NOT NULL DEFAULT '',
	sort_order INTEGER NOT NULL DEFAULT 0,
	is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS services (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	image_url TEXT NOT NULL,
	line1 TEXT NOT NULL,
	line2 TEXT NOT NULL DEFAULT '',
	rating TEXT NOT NULL DEFAULT '4.5',
	meta_schedule TEXT NOT NULL,
	meta_duration TEXT NOT NULL,
	meta_fee TEXT NOT NULL,
	sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pricing_plans (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	price TEXT NOT NULL,
	period TEXT NOT NULL,
	target_group TEXT NOT NULL,
	subjects_note TEXT NOT NULL,
	color_theme TEXT NOT NULL DEFAULT '',
	sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS books (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	category TEXT NOT NULL,
	title TEXT NOT NULL,
	subtitle TEXT NOT NULL,
	cover_url TEXT NOT NULL,
	download_url TEXT NOT NULL,
	cta_text TEXT NOT NULL DEFAULT 'click to download',
	sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS contact_items (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	heading TEXT NOT NULL,
	detail TEXT NOT NULL,
	link_href TEXT NOT NULL DEFAULT '',
	sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tutorials (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	category TEXT NOT NULL,
	title TEXT NOT NULL,
	embed_url TEXT NOT NULL,
	sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS testimonials (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	page_scope TEXT NOT NULL DEFAULT 'pricing',
	name TEXT NOT NULL,
	headline TEXT NOT NULL,
	quote TEXT NOT NULL,
	avatar_url TEXT NOT NULL DEFAULT 'images/testi_01.png',
	sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS admin_config (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL
);

INSERT OR IGNORE INTO site_settings (key, value, label, category, sort_order) VALUES
	('site_title', 'Limestone English Medium Coaching', 'Site Title (Home / Services / Books)', 'general', 1),
	('pricing_page_title', 'SmartEDU - Education Responsive HTML5 Template', 'Pricing Page Browser Title', 'general', 2),
	('secondary_page_title', 'LIMESTONE', 'Contact / Tutorial Page Browser Title', 'general', 3),
	('meta_description', '', 'SEO Meta Description', 'general', 4),
	('meta_keywords', '', 'SEO Meta Keywords', 'general', 5),
	('logo_url', 'images/logo.png', 'Navbar Logo URL', 'general', 6),
	('favicon_url', 'images/favicon.ico', 'Favicon URL', 'general', 7),

	('hero_bg_image', 'images/slider-11.jpg', 'Hero Background Image', 'hero', 10),
	('hero_heading_strong', 'Limestone', 'Hero Bold Prefix', 'hero', 11),
	('hero_heading_rest', 'English Medium Coaching', 'Hero Main Heading', 'hero', 12),
	('hero_subtitle', 'English Medium coaching at Uttara & Mirpur DOHS. call-01912131773', 'Hero Subtitle', 'hero', 13),
	('hero_btn1_text', 'Contact Us', 'Hero Button 1 Label', 'hero', 14),
	('hero_btn1_url', 'contact.html', 'Hero Button 1 Link', 'hero', 15),
	('hero_btn2_text', 'Read More', 'Hero Button 2 Label', 'hero', 16),
	('hero_btn2_url', '#', 'Hero Button 2 Link', 'hero', 17),

	('services_banner_title', 'Our Services', 'Services Banner Title', 'headings', 20),
	('services_banner_subtitle', 'Both Online and Physical Classes', 'Services Banner Subtitle', 'headings', 21),
	('services_intro_text', 'All the details are in the following', 'Services Intro Text', 'headings', 22),

	('pricing_banner_title', 'PAYMENT INFORMATION', 'Pricing Banner Title', 'headings', 30),
	('pricing_banner_line1', 'ADMISSION FEE-5000TK', 'Pricing Banner Line 1', 'headings', 31),
	('pricing_banner_line2', 'ANNUAL RE-ADMISSION FEE-1000TK', 'Pricing Banner Line 2', 'headings', 32),
	('pricing_banner_highlight', 'ADMISSION FEE-5000TK', 'Pricing Banner Highlight', 'headings', 33),

	('books_banner_title', 'BOOKS', 'Books Banner Title', 'headings', 40),
	('books_banner_subtitle', 'BOOKS', 'Books Banner Subtitle', 'headings', 41),
	('books_igcse_heading', 'BOOKS', 'IGCSE Section Heading', 'headings', 42),
	('books_igcse_subheading', 'IGCSE CAMBRIDGE BOOKS', 'IGCSE Section Subheading', 'headings', 43),
	('books_alevel_heading', 'BOOKS', 'A-Level Section Heading', 'headings', 44),
	('books_alevel_subheading', 'A Level CAMBRIDGE BOOKS', 'A-Level Section Subheading', 'headings', 45),
	('books_edexcel_heading', 'BOOKS', 'Edexcel Section Heading', 'headings', 46),
	('books_edexcel_subheading', 'edexcel BOOKS', 'Edexcel Section Subheading', 'headings', 47),
	('books_bottom_banner_title', 'BOOKS', 'Books Bottom Banner Title', 'headings', 48),
	('books_bottom_banner_subtitle', 'IGCSE CAMBRIDGE BOOKS', 'Books Bottom Banner Subtitle', 'headings', 49),

	('contact_banner_title', 'OFFICE HOUR: 3PM TO 9PM EXCEPT FRIDAY', 'Contact Banner Title', 'headings', 50),
	('tutorial_banner_title', 'tutorials', 'Tutorial Banner Title', 'headings', 51),
	('tutorial_section_heading', 'MATHS', 'Tutorial Section Heading', 'headings', 52),

	('testimonials_bg_image', 'images/parallax_04.jpg', 'Testimonials Background Image', 'testimonials', 60),
	('testimonials_heading', 'Testimonials', 'Testimonials Heading', 'testimonials', 61),
	('testimonials_subheading', 'what our Ex-students tell about us', 'Pricing Testimonials Subheading', 'testimonials', 62),
	('books_testimonials_subheading', 'Lorem ipsum dolor sit aet, consectetur adipisicing lit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.', 'Books Testimonials Subheading', 'testimonials', 63),

	('footer_about_title', 'About US', 'Footer About Heading', 'footer', 70),
	('footer_about_text', 'Integer rutrum ligula eu dignissim laoreet. Pellentesque venenatis nibh sed tellus faucibus bibendum. Sed fermentum est vitae rhoncus molestie. Cum sociis natoque penatibus et magnis dis montes.', 'Footer About Text', 'footer', 71),
	('footer_links_title', 'Information Link', 'Footer Links Heading', 'footer', 72),
	('footer_contact_title', 'Contact Details', 'Footer Contact Heading', 'footer', 73),
	('footer_contact_email', 'info@yoursite.com', 'Footer Email', 'footer', 74),
	('footer_contact_website', 'www.yoursite.com', 'Footer Website Text', 'footer', 75),
	('footer_contact_address', 'PO Box 16122 Collins Street West Victoria 8007 Australia', 'Footer Address', 'footer', 76),
	('footer_contact_phone', '+61 3 8376 6284', 'Footer Phone', 'footer', 77),
	('copyright_text', 'All Rights Reserved. © 2018', 'Copyright Text', 'footer', 78),
	('copyright_brand', 'SmartEDU', 'Copyright Brand Name', 'footer', 79),
	('copyright_brand_url', '#', 'Copyright Brand URL', 'footer', 80),
	('copyright_credit_prefix', 'Design By :', 'Copyright Credit Prefix', 'footer', 81),
	('copyright_credit_name', 'html design', 'Copyright Credit Name', 'footer', 82),
	('copyright_credit_url', 'https://html.design/', 'Copyright Credit URL', 'footer', 83);

INSERT INTO nav_links (id, label, href, match_page, sort_order, is_active) VALUES
	(1, 'Home', 'index.html', 'index', 1, 1),
	(2, 'SERVICES', 'services.html', 'services', 2, 1),
	(3, 'Pricing', 'pricing.html', 'pricing', 3, 1),
	(4, 'BOOKS', 'books.html', 'books', 4, 1),
	(5, 'Contact', 'contact.html', 'contact', 5, 1),
	(6, 'Tutorial', 'tutorial.html', 'tutorial', 6, 1),
	(7, 'admission', 'https://forms.gle/PiA5Tod65Re4V3bv6', '', 7, 1),
	(8, 'BECOME A TUTOR', 'https://forms.gle/8xPRpFU5N3kovArV6', '', 8, 1)
ON CONFLICT(id) DO NOTHING;

INSERT INTO services (id, title, image_url, line1, line2, rating, meta_schedule, meta_duration, meta_fee, sort_order) VALUES
	(1, 'A level Courses', 'images/blog_1.jpg', 'MATH, PHYSICS, CHEMISTRY, BIOLOGY', 'ACCOUNTING, BUSINESS, ECONOMICS, CS, LAW', '4.5', 'WEEKLY 3 DAYS CLASS', 'CLASS DURATION- 1 HOUR', 'MONTHLY FEES-4500TK for AS, 6000tk for A2 PER SUBJECT', 1),
	(2, 'O level Courses', 'images/blog_2.jpg', 'MATH,ADD.MATH, PHYSICS, CHEMISTRY, BIOLOGY, ENGLISH', 'ACCOUNTING, BUSINESS, ECONOMICS, CS, BANGLA', '4.5', 'WEEKLY 3 DAYS CLASS', 'CLASS DURATION- 1 HOUR', 'MONTHLY FEES-3500TK PER SUBJECT', 2),
	(3, 'Pre-O level Courses', 'images/blog_3.jpg', 'MATH,ADD.MATH, PHYSICS, CHEMISTRY, ENGLISH', 'ACCOUNTING, ECONOMICS, CS', '4.5', 'WEEKLY 3 DAYS CLASS', 'CLASS DURATION- 1 HOUR', 'MONTHLY FEES-3000TK PER SUBJECT', 3),
	(4, 'Middle section After school Coaching', 'images/blog_4.jpg', 'MATH, SCIENCE, ENGLISH LANGUAGE AND LITERATURE', '', '4.5', 'WEEKLY 3 DAYS CLASS', 'CLASS DURATION- 1 HOUR', 'MONTHLY FEES-2500TK PER SUBJECT', 4),
	(5, 'Junior section After school Coaching', 'images/blog_5.jpg', 'MATH, SCIENCE, ENGLISH LANGUAGE AND LITERATURE', '', '4.5', 'WEEKLY 3 DAYS CLASS', 'CLASS DURATION- 1 HOUR', 'MONTHLY FEES-2500TK PER SUBJECT', 5),
	(6, 'Kids Spoken English Course', 'images/blog_6.jpg', '1 YEAR COURSE', '', '4.5', 'WEEKLY 3 DAYS CLASS', 'CLASS DURATION- 1 HOUR', 'MONTHLY FEES-5000TK', 6)
ON CONFLICT(id) DO NOTHING;

INSERT INTO pricing_plans (id, title, price, period, target_group, subjects_note, color_theme, sort_order) VALUES
	(1, 'JUNIORS', 'TK2500', 'PER MONTH/PER SUBJECT', 'STD-V TO STD-VII', 'MATH | SCIENCE | ENGLISH LANGUAGE', '', 1),
	(2, 'PRE-O-LEVEL', 'TK3000', 'PER MONTH/PER SUBJECT', 'STD-VIII TO STD-IX', 'ALL SUBJECTS AVAILABLE', 'pink', 2),
	(3, 'O-LEVEL', 'TK3500', 'PER MONTH/PER SUBJECT', 'CLASS-X', 'ALL SUBJECTS AVAILABLE', 'pink', 3),
	(4, 'AS-LEVEL', 'TK4500', 'PER MONTH/PER SUBJECT', 'CLASS-XI', 'ALL SUBJECTS AVAILABLE', 'orange', 4),
	(5, 'A2-LEVEL', 'TK6000', 'PER MONTH/PER SUBJECT', 'CLASS-XII', 'ALL SUBJECTS AVAILABLE', 'pink', 5)
ON CONFLICT(id) DO NOTHING;

INSERT INTO books (id, category, title, subtitle, cover_url, download_url, cta_text, sort_order) VALUES
	(1, 'igcse', 'MATH-B/D', 'IGCSE/O-LEVEL', 'images/limestone-O-A-level-coaching-01912131773-o-level-math-book.png', 'books/o-level-cambridge/math.pdf', 'click to download', 1),
	(2, 'igcse', 'ADDITIONAL MATH', 'CAMBRIDGE IGCSE', 'images/limestone-O-A-level-coaching-01912131773-o-level-add-math-book.png', 'https://limestonebd.org/books/o-level-cambridge/add-math-cie-igcse.pdf', 'click to download', 2),
	(3, 'igcse', 'PHYSICS', 'CAMBRIDGE IGCSE', 'images/limestone-O-A-level-coaching-01912131773-o-level-physics-book.png', 'books/o-level-cambridge/physics-cie-igcse.pdf', 'click to download', 3),
	(4, 'igcse', 'CHEMISTRY', 'CAMBRIDGE IGCSE', 'images/limestone-O-A-level-coaching-01912131773-o-level-chemistry-book.png', 'books/o-level-cambridge/chemistry-cie-igcse.pdf', 'click to download', 4),
	(5, 'igcse', 'BIOLOGY', 'CAMBRIDGE IGCSE', 'images/limestone-O-A-level-coaching-01912131773-o-level-biology-book.png', 'https://limestonebd.org/books/o-level-cambridge/biology-cie-igcse.pdf', 'click to download', 5),
	(6, 'igcse', 'ECONOMICS', 'CAMBRIDGE IGCSE', 'images/limestone-O-A-level-coaching-01912131773-o-level-economics-book.png', 'https://limestonebd.org/books/o-level-cambridge/economics-cie-igcse.pdf', 'click to download', 6),
	(7, 'igcse', 'BUSINESS STUDIES', 'CAMBRIDGE IGCSE', 'images/limestone-O-A-level-coaching-01912131773-o-level-business-studies-book.png', 'https://limestonebd.org/books/o-level-cambridge/business-cie-igcse.pdf', 'click to download', 7),
	(8, 'igcse', 'ICT', 'CAMBRIDGE IGCSE', 'images/limestone-O-A-level-coaching-01912131773-o-level-ict-book.png', 'https://limestonebd.org/books/o-level-cambridge/ict-cie-igcse.pdf', 'click to download', 8),
	(9, 'igcse', 'COMPUTER SCIENCE', 'CAMBRIDGE IGCSE', 'images/limestone-O-A-level-coaching-01912131773-o-level-computer-science-book.png', 'books/o-level-cambridge/cs-cie-igcse.pdf', 'click to download', 9),
	(10, 'igcse', 'ENGLISH', 'CAMBRIDGE IGCSE', 'images/limestone-O-A-level-coaching-01912131773-o-level-english-book.png', 'books/o-level-cambridge/english-cie-igcse.pdf', 'click to download', 10),
	(11, 'alevel', 'P1', 'CAMBRIDGE A Level', 'images/limestone-O-A-level-coaching-01912131773-a-level-math-p1-book.png', 'https://limestonebd.org/books/a-level-cambridge/p1.pdf', 'click to download', 11),
	(12, 'alevel', 'P3', 'CAMBRIDGE A Level', 'images/limestone-O-A-level-coaching-01912131773-a-level-math-p3-book.png', 'https://limestonebd.org/books/a-level-cambridge/p3.pdf', 'click to download', 12),
	(13, 'alevel', 'M1', 'CAMBRIDGE A Level', 'images/limestone-O-A-level-coaching-01912131773-a-level-math-m1-book.png', 'https://limestonebd.org/books/a-level-cambridge/m1.pdf', 'click to download', 13),
	(14, 'alevel', 'S1', 'CAMBRIDGE A Level', 'images/limestone-O-A-level-coaching-01912131773-a-level-math-s1-book.png', 'https://limestonebd.org/books/a-level-cambridge/s1.pdf', 'click to download', 14)
ON CONFLICT(id) DO NOTHING;

INSERT INTO contact_items (id, heading, detail, link_href, sort_order) VALUES
	(1, 'Uttara Branch:', 'House 39, Road-16 sector-13, Uttara, Dhaka-1230. Tel: +8801760084361', '', 1),
	(2, 'Mirpur Branch:', 'House-1035, Road-09, Avenue-09, Mirpur Dohs, Mirpur, Dhaka-1216. Tel: +8801912131773', '', 2),
	(3, 'Email:', 'limestoneacademy@gmail.com', 'mailto:limestoneacademy@gmail.com', 3)
ON CONFLICT(id) DO NOTHING;

INSERT INTO tutorials (id, category, title, embed_url, sort_order) VALUES
	(1, 'MATHS', 'LOWER BOUND & UPPER BOUND', 'https://www.youtube-nocookie.com/embed/BAicdS_Ud8c', 1),
	(2, 'MATHS', 'GRAPH QUESTION PAPER SOLUTION', 'https://www.youtube-nocookie.com/embed/ATxdhmk8O6A', 2)
ON CONFLICT(id) DO NOTHING;

INSERT INTO testimonials (id, page_scope, name, headline, quote, avatar_url, sort_order) VALUES
	(1, 'pricing', 'Imtiaz islam Rafi', 'Wonderful Support!', 'Limestone is one of the best coaching centers. The teachers here are very professional, cooperative and friendly. If you are looking for a place where teachers can help you to pass O/A levels with good grades, then look no more cause you’ve just found it.', 'images/testi_01.png', 1),
	(2, 'pricing', 'Rounak Saha', 'Awesome Services!', 'I studied at Limestone for my O-levels and A-levels, and it was an awesome experience. The quality of education there is outstanding, and the teachers are very friendly, dedicated, and patient. The environment is also cozy and welcoming, which made me comfortable to interact easily with my classmates and teachers. Overall, I would say it’s one of the finest coaching centers in Uttara, and I would definitely recommend Limestone to anyone who is looking for excellent teachers and a student-friendly environment.', 'images/testi_02.png', 2),
	(3, 'pricing', 'Tasnim Silvia', 'Great & Talented Team!', 'I have been studying in this coaching center for a long time and I honestly had the best experience. All the teachers are skilled and very friendly, which I think for a student is very important thing. I would definitely suggest my juniors to come and seek their coaching classes from here. You guys will definitely not regret it.', 'images/testi_03.png', 3),
	(4, 'pricing', 'James Fernando', 'Wonderful Support!', 'They have got my project on time with the competition with a sed highly skilled, and experienced & professional team.', 'images/testi_01.png', 4),
	(5, 'pricing', 'Jacques Philips', 'Awesome Services!', 'Explain to you how all this mistaken idea of denouncing pleasure and praising pain was born and I will give you completed.', 'images/testi_02.png', 5),
	(6, 'pricing', 'Venanda Mercy', 'Great & Talented Team!', 'The master-builder of human happines no one rejects, dislikes avoids pleasure itself, because it is very pursue pleasure.', 'images/testi_03.png', 6),
	(7, 'books', 'James Fernando', 'Wonderful Support!', 'They have got my project on time with the competition with a sed highly skilled, and experienced & professional team.', 'images/testi_01.png', 1),
	(8, 'books', 'Jacques Philips', 'Awesome Services!', 'Explain to you how all this mistaken idea of denouncing pleasure and praising pain was born and I will give you completed.', 'images/testi_02.png', 2),
	(9, 'books', 'Venanda Mercy', 'Great & Talented Team!', 'The master-builder of human happines no one rejects, dislikes avoids pleasure itself, because it is very pursue pleasure.', 'images/testi_03.png', 3)
ON CONFLICT(id) DO NOTHING;
