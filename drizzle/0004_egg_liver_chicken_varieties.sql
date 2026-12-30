INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Lollipop', 'லாலிபாப்', 'Chicken', 'Fry-ku ready lollipop pieces, starter-ku super', 'kg', 360, 400, '', 1, 7, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Lollipop');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Thigh', 'தொடை', 'Chicken', 'Juicy thigh pieces, curry & grill-ku best', 'kg', 340, 380, '', 1, 8, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Thigh');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Full Leg', 'முழு கால்', 'Chicken', 'Thigh + drumstick serndha full leg piece', 'kg', 350, 390, '', 1, 9, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Full Leg');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Keema (Mince)', 'கொத்து கறி', 'Chicken', 'Keema, cutlet, samosa filling-ku ready mince', 'kg', 400, 440, '', 1, 10, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Keema (Mince)');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Biryani Cut', 'பிரியாணி கட்', 'Chicken', 'Biryani-ku periya pieces, bone-oda', 'kg', 330, 370, '', 1, 11, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Biryani Cut');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken 65 / Fry Cut', '65 கட்', 'Chicken', '65 & fry-ku chinna boneless-ish pieces', 'kg', 340, 380, '', 1, 12, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken 65 / Fry Cut');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Grill Chicken (Whole)', 'கிரில் கோழி', 'Chicken', 'Grill / tandoori-ku whole chicken, skin-oda', 'kg', 300, 340, '', 1, 13, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Grill Chicken (Whole)');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Liver', 'ஈரல்', 'Chicken', 'Fresh liver, fry & curry-ku taste jaasthi', 'kg', 200, 240, '', 1, 14, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Liver');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Gizzard', 'கிஸார்ட்', 'Chicken', 'Gizzard pieces, pepper fry-ku nalla irukkum', 'kg', 180, 220, '', 1, 15, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Gizzard');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Neck', 'கழுத்து', 'Chicken', 'Soup & curry-ku neck pieces', 'kg', 160, 200, '', 1, 16, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Neck');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Soup Pieces', 'சூப் துண்டு', 'Chicken', 'Bony pieces, soup-ku flavour jaasthi', 'kg', 180, 220, '', 1, 17, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Soup Pieces');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Skin', 'தோல்', 'Chicken', 'Crispy fry-ku chicken skin', 'kg', 180, 220, '', 1, 18, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Skin');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Chicken Feet', 'கால் பாதம்', 'Chicken', 'Cleaned feet, soup & fry-ku', 'kg', 120, 160, '', 1, 19, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Chicken Feet');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Farm Eggs', 'முட்டை', 'Eggs', 'Fresh farm eggs, daily stock', 'dozen', 72, 84, '', 1, 20, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Farm Eggs');
--> statement-breakpoint
INSERT INTO products (name, tamil_name, category, description, unit, price, mrp, image_key, available, sort_order, created_at)
SELECT 'Nattu Kozhi Eggs', 'நாட்டுக் கோழி முட்டை', 'Eggs', 'Country chicken eggs, strength jaasthi', 'dozen', 180, 210, '', 1, 21, CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Nattu Kozhi Eggs');
