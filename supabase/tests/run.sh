#!/usr/bin/env bash
# Repeatable DB + RLS test: spin up a throwaway local Postgres, apply the shim +
# all migrations, run every *.sql test (excluding the shim), then tear down.
# Requires a local Postgres 16 (initdb/pg_ctl/psql on PATH). Real environment,
# not mocks — this is the evidence for the RLS/ownership access matrix.
#
# In CI, point PGHOST/PGUSER/PGDATABASE at a real Postgres service instead and
# skip the cluster bootstrap by setting NOVA_DB_EXTERNAL=1.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
MIG="$ROOT/supabase/migrations"

if [ "${NOVA_DB_EXTERNAL:-0}" = "1" ]; then
  PSQL=(psql -v ON_ERROR_STOP=1)
else
  TMP="$(mktemp -d /tmp/novapg.XXXX)"; SOCK="$(mktemp -d /tmp/novasock.XXXX)"
  export PGDATA="$TMP/data"
  cleanup() { pg_ctl -D "$PGDATA" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$TMP" "$SOCK"; }
  trap cleanup EXIT
  initdb --auth=trust -U postgres >/dev/null 2>&1
  pg_ctl -D "$PGDATA" -l "$TMP/pg.log" -o "-k $SOCK -c listen_addresses=''" start >/dev/null 2>&1
  for i in $(seq 1 20); do psql -h "$SOCK" -U postgres -c 'select 1' >/dev/null 2>&1 && break; sleep 0.3; done
  createdb -h "$SOCK" -U postgres nova_test
  PSQL=(psql -h "$SOCK" -U postgres -d nova_test -v ON_ERROR_STOP=1)
fi

echo "→ applying local shim"
"${PSQL[@]}" -q -f "$HERE/00_local_shim.sql" >/dev/null
echo "→ applying migrations"
for f in "$MIG"/*.sql; do echo "   $(basename "$f")"; "${PSQL[@]}" -q -f "$f" >/dev/null; done
echo "→ running tests"
fail=0
for t in "$HERE"/[0-9]*_*.sql; do
  case "$t" in *00_local_shim.sql) continue;; esac
  echo "   $(basename "$t")"
  # A failed assertion RAISEs -> ERROR -> psql exits non-zero (ON_ERROR_STOP).
  out="$("${PSQL[@]}" -f "$t" 2>&1)" || fail=1
  echo "$out" | grep -E "PASS|FAIL|ERROR|ALL RLS" || true
done
[ "$fail" = 0 ] && echo "✅ DB/RLS tests passed" || { echo "❌ DB/RLS tests failed"; exit 1; }
