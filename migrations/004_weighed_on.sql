-- Date of the last weighing. The spools that already exist were last weighed when they were added.
-- SQLite cannot add a column with a computed default, so the empty default is only a placeholder:
-- every insert sets the date itself.
ALTER TABLE filaments ADD COLUMN weighed_on TEXT NOT NULL DEFAULT '';

UPDATE filaments SET weighed_on = added_on;

-- A view expands "f.*" when it is created, so it has to be created again to include the new column
DROP VIEW filaments_view;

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
