-- Bot lead capture, part 2 (ops-hub #12). Additive.
--   * gvs_bot_source_touch: when a guest opens the bot from Google Maps (/start *_google_maps),
--     only the hashed Telegram id and the whitelisted source are kept for 30 days. Not a lead.
--   * gvs_bot_capture_lead_v1: a later genuine request by that guest is attributed to google_maps
--     even if the serverless in-memory context was lost. Signature and behaviour otherwise unchanged.
-- Rollback: re-run 20261211150000_bot_lead_capture.sql function body;
--           drop function public.gvs_bot_note_source_v1(bigint,text); drop table public.gvs_bot_source_touch;

create table if not exists public.gvs_bot_source_touch (
  actor_hash text primary key check (actor_hash ~ '^[a-f0-9]{64}$'),
  source text not null check (source in ('google_maps')),
  touched_at timestamptz not null default now()
);
alter table public.gvs_bot_source_touch enable row level security;
revoke all on table public.gvs_bot_source_touch from public, anon, authenticated;

create or replace function public.gvs_bot_note_source_v1(p_actor bigint, p_source text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if auth.role() is distinct from 'service_role' then raise exception 'unauthorized'; end if;
  if p_actor is null or p_actor <= 0 or p_source is distinct from 'google_maps' then
    return jsonb_build_object('ok', false, 'code', 'invalid');
  end if;
  insert into public.gvs_bot_source_touch(actor_hash, source)
  values (encode(extensions.digest('gvs-bot-lead-v1:' || p_actor::text, 'sha256'), 'hex'), p_source)
  on conflict (actor_hash) do update set source = excluded.source, touched_at = now();
  return jsonb_build_object('ok', true);
end;
$function$;
revoke all on function public.gvs_bot_note_source_v1(bigint, text) from public, anon, authenticated;
grant execute on function public.gvs_bot_note_source_v1(bigint, text) to service_role;

create or replace function public.gvs_bot_capture_lead_v1(p_actor bigint, p_channel text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_hash text;
  v_lead uuid;
  v_maps boolean;
  v_service text;
  v_date text;
  v_guests int;
  v_lang text;
  v_msg text;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'unauthorized'; end if;
  if p_actor is null or p_actor <= 0 or p_channel not in ('telegram_bot','telegram_miniapp')
     or jsonb_typeof(p_payload) is distinct from 'object' then
    return jsonb_build_object('ok', false, 'code', 'invalid');
  end if;

  v_service := case when coalesce(p_payload->>'service','') ~ '^[a-z0-9_-]{1,40}$' then p_payload->>'service' end;
  v_date := case when coalesce(p_payload->>'travel_date','') ~ '^[0-9A-Za-z./ -]{1,20}$' then p_payload->>'travel_date' end;
  v_guests := case when coalesce(p_payload->>'guests','') ~ '^[0-9]{1,2}$' then (p_payload->>'guests')::int end;
  v_lang := case when coalesce(p_payload->>'lang','') ~ '^(ru|en|vi)$' then p_payload->>'lang' end;

  v_hash := encode(extensions.digest('gvs-bot-lead-v1:' || p_actor::text, 'sha256'), 'hex');
  v_maps := (p_payload->>'source') = 'google_maps'
    or exists (select 1 from public.gvs_bot_source_touch t
               where t.actor_hash = v_hash and t.source = 'google_maps' and t.touched_at > now() - interval '30 days');

  v_msg := left(concat_ws(' · ',
    case p_channel when 'telegram_bot' then 'Telegram bot request' else 'Telegram Mini App request' end,
    v_service, v_date, case when v_guests is not null then v_guests || ' pax' end,
    upper(v_lang)), 300);

  perform pg_advisory_xact_lock(hashtext('gvs_bot_lead:' || v_hash));

  select k.lead_id into v_lead
  from public.gvs_bot_lead_links k
  join public.leads l on l.id = k.lead_id
  where k.actor_hash = v_hash
    and k.created_at > now() - interval '30 days'
    and l.status in ('new','contacted','quoted','follow_up')
  order by k.created_at desc
  limit 1;

  if v_lead is not null then
    update public.leads set message = v_msg, updated_at = now() where id = v_lead;
    update public.gvs_bot_lead_links set updated_at = now() where actor_hash = v_hash and lead_id = v_lead;
    return jsonb_build_object('ok', true, 'deduped', true);
  end if;

  insert into public.leads(status, source, source_detail, utm_source, utm_medium, utm_campaign, message)
  values ('new', case when v_maps then 'google_maps' else 'telegram' end, p_channel,
          case when v_maps then 'google_maps' end,
          case when v_maps then 'organic' end,
          case when v_maps then 'gbp_profile' end,
          v_msg)
  returning id into v_lead;
  insert into public.gvs_bot_lead_links(actor_hash, lead_id, channel) values (v_hash, v_lead, p_channel);
  return jsonb_build_object('ok', true, 'deduped', false);
end;
$function$;
