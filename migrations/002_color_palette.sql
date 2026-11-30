-- The palette is global (not tied to a material or a line), so the table is rebuilt without
-- those columns. It is still empty at this point, so nothing is lost.
DROP TABLE color_presets;

CREATE TABLE color_presets (
	id       INTEGER PRIMARY KEY,
	name     TEXT NOT NULL UNIQUE COLLATE NOCASE,
	hex      TEXT NOT NULL CHECK (length(hex) = 7 AND substr(hex, 1, 1) = '#'),
	source   TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('default', 'user')),
	position INTEGER NOT NULL DEFAULT 0
);

INSERT INTO color_presets (name, hex, source, position) VALUES
	('Jade White', '#FFFFFF', 'default', 1),
	('Beige', '#F7E6DE', 'default', 2),
	('Light Gray', '#D1D3D5', 'default', 3),
	('Silver', '#A6A9AA', 'default', 4),
	('Gray', '#8E9089', 'default', 5),
	('Dark Gray', '#545454', 'default', 6),
	('Black', '#000000', 'default', 7),
	('Magenta', '#EC008C', 'default', 8),
	('Pink', '#F55A74', 'default', 9),
	('Hot Pink', '#F5547C', 'default', 10),
	('Red', '#C12E1F', 'default', 11),
	('Maroon Red', '#9D2235', 'default', 12),
	('Orange', '#FF6A13', 'default', 13),
	('Pumpkin Orange', '#FF9016', 'default', 14),
	('Gold', '#E4BD68', 'default', 15),
	('Sunflower Yellow', '#FEC600', 'default', 16),
	('Yellow', '#F4EE2A', 'default', 17),
	('Bright Green', '#BECF00', 'default', 18),
	('Bambu Green', '#00AE42', 'default', 19),
	('Mistletoe Green', '#3F8E43', 'default', 20),
	('Turquoise', '#00B1B7', 'default', 21),
	('Cyan', '#0086D6', 'default', 22),
	('Blue', '#0A2989', 'default', 23),
	('Cobalt Blue', '#0056B8', 'default', 24),
	('Purple', '#5E43B7', 'default', 25),
	('Indigo Purple', '#482960', 'default', 26),
	('Blue Grey', '#5B6579', 'default', 27),
	('Bronze', '#847D48', 'default', 28),
	('Cocoa Brown', '#6F5034', 'default', 29),
	('Brown', '#9D432C', 'default', 30);