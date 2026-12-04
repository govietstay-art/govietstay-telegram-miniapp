-- Review before applying to the authorized existing Supabase project. No raw chat storage.
begin;
create table if not exists public.gvs_learning_events (
 id bigint generated always as identity primary key,
 created_at timestamptz not null default now(),
 v smallint not null check (v=1),
 language text not null check (language in ('ru','en','vi','other')),
 topic text not null check (topic in ('bana','cham','hoian','hue','airport','visa','phuquoc','cruise','combo','price','booking','policy','medicine','contact','transport','money','esim','hotel','other')),
 kind text not null check (kind in ('command','negative_feedback','positive_feedback','customer_information','followup','question','statement')),
 outcome text not null check (outcome in ('delivery_failed','unanswered','followup_processed','answer_attempted','greeting','other')),
 priority text not null check (priority in ('review','verify','reinforce','observe'))
);
alter table public.gvs_learning_events enable row level security;
revoke all on public.gvs_learning_events from public,anon,authenticated;
grant insert on public.gvs_learning_events to service_role;
grant usage on sequence public.gvs_learning_events_id_seq to service_role;
create index if not exists gvs_learning_events_created_idx on public.gvs_learning_events(created_at);
commit;
-- Authorized reviewer: aggregate counts, not transcripts.
-- select topic,kind,outcome,priority,count(*) from public.gvs_learning_events
-- where created_at>=now()-interval '7 days' group by 1,2,3,4 order by count(*) desc;
-- Retention: delete events older than 30 days using a separately approved scheduled job.
