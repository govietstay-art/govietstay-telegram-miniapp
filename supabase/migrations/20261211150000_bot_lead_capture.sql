-- Telegram Bot / Mini App lead capture (ops-hub #12, approved by David 2026-12-11).
-- Reuses the canonical public.leads table; no new lead store. Additive only.
--   * A lead is written only on a genuine consultation request: the bot's request summary
--     (buildLeadAnswer) or a Mini App "ask the team / request booking" tap. Never on /start.
--   * No raw chat, name, username or phone is stored. The Telegram user id is kept only as a
--     salted SHA-256 hash in gvs_bot_lead_links, used for de-duplication.
--   * Dedupe: one open lead (new/contacted/quoted/follow_up) per Telegram user per 30 days;
--     a repeat request updates that lead's summary instead of creating another.
--   * service_role only (called by Edge Function gvs-bot-lead, Vercel OIDC of the bot project).
-- Rollback: drop function public.gvs_bot_capture_lead_v1(bigint,text,jsonb);
--           drop table public.gvs_bot_lead_links; (created leads stay; they are ordinary leads)

create table if not exists public.gvs_bot_lead_links (
  actor_hash text not null check (actor_hash ~ '^[a-f0-9]{64}$'),
  lead_id uuid not null references public.leads(id) on delete cascade,
  channel text not null check (channel in ('telegram_bot','telegram_miniapp')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (actor_hash, lead_id)
);
create index if not exists gvs_bot_lead_links_actor_created_idx
  on public.gvs_bot_lead_links (actor_hash, created_at desc);
alter table public.gvs_bot_lead_links enable row level security;
revoke all on table public.gvs_bot_lead_links from public, anon, authenticated;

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
  v_maps := (p_payload->>'source') = 'google_maps';

  v_msg := left(concat_ws(' · ',
    case p_channel when 'telegram_bot' then 'Telegram bot request' else 'Telegram Mini App request' end,
    v_service, v_date, case when v_guests is not null then v_guests || ' pax' end,
    upper(v_lang)), 300);

  v_hash := encode(extensions.digest('gvs-bot-lead-v1:' || p_actor::text, 'sha256'), 'hex');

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

revoke all on function public.gvs_bot_capture_lead_v1(bigint, text, jsonb) from public, anon, authenticated;
grant execute on function public.gvs_bot_capture_lead_v1(bigint, text, jsonb) to service_role;
