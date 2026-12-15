-- Clean extensionless permalinks and ensure CEMC Black & White logo, favicon, and hero classroom image
UPDATE site_settings
SET value = '/images/logo.svg', updated_at = datetime('now')
WHERE key = 'logo_url' AND value IN ('images/logo.png', 'images/logo.svg', '/images/logo.png');

UPDATE site_settings
SET value = '/images/favicon.svg', updated_at = datetime('now')
WHERE key = 'favicon_url' AND value IN ('images/favicon.ico', 'images/favicon.svg', '/images/favicon.ico');

UPDATE site_settings
SET value = '/images/hero-classroom.jpg', updated_at = datetime('now')
WHERE key = 'hero_bg_image' AND value IN ('images/slider-11.jpg', 'images/hero-classroom.jpg', '/images/slider-11.jpg');

UPDATE site_settings
SET value = '/contact', updated_at = datetime('now')
WHERE key = 'hero_btn1_url' AND value IN ('contact.html', '/contact.html');

UPDATE site_settings
SET value = 'All Rights Reserved. © {year}', updated_at = datetime('now')
WHERE key = 'copyright_text' AND value = 'All Rights Reserved. © 2018';

UPDATE nav_links SET href = '/' WHERE href IN ('index.html', '/index.html', '/index');
UPDATE nav_links SET href = '/services' WHERE href IN ('services.html', '/services.html');
UPDATE nav_links SET href = '/pricing' WHERE href IN ('pricing.html', '/pricing.html');
UPDATE nav_links SET href = '/books' WHERE href IN ('books.html', '/books.html');
UPDATE nav_links SET href = '/contact' WHERE href IN ('contact.html', '/contact.html');
UPDATE nav_links SET href = '/tutorial' WHERE href IN ('tutorial.html', '/tutorial.html');
