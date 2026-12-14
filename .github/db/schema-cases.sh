#!/usr/bin/env bash
# Behaviour cases for the schema comparator.
#
# Runs after the migrations have been applied to the `postgres`
# database and the TypeScript schema has been pushed to
# `schema_from_typescript`. Every case runs in its own database, created
# from the migrated database as a template, so a mutation in one case
# cannot leak into another. The job fails if any case does not behave
# as expected.
#
# Positive case: a throwaway table is added to a copy of the TypeScript
# schema. drizzle-kit generate writes the matching migration into a copy
# of the migration folder. The migration is applied to a fresh copy of
# the migrated database, the copy of the schema is pushed into an empty
# database, and the comparator must pass. Nothing is committed: the
# copies and the databases are removed on exit.
#
# Negative cases: each mutation is applied to a copy of the migrated
# database. The comparator must exit 1, and its output must contain the
# expected line, which names the kind and the object.
#
# The copies live under packages/database/.ci-cases, not under a system
# temp directory, because the TypeScript schema imports drizzle-orm and
# has to resolve it from the package's node_modules.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(cd "$here/../.." && pwd)"
db_dir="$repo/packages/database"
work="$db_dir/.ci-cases"
server="postgres://postgres:postgres@localhost:5432"
migrated_db="postgres"
typescript_db="schema_from_typescript"
created=()

cleanup() {
  if [ "${#created[@]}" -gt 0 ]; then
    for name in "${created[@]}"; do
      psql "$server/template1" -X -q -c "DROP DATABASE IF EXISTS \"$name\" WITH (FORCE)" \
        || echo "warning: could not drop $name"
    done
  fi
  rm -rf "$work"
}
trap cleanup EXIT

fail() {
  echo "FAIL: $*" >&2
  exit 1
}

admin() {
  psql "$server/template1" -X -q -v ON_ERROR_STOP=1 "$@"
}

db_url() {
  printf '%s/%s' "$server" "$1"
}

create_from_migrated() {
  admin -c "CREATE DATABASE \"$1\" TEMPLATE \"$migrated_db\""
  created+=("$1")
}

create_empty() {
  admin -c "CREATE DATABASE \"$1\""
  created+=("$1")
}

compare() {
  bash "$here/compare-catalogs.sh" "$1" "$2" "$work/compare"
}

rm -rf "$work"
mkdir -p "$work/schema" "$work/compare"

echo "== Positive: intentional table added to the TypeScript schema and the migrations"

cp "$db_dir"/src/schema/*.ts "$work/schema/"
cat > "$work/schema/ci-case-probe.ts" <<'TS'
import { index, pgTable, text, uuid } from "drizzle-orm/pg-core"

export const ciCaseProbe = pgTable(
  "ci_case_probe",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    label: text("label").notNull().default("ci"),
  },
  (table) => [index("ci_case_probe_label_idx").on(table.label)]
)
TS
printf 'export * from "./ci-case-probe"\n' >> "$work/schema/index.ts"

cp -R "$db_dir/drizzle" "$work/drizzle"
# drizzle-kit joins --out and --schema onto the working directory, so
# they are passed relative to packages/database, where pnpm runs exec.
# An absolute path produces "./" followed by the absolute path.
pnpm --filter @workspace/database exec drizzle-kit generate \
  --dialect postgresql \
  --schema ./.ci-cases/schema/index.ts \
  --out ./.ci-cases/drizzle \
  --name ci_case_probe

generated=("$work"/drizzle/*_ci_case_probe.sql)
if [ "${#generated[@]}" -ne 1 ] || [ ! -f "${generated[0]}" ]; then
  fail "positive: expected one generated migration, found ${#generated[@]}"
fi
if ! grep -q 'CREATE TABLE "ci_case_probe"' "${generated[0]}"; then
  fail "positive: generated migration does not create ci_case_probe"
fi

create_from_migrated case_positive_migrated
psql "$(db_url case_positive_migrated)" -X -q -v ON_ERROR_STOP=1 -f "${generated[0]}"

create_empty case_positive_typescript
pnpm --filter @workspace/database exec drizzle-kit push \
  --force \
  --dialect postgresql \
  --schema ./.ci-cases/schema/index.ts \
  --url "$(db_url case_positive_typescript)"

if ! compare "$(db_url case_positive_typescript)" "$(db_url case_positive_migrated)" \
  > "$work/positive.out" 2>&1; then
  cat "$work/positive.out"
  fail "positive: the comparator rejected a table that the TypeScript schema and the migration agree on"
fi
cat "$work/positive.out"
echo "PASS positive: TypeScript and migrations agree on ci_case_probe"

negative() {
  local name="$1" mutation="$2" pattern="$3" status=0
  echo
  echo "== Negative: $name"
  create_from_migrated "case_$name"
  psql "$(db_url "case_$name")" -X -q -v ON_ERROR_STOP=1 -c "$mutation"
  compare "$(db_url "$typescript_db")" "$(db_url "case_$name")" > "$work/$name.out" 2>&1 || status=$?
  cat "$work/$name.out"
  if [ "$status" -ne 1 ]; then
    fail "$name: expected the comparator to exit 1, got $status"
  fi
  if ! grep -Eq -- "$pattern" "$work/$name.out"; then
    fail "$name: output has no line matching $pattern"
  fi
  echo "PASS negative $name: output matches $pattern"
}

negative missing_table \
  'DROP TABLE "device_code"' \
  '^-table\|device_code$'

negative extra_table \
  'CREATE TABLE "ci_case_extra" ("id" integer PRIMARY KEY)' \
  '^\+table\|ci_case_extra$'

negative missing_column \
  'ALTER TABLE "playbook_signups" DROP COLUMN "provider_email_id"' \
  '^-column\|playbook_signups\|provider_email_id\|'

negative fk_delete_rule \
  'ALTER TABLE "session" DROP CONSTRAINT "session_user_id_user_id_fk";
   ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION' \
  '^-constraint\|session\|session_user_id_user_id_fk\|'

echo
echo "All schema cases behaved as expected: 1 positive, 4 negative."
