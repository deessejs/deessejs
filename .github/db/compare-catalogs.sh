#!/usr/bin/env bash
# Compares the semantic catalog of two PostgreSQL databases.
#
# usage: compare-catalogs.sh EXPECTED_URL ACTUAL_URL WORKDIR
#
# EXPECTED is the schema the TypeScript source declares. ACTUAL is the
# schema a database ended up with. diff -u prints "-" for a line that
# exists only in EXPECTED (missing from ACTUAL) and "+" for a line that
# exists only in ACTUAL (not declared by the TypeScript source).
#
# Exit status: 0 when the catalogs are identical, 1 when they differ or
# when either catalog is empty, 2 for a usage error.
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "usage: $0 EXPECTED_URL ACTUAL_URL WORKDIR" >&2
  exit 2
fi

expected_url="$1"
actual_url="$2"
workdir="$3"
catalog="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/schema-catalog.sql"
expected_out="$workdir/catalog-expected.txt"
actual_out="$workdir/catalog-actual.txt"

mkdir -p "$workdir"
psql "$expected_url" -X -q -A -t -v ON_ERROR_STOP=1 -f "$catalog" > "$expected_out"
psql "$actual_url" -X -q -A -t -v ON_ERROR_STOP=1 -f "$catalog" > "$actual_out"

for f in "$expected_out" "$actual_out"; do
  if [ ! -s "$f" ]; then
    echo "Empty catalog: $f. The comparison would pass on nothing."
    exit 1
  fi
done

echo "Catalog lines per kind (expected | actual):"
for f in "$expected_out" "$actual_out"; do
  awk -F'|' '{ count[$1]++ } END { for (kind in count) print kind, count[kind] }' "$f" | sort
  echo "--"
done

if ! diff -u "$expected_out" "$actual_out"; then
  echo "Catalogs differ."
  echo "'-' lines: in the expected schema only (missing from the actual database)."
  echo "'+' lines: in the actual database only (not declared by the expected schema)."
  exit 1
fi
echo "Catalogs match."
