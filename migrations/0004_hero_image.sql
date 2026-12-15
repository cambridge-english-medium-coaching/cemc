-- Replace default hero background image with full-width classroom photo
UPDATE site_settings
SET value = 'images/hero-classroom.jpg', updated_at = datetime('now')
WHERE key = 'hero_bg_image' AND value = 'images/slider-11.jpg';
