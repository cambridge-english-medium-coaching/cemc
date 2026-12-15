-- Automatically substitute the current year in footer copyright text
UPDATE site_settings
SET
	value = 'All Rights Reserved. © {year}',
	label = 'Copyright Text (auto year with {year})',
	updated_at = datetime('now')
WHERE key = 'copyright_text' AND value = 'All Rights Reserved. © 2018';

UPDATE site_settings
SET
	label = 'Copyright Text (auto year with {year})',
	updated_at = datetime('now')
WHERE key = 'copyright_text';
