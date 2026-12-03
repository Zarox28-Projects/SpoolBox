-- Catalogs (managed from the settings page)
CREATE TABLE brands (
	id   INTEGER PRIMARY KEY,
	name TEXT NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE spool_supports (
	id       INTEGER PRIMARY KEY,
	name     TEXT NOT NULL UNIQUE COLLATE NOCASE,
	weight_g REAL NOT NULL CHECK (weight_g > 0),
	quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0)
);

CREATE TABLE color_presets (
	id       INTEGER PRIMARY KEY,
	name     TEXT NOT NULL UNIQUE COLLATE NOCASE,
	hex      TEXT NOT NULL CHECK (length(hex) = 7 AND substr(hex, 1, 1) = '#'),
	source   TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('default', 'user')),
	position INTEGER NOT NULL DEFAULT 0
);

INSERT INTO color_presets (name, hex, source, position) VALUES
	('White', '#FFFFFF', 'default', 1),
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
	('Maroon', '#9D2235', 'default', 12),
	('Orange', '#FF6A13', 'default', 13),
	('Light Orange', '#FF9016', 'default', 14),
	('Gold', '#E4BD68', 'default', 15),
	('Golden Yellow', '#FEC600', 'default', 16),
	('Yellow', '#F4EE2A', 'default', 17),
	('Lime', '#BECF00', 'default', 18),
	('Green', '#00AE42', 'default', 19),
	('Dark Green', '#3F8E43', 'default', 20),
	('Turquoise', '#00B1B7', 'default', 21),
	('Light Blue', '#0086D6', 'default', 22),
	('Navy', '#0A2989', 'default', 23),
	('Blue', '#0056B8', 'default', 24),
	('Purple', '#5E43B7', 'default', 25),
	('Indigo', '#482960', 'default', 26),
	('Blue Gray', '#5B6579', 'default', 27),
	('Olive', '#847D48', 'default', 28),
	('Brown', '#6F5034', 'default', 29),
	('Rust', '#9D432C', 'default', 30);

CREATE TABLE settings (
	key   TEXT PRIMARY KEY,
	value TEXT NOT NULL
);

INSERT INTO settings (key, value) VALUES ('low_stock_percent', '10');

-- Filaments
CREATE TABLE filaments (
	id               INTEGER PRIMARY KEY,
	brand_id         INTEGER NOT NULL REFERENCES brands (id) ON DELETE RESTRICT,
	material         TEXT NOT NULL,
	line             TEXT NOT NULL DEFAULT '',
	color_name       TEXT NOT NULL,
	color_hex        TEXT NOT NULL,
	support_id       INTEGER REFERENCES spool_supports (id) ON DELETE RESTRICT,
	has_core         INTEGER NOT NULL DEFAULT 0 CHECK (has_core IN (0, 1)),
	added_on         TEXT NOT NULL DEFAULT (date('now')),
	initial_weight_g REAL NOT NULL DEFAULT 1000 CHECK (initial_weight_g > 0),
	gross_weight_g   REAL NOT NULL CHECK (gross_weight_g >= 0),
	location         TEXT NOT NULL DEFAULT 'buffer' CHECK (location IN ('ams', 'sh01', 'storage', 'buffer')),
	slot             INTEGER,
	created_at       TEXT NOT NULL DEFAULT (datetime('now')),
	updated_at       TEXT NOT NULL DEFAULT (datetime('now')),

	CHECK (has_core = 0 OR support_id IS NOT NULL),
	CHECK (
			(location IN ('storage', 'buffer') AND slot IS NULL) OR
			(location = 'ams' AND slot BETWEEN 1 AND 4) OR
			(location = 'sh01' AND slot BETWEEN 1 AND 2)
		)
);

-- One filament per physical slot
CREATE UNIQUE INDEX idx_filaments_slot ON filaments (location, slot) WHERE slot IS NOT NULL;

-- Remaining weight and percentage are computed, never stored
CREATE VIEW filaments_view AS
SELECT
	f.*,
	b.name AS brand_name,
	MAX(0, f.gross_weight_g - COALESCE(s.weight_g, 0)) AS remaining_g,
	ROUND(
		100.0 * MAX(0, f.gross_weight_g - COALESCE(s.weight_g, 0)) / f.initial_weight_g,
		1
	) AS remaining_pct
FROM filaments f
JOIN brands b ON b.id = f.brand_id
LEFT JOIN spool_supports s ON s.id = f.support_id;