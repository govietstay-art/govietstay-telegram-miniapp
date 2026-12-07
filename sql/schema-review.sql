-- REVIEW ONLY. Do not run on existing Production. Dedicated sandbox database/branch.
BEGIN;
CREATE SCHEMA gvs_wa_sandbox;
REVOKE ALL ON SCHEMA gvs_wa_sandbox FROM PUBLIC, anon, authenticated;
CREATE TABLE gvs_wa_sandbox.state(id integer PRIMARY KEY CHECK(id=1),state jsonb NOT NULL CHECK(jsonb_typeof(state)='object'));
INSERT INTO gvs_wa_sandbox.state VALUES(1,'{"enabled":false,"peers":{},"seen":{},"daily":{},"monthly":{}}');
ALTER TABLE gvs_wa_sandbox.state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gvs_wa_sandbox.state FROM PUBLIC, anon, authenticated;
-- Provision dedicated LOGIN role gvs_wa_worker separately via secure admin workflow; do not use postgres/service_role.
GRANT USAGE ON SCHEMA gvs_wa_sandbox TO gvs_wa_worker;
GRANT SELECT, UPDATE ON gvs_wa_sandbox.state TO gvs_wa_worker;
CREATE POLICY worker_select ON gvs_wa_sandbox.state FOR SELECT TO gvs_wa_worker USING(id=1);
CREATE POLICY worker_update ON gvs_wa_sandbox.state FOR UPDATE TO gvs_wa_worker USING(id=1) WITH CHECK(id=1);
COMMIT;
