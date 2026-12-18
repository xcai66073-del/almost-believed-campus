-- Run the whole script in the project SQL Editor. Safe to rerun.
begin;
create schema if not exists campus_ad;
revoke all on schema campus_ad from public, anon, authenticated;
-- Execute using the Supabase SQL Editor as project owner. Never grant browser roles access.
create table if not exists campus_ad.sessions (
 id uuid primary key, token_hash text not null, campaign text not null,
 received_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 data jsonb not null, window_start timestamptz not null default now(), writes int not null default 0
);
alter table campus_ad.sessions enable row level security;
revoke all on campus_ad.sessions from public, anon, authenticated;
create table if not exists campus_ad.collection_limits (minute timestamptz primary key, count int not null);
alter table campus_ad.collection_limits enable row level security;
revoke all on campus_ad.collection_limits from public, anon, authenticated;
create or replace function public.campus_record_session(p_id uuid,p_hash text,p_campaign text,p_data jsonb)
returns void language plpgsql security definer set search_path=pg_catalog, campus_ad, pg_temp as $$
declare old campus_ad.sessions; total int; k text;
begin
 insert into collection_limits values(date_trunc('minute',now()),1)
 on conflict(minute) do update set count=collection_limits.count+1 returning count into total;
 if total>600 then raise exception 'rate_global'; end if;
 -- Serialize creation and writes to the same UUID; token hash binds the anonymous session.
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 select * into old from sessions where id=p_id for update;
 if found then
  if old.token_hash<>p_hash or old.campaign<>p_campaign then raise exception 'forbidden'; end if;
  if old.window_start>now()-interval '1 minute' and old.writes>=100 then raise exception 'rate_session'; end if;
  if (p_data->>'revision')::int <= (old.data->>'revision')::int then
   if old.data=p_data then return; end if;
   raise exception 'revision_conflict';
  end if;
  foreach k in array array['intern','ticket'] loop
   if old.data->k->>'first' is not null and old.data->k->>'first' is distinct from p_data->k->>'first' then raise exception 'first_locked'; end if;
   if (old.data->k->>'entered')::boolean and not (p_data->k->>'entered')::boolean then raise exception 'entered_locked'; end if;
   if (old.data->k->>'done')::boolean and (old.data->k is distinct from p_data->k) then raise exception 'final_locked'; end if;
  end loop;
  if (old.data->>'ending')::boolean and not (p_data->>'ending')::boolean then raise exception 'ending_locked'; end if;
  p_data=jsonb_set(p_data,'{started}',old.data->'started');
  update sessions set data=p_data,updated_at=now(),writes=case when old.window_start<now()-interval '1 minute' then 1 else old.writes+1 end,window_start=case when old.window_start<now()-interval '1 minute' then now() else old.window_start end where id=p_id;
 else insert into sessions(id,token_hash,campaign,data,writes)values(p_id,p_hash,p_campaign,p_data,1); end if;
end $$;
revoke all on function public.campus_record_session(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.campus_record_session(uuid,text,text,jsonb) to service_role;
-- collection_limits contains only aggregate minute counts; periodically remove old rows.

create index if not exists sessions_campaign_idx on campus_ad.sessions(campaign);
create or replace view campus_ad.results as
select campaign, id as session_id, (data->>'started')::timestamptz as started_at,
 received_at, updated_at,
 (data#>>'{intern,entered}')::boolean as intern_entered,
 data#>>'{intern,first}' as intern_first,
 (data#>>'{intern,risk}')::boolean as intern_risk,
 (data#>>'{intern,done}')::boolean as intern_done,
 (data#>>'{ticket,entered}')::boolean as ticket_entered,
 data#>>'{ticket,first}' as ticket_first,
 (data#>>'{ticket,risk}')::boolean as ticket_risk,
 (data#>>'{ticket,done}')::boolean as ticket_done,
 (data->>'ending')::boolean as reached_ending,
 data->>'answer' as answer, (data->>'rating')::int as rating,
 ((data->>'answer') is not null or (data->>'rating') is not null) as gave_feedback
from campus_ad.sessions;
revoke all on campus_ad.results from public, anon, authenticated;
commit;
