-- Disposable CI schema only. Do not deploy this file on Supabase.
BEGIN;
CREATE ROLE gvs_quota_broker NOLOGIN NOSUPERUSER NOBYPASSRLS;
CREATE SCHEMA gvs_ai_private;
REVOKE ALL ON SCHEMA gvs_ai_private FROM PUBLIC,anon,authenticated;
CREATE TABLE gvs_ai_private.quota_state(id boolean PRIMARY KEY CHECK(id),day_utc date NOT NULL,month_utc date NOT NULL,day_calls integer NOT NULL,month_calls integer NOT NULL);
INSERT INTO gvs_ai_private.quota_state VALUES(true,(now() AT TIME ZONE 'UTC')::date,date_trunc('month',now() AT TIME ZONE 'UTC')::date,0,0);
CREATE TABLE gvs_ai_private.paid_updates(update_id bigint PRIMARY KEY,reserved_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE gvs_ai_private.wa_paid_updates(event_digest text PRIMARY KEY CHECK(event_digest ~ '^[0-9a-f]{64}$'),reserved_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE gvs_ai_private.quota_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE gvs_ai_private.paid_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE gvs_ai_private.wa_paid_updates ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA gvs_ai_private TO gvs_quota_broker;
GRANT SELECT,UPDATE ON gvs_ai_private.quota_state TO gvs_quota_broker;
GRANT SELECT,INSERT,DELETE ON gvs_ai_private.paid_updates,gvs_ai_private.wa_paid_updates TO gvs_quota_broker;
CREATE POLICY quota_read ON gvs_ai_private.quota_state FOR SELECT TO gvs_quota_broker USING(id);
CREATE POLICY quota_update ON gvs_ai_private.quota_state FOR UPDATE TO gvs_quota_broker USING(id) WITH CHECK(id);
CREATE POLICY ledger_tg ON gvs_ai_private.paid_updates FOR ALL TO gvs_quota_broker USING(true) WITH CHECK(true);
CREATE POLICY ledger_wa ON gvs_ai_private.wa_paid_updates FOR ALL TO gvs_quota_broker USING(true) WITH CHECK(true);
-- Existing Telegram algorithm as inspected in production; same row lock and limits.
CREATE FUNCTION public.gvs_ai_reserve_quota(p_update_id bigint) RETURNS boolean LANGUAGE plpgsql SET search_path TO '' AS $function$
declare
 d date := (now() at time zone 'UTC')::date;
 m date := date_trunc('month',now() at time zone 'UTC')::date;
 s gvs_ai_private.quota_state%rowtype;
 dc integer;
 mc integer;
begin
 if p_update_id is null or p_update_id < 0 then return false; end if;
 select * into s from gvs_ai_private.quota_state where id = true for update;
 if not found then return false; end if;
 if d < s.day_utc or m < s.month_utc then return false; end if;
 dc := case when s.day_utc = d then s.day_calls else 0 end;
 mc := case when s.month_utc = m then s.month_calls else 0 end;
 delete from gvs_ai_private.paid_updates where reserved_at < now() - interval '48 hours';
 if dc >= 30 or mc >= 300 then return false; end if;
 insert into gvs_ai_private.paid_updates(update_id) values(p_update_id) on conflict do nothing;
 if not found then return false; end if;
 update gvs_ai_private.quota_state set day_utc=d,month_utc=m,day_calls=dc+1,month_calls=mc+1 where id=true;
 return true;
end;
$function$;
-- WA candidate: only a verified server-side broker may supply a digest. No fake Telegram IDs.
CREATE FUNCTION public.gvs_ai_reserve_wa_quota(p_event_digest text) RETURNS boolean LANGUAGE plpgsql SET search_path TO '' AS $function$
declare
 d date := (now() at time zone 'UTC')::date;
 m date := date_trunc('month',now() at time zone 'UTC')::date;
 s gvs_ai_private.quota_state%rowtype;
 dc integer;
 mc integer;
begin
 if p_event_digest is null or p_event_digest !~ '^[0-9a-f]{64}$' then return false; end if;
 select * into s from gvs_ai_private.quota_state where id = true for update;
 if not found then return false; end if;
 if d < s.day_utc or m < s.month_utc then return false; end if;
 dc := case when s.day_utc = d then s.day_calls else 0 end;
 mc := case when s.month_utc = m then s.month_calls else 0 end;
 if dc >= 30 or mc >= 300 then return false; end if;
 delete from gvs_ai_private.wa_paid_updates where reserved_at < now() - interval '48 hours';
 insert into gvs_ai_private.wa_paid_updates(event_digest) values(p_event_digest) on conflict do nothing;
 if not found then return false; end if;
 update gvs_ai_private.quota_state set day_utc=d,month_utc=m,day_calls=dc+1,month_calls=mc+1 where id=true;
 return true;
end;
$function$;
REVOKE ALL ON FUNCTION public.gvs_ai_reserve_quota(bigint),public.gvs_ai_reserve_wa_quota(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gvs_ai_reserve_quota(bigint),public.gvs_ai_reserve_wa_quota(text) TO gvs_quota_broker;
COMMIT;
