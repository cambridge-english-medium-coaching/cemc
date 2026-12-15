-- Add ADMISSION and BECOME A TUTOR hero CTA buttons editable via /admin
INSERT OR IGNORE INTO site_settings (key, value, label, category, sort_order) VALUES
  ('hero_btn3_text', 'ADMISSION', 'Hero Button 3 Label', 'hero', 18),
  ('hero_btn3_url', 'https://forms.gle/PiA5Tod65Re4V3bv6', 'Hero Button 3 Link', 'hero', 18),
  ('hero_btn4_text', 'BECOME A TUTOR', 'Hero Button 4 Label', 'hero', 19),
  ('hero_btn4_url', 'https://forms.gle/8xPRpFU5N3kovArV6', 'Hero Button 4 Link', 'hero', 19);
