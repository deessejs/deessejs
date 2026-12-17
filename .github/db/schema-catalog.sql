-- Semantic catalog of the public schema, one sorted line per fact.
--
-- Run it against two databases that should hold the same schema and
-- diff the output. Lines are keyed by name, not by column position or
-- by creation order, so a migration that adds a column at the end of
-- a table compares equal to a schema that declares it in the middle.
--
-- Covered: tables, columns (type, nullability, default, identity and
-- generation), enum types with their label order, indexes (the full
-- definition, including the name, the predicate and the sort order),
-- constraints (primary key, unique, check, exclusion and foreign key
-- with both referential actions) and identity sequences.
--
-- Not covered: functions, triggers, views, row level security policies
-- and extensions. drizzle-kit does not model them, so a schema derived
-- from the TypeScript source cannot contain them. The workflow prints
-- an inventory of those objects from the migrated database instead.
--
-- The `public` schema is the only one compared. The `drizzle`
-- schema that holds the migration journal is outside this catalog.

SELECT line
FROM (
  SELECT
    'table' AS kind,
    c.relname::text AS key1,
    ''::text AS key2,
    ('table|' || c.relname)::text AS line
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')

  UNION ALL

  SELECT
    'column',
    c.relname::text,
    a.attname::text,
    concat_ws(
      '|',
      'column',
      c.relname,
      a.attname,
      format_type(a.atttypid, a.atttypmod),
      CASE WHEN a.attnotnull THEN 'not null' ELSE 'nullable' END,
      'default ' || coalesce(pg_get_expr(d.adbin, d.adrelid), 'none'),
      'identity ' || CASE a.attidentity
        WHEN 'a' THEN 'always'
        WHEN 'd' THEN 'by default'
        ELSE 'none'
      END,
      'generated ' || CASE a.attgenerated
        WHEN 's' THEN 'stored'
        ELSE 'none'
      END
    )
  FROM pg_attribute a
  JOIN pg_class c ON c.oid = a.attrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')
    AND a.attnum > 0
    AND NOT a.attisdropped

  UNION ALL

  SELECT
    'enum',
    t.typname::text,
    ''::text,
    concat_ws(
      '|',
      'enum',
      t.typname,
      string_agg(e.enumlabel, ',' ORDER BY e.enumsortorder)
    )
  FROM pg_type t
  JOIN pg_namespace n ON n.oid = t.typnamespace
  JOIN pg_enum e ON e.enumtypid = t.oid
  WHERE n.nspname = 'public'
  GROUP BY t.typname

  UNION ALL

  SELECT
    'index',
    c.relname::text,
    ic.relname::text,
    ('index|' || pg_get_indexdef(i.indexrelid))::text
  FROM pg_index i
  JOIN pg_class c ON c.oid = i.indrelid
  JOIN pg_class ic ON ic.oid = i.indexrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')

  UNION ALL

  SELECT
    'constraint',
    c.relname::text,
    con.conname::text,
    concat_ws(
      '|',
      'constraint',
      c.relname,
      con.conname,
      pg_get_constraintdef(con.oid)
    )
  FROM pg_constraint con
  JOIN pg_class c ON c.oid = con.conrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    -- 'n' is a NOT NULL constraint, already reported as the column's
    -- nullability above. Keeping it here would only add noise.
    AND con.contype IN ('p', 'u', 'c', 'x', 'f')

  UNION ALL

  SELECT
    'sequence',
    s.sequencename::text,
    ''::text,
    concat_ws(
      '|',
      'sequence',
      s.sequencename,
      s.data_type::text,
      s.start_value,
      s.min_value,
      s.max_value,
      s.increment_by,
      s.cycle,
      s.cache_size
    )
  FROM pg_sequences s
  WHERE s.schemaname = 'public'
) AS catalog
ORDER BY
  catalog.kind COLLATE "C",
  catalog.key1 COLLATE "C",
  catalog.key2 COLLATE "C",
  catalog.line COLLATE "C";
