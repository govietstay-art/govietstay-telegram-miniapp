#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$0")/.."
command -v docker >/dev/null || { echo 'BLOCKED: Docker unavailable'; exit 2; }
image=postgres:17.6
docker image inspect "$image" >/dev/null
name="gvs-wa-pg-accept-$$-$RANDOM"
work=$(mktemp -d)
container=''
cleanup(){
  local result=$?
  trap - EXIT
  if [[ -n "$container" ]]; then
    docker stop --time 5 "$container" >/dev/null 2>&1 || result=1
    docker rm -v "$container" >/dev/null 2>&1 || result=1
  fi
  # The socket directory may be owned by the postgres UID in this disposable runner.
  if [[ "$work" == /tmp/tmp.* && -d "$work" ]]; then
    sudo rm -rf -- "$work" || result=1
  else
    echo 'Refused cleanup of unexpected path' >&2
    result=1
  fi
  exit "$result"
}
trap cleanup EXIT
mkdir -m 0777 "$work/socket"
container=$(docker run --pull=never --detach --name "$name" --network none --mount "type=bind,source=$work/socket,target=/var/run/postgresql" --env POSTGRES_HOST_AUTH_METHOD=trust --env POSTGRES_DB=gvs_wa_acceptance "$image")
psql_local(){ docker exec -i "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d gvs_wa_acceptance "$@"; }
ready=0
for i in $(seq 1 45); do if psql_local -Atqc 'SELECT 1' >/dev/null 2>&1; then ready=1; break; fi; sleep 1; done
[[ $ready == 1 ]]
[[ $(psql_local -Atqc 'SELECT current_database()') == gvs_wa_acceptance ]]
psql_local -qc 'CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE gvs_wa_worker LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;'
psql_local -q < sql/schema-review.sql
expect_denied(){ if psql_local -qc "$1" >"$work/denied" 2>&1; then echo "FAIL: forbidden operation accepted" >&2; exit 1; fi; grep -Eiq 'permission denied|row-level security' "$work/denied" || { cat "$work/denied" >&2; exit 1; }; }
expect_denied 'SET ROLE anon; SELECT state FROM gvs_wa_sandbox.state;'
expect_denied 'SET ROLE authenticated; SELECT state FROM gvs_wa_sandbox.state;'
expect_denied "SET ROLE gvs_wa_worker; INSERT INTO gvs_wa_sandbox.state VALUES(2,'{}');"
expect_denied 'SET ROLE gvs_wa_worker; DELETE FROM gvs_wa_sandbox.state;'
[[ $(psql_local -Atqc "SELECT relrowsecurity FROM pg_class WHERE oid='gvs_wa_sandbox.state'::regclass") == t ]]
[[ $(psql_local -Atqc "SET ROLE gvs_wa_worker; SELECT state->>'enabled' FROM gvs_wa_sandbox.state WHERE id=1") == false ]]
psql_local -qc "SET ROLE gvs_wa_worker; BEGIN; UPDATE gvs_wa_sandbox.state SET state=jsonb_set(state,'{enabled}','true'); ROLLBACK;"
[[ $(psql_local -Atqc "SELECT state->>'enabled' FROM gvs_wa_sandbox.state") == false ]]
echo 'PASS: isolated schema, role grants, RLS enabled, rollback'
pids=()
for i in $(seq 1 8); do
  psql_local -q >"$work/worker-$i" 2>&1 <<'SQL' &
SET ROLE gvs_wa_worker;
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='5s';
SELECT state FROM gvs_wa_sandbox.state WHERE id=1 FOR UPDATE;
UPDATE gvs_wa_sandbox.state SET state=jsonb_set(state,'{test_counter}',to_jsonb(COALESCE((state->>'test_counter')::int,0)+1));
COMMIT;
SQL
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid" || { cat "$work"/worker-* >&2; exit 1; }; done
[[ $(psql_local -Atqc "SELECT state->>'test_counter' FROM gvs_wa_sandbox.state") == 8 ]]
echo 'PASS: eight concurrent real PostgreSQL transactions; no lost increments'
psql_local -qc "SET ROLE gvs_wa_worker; UPDATE gvs_wa_sandbox.state SET state=state-'test_counter';"
[[ $(psql_local -Atqc "SELECT (state->>'enabled'='false' AND NOT (state ? 'test_counter')) FROM gvs_wa_sandbox.state") == t ]]
echo 'PASS: persistent state, clean disabled state'
echo 'SQL acceptance passed.'
if [[ "${GVS_WA_NODE_CI:-}" == 1 ]]; then
  GVS_TEST_SOCKET="$work/socket" node --test acceptance/node-postgres.test.mjs
  psql_local -q < sql/shared-quota-fixture.sql
  GVS_TEST_SOCKET="$work/socket" node --test acceptance/shared-quota.test.mjs
  GVS_TEST_SOCKET="$work/socket" node --test acceptance/wa-e2e-fixture.test.mjs
  node --test tests/ai-first-core.test.mjs acceptance/wa-ai-first-shadow.test.mjs acceptance/preview-smoke.test.mjs acceptance/db-staging-probe.test.mjs
fi
