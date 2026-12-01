-- Catalogs (managed from the settings page)
CREATE TABLE brands (
	id   INTEGER PRIMARY KEY,
	name TEXT NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE spool_supports (
	id       INTEGER PRIMARY KEY,
	name     TEXT NOT NULL UNIQUE COLLATE NOCASE,
	weight_g REAL NOT NULL CHECK (weight_g >= 0)
);

CREATE TABLE color_presets (
	id       INTEGER PRIMARY KEY,
	material TEXT NOT NULL,
	line     TEXT NOT NULL,
	name     TEXT NOT NULL,
	hex      TEXT NOT NULL CHECK (length(hex) = 7 AND substr(hex, 1, 1) = '#'),
	source   TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('bambu', 'user')),
	UNIQUE (material, line, name)
);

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