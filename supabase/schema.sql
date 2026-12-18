-- Execute using the Supabase SQL Editor as project owner. Never grant browser roles access.
create table public.sessions (
 id uuid primary key, token_hash text not null, campaign text not null,
 received_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 data jsonb not null, window_start timestamptz not null default now(), writes int not null default 0
);
alter table public.sessions enable row level security;
revoke all on public.sessions from anon, authenticated;
create table public.collection_limits (minute timestamptz primary key, count int not null);
alter table public.collection_limits enable row level security;
revoke all on public.collection_limits from anon, authenticated;
create or replace function public.record_session(p_id uuid,p_hash text,p_campaign text,p_data jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare old public.sessions; total int; k text;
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
  if (p_data->>'revision')::int <= (old.data->>'revision')::int then return; end if;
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
revoke all on function public.record_session(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.record_session(uuid,text,text,jsonb) to service_role;
-- collection_limits contains only aggregate minute counts; periodically remove old rows.
