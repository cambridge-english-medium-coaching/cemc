-- Switch default site logo and favicon to custom CEMC notepad+pen SVG assets
UPDATE site_settings
SET value = 'images/logo.svg', updated_at = datetime('now')
WHERE key = 'logo_url' AND value = 'images/logo.png';

UPDATE site_settings
SET value = 'images/favicon.svg', updated_at = datetime('now')
WHERE key = 'favicon_url' AND value = 'images/favicon.ico';
