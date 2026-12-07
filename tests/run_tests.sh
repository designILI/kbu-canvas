#!/usr/bin/env bash
# Builds a fresh test database, loads the database twice (it must be safe to run again), and runs every check.
# Needs a local PostgreSQL 15+. Usage:  PGHOST=/tmp PGUSER=postgres npm run test:db
set -euo pipefail
cd "$(dirname "$0")/.."
DB=kbu_canvas_test
psql -q -c "set client_min_messages=warning" -c "drop database if exists $DB" -c "create database $DB" >/dev/null
run() { PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$1" >/dev/null; }
node scripts/setup-sql.mjs >/dev/null
run tests/supabase_stub.sql
run supabase/setup.sql
run supabase/setup.sql
psql -v ON_ERROR_STOP=1 -d "$DB" -f tests/tests.sql 2>&1 | sed -n 's/.*NOTICE:  //p; /ERROR/p'
