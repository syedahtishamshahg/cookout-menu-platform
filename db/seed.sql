-- Category seed. Sort order matches migrations 0004/0005 exactly so a database
-- bootstrapped from seed.sql sorts identically to one built from migrations.
INSERT OR IGNORE INTO menu_categories (id,name,slug,description,sort_order) VALUES
('cat-burgers','Burgers','burgers','Cook Out burger menu items.',10),
('cat-chicken','Chicken','chicken','Cook Out chicken menu items.',20),
('cat-bbq','BBQ','bbq','Cook Out barbecue items.',30),
('cat-hot-dogs','Hot Dogs','hot-dogs','Cook Out hot dog items.',40),
('cat-wraps','Wraps','wraps','Cook Out wrap items.',50),
('cat-quesadillas','Quesadillas','quesadillas','Cook Out quesadilla items.',60),
('cat-sides','Sides','sides','Cook Out side items.',70),
('cat-drinks','Drinks','drinks','Cook Out drink options.',80),
('cat-desserts','Desserts','desserts','Cook Out dessert items.',90),
('cat-milkshakes','Milkshakes','milkshakes','Cook Out milkshake flavors and combinations.',100),
('cat-trays','Trays','trays','Cook Out tray and meal combinations.',110);
