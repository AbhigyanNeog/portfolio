-- Run once in a dedicated Supabase project, as postgres. No account is granted by default.
begin;
create schema if not exists portfolio_private;
revoke all on schema portfolio_private from public, anon, authenticated;
create table portfolio_private.owner (
  singleton boolean primary key default true check (singleton),
  uid uuid not null references auth.users(id) on delete cascade,
  email text not null
);
create table portfolio_private.revisions (
  version bigint generated always as identity primary key,
  saved_at timestamptz not null default now(),
  published boolean not null,
  content jsonb not null
);
create table portfolio_private.live (
  singleton boolean primary key default true check (singleton),
  content jsonb not null
);
alter table portfolio_private.owner enable row level security;
alter table portfolio_private.revisions enable row level security;
alter table portfolio_private.live enable row level security;
revoke all on all tables in schema portfolio_private from public,anon,authenticated;

create function portfolio_private.allowed() returns boolean language sql stable security definer
set search_path='' as $$
  select exists (
    select from portfolio_private.owner o
    join auth.users u on u.id=o.uid
    join auth.sessions s on s.user_id=u.id
    where o.uid=auth.uid() and lower(u.email)=o.email
      and u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until < now())
      and s.id::text=auth.jwt()->>'session_id'
      and (s.not_after is null or s.not_after > now())
  )
$$;

revoke all on function portfolio_private.allowed() from public, anon;
grant execute on function portfolio_private.allowed() to authenticated;

create function public.portfolio_read() returns jsonb language sql stable security definer
set search_path='' as $$ select content from portfolio_private.live where singleton $$;

create function public.portfolio_editor(requested bigint default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not portfolio_private.allowed() then raise insufficient_privilege using message='Owner access required'; end if;
  return jsonb_build_object(
    'version', coalesce((select max(version) from portfolio_private.revisions),0),
    'content', (select content from portfolio_private.revisions where requested is null or version=requested order by version desc limit 1),
    'history', coalesce((select jsonb_agg(r order by r.version desc) from
      (select version,saved_at,published from portfolio_private.revisions order by version desc limit 50) r),'[]'::jsonb)
  );
end $$;

create function public.portfolio_save(document jsonb, expected bigint, publish boolean)
returns bigint language plpgsql security definer set search_path='' as $$
declare
  v bigint;
  visible jsonb := document;
  k text;
  item jsonb;
begin
  if not portfolio_private.allowed() then raise insufficient_privilege using message='Owner access required'; end if;
  lock table portfolio_private.revisions in exclusive mode;
  if expected is distinct from (select coalesce(max(version),0) from portfolio_private.revisions)
    then raise exception 'Newer edits exist. Reload before saving.'; end if;
  if document is null or document->>'schema' is distinct from '1'
    or jsonb_typeof(document->'profile') is distinct from 'object'
    or octet_length(document::text)>1500000 or publish is null
    then raise exception 'Invalid content or document exceeds 1.5 MB'; end if;
  if publish and (coalesce(trim(document#>>'{profile,name}'),'')=''
      or coalesce(trim(document#>>'{profile,heading}'),'')=''
      or coalesce(document#>>'{profile,email}','') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
      or coalesce(document#>>'{profile,resume}','') !~ '^(https://|assets/|asset:)')
    then raise exception 'Check name, heading, contact email and résumé'; end if;
  foreach k in array array['projects','certificates','skills','experience'] loop
    if jsonb_typeof(document->k) is distinct from 'array' or jsonb_array_length(document->k)>300
      then raise exception 'Invalid collection %',k; end if;
    for item in select value from jsonb_array_elements(document->k) loop
      if coalesce(item->>'id','') !~ '^[a-z0-9-]{1,80}$' or
         (publish and coalesce(trim(item->>'title'),'')='') then raise exception 'Missing ID or title in %',k; end if;
      if publish and k='certificates' and (coalesce(trim(item->>'issuer'),'')='' or coalesce(trim(item->>'date'),'')='')
        then raise exception 'Certificate issuer and date required'; end if;
    end loop;
    if (select count(distinct value->>'id') from jsonb_array_elements(document->k)) <> jsonb_array_length(document->k)
      then raise exception 'Duplicate ID in %',k; end if;
    visible := jsonb_set(visible,array[k],coalesce((select jsonb_agg(value order by ordinality)
      from jsonb_array_elements(document->k) with ordinality where (value->>'hidden') is distinct from 'true'),'[]'::jsonb));
  end loop;
  insert into portfolio_private.revisions(content,published) values(document,publish) returning version into v;
  if publish then
    insert into portfolio_private.live(content) values(visible)
      on conflict(singleton) do update set content=excluded.content;
  end if;
  return v;
end $$;
revoke all on function public.portfolio_read(), public.portfolio_editor(bigint), public.portfolio_save(jsonb,bigint,boolean) from public,anon,authenticated;
grant execute on function public.portfolio_read() to anon,authenticated;
grant execute on function public.portfolio_editor(bigint), public.portfolio_save(jsonb,bigint,boolean) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('portfolio','portfolio',false,50000000,array['image/png','image/jpeg','image/webp','image/gif','image/avif','application/pdf','video/mp4','video/webm','audio/mpeg']);
create policy portfolio_insert on storage.objects for insert to authenticated with check (
 bucket_id='portfolio' and name ~ '^[0-9a-f-]{36}\.(png|jpg|webp|gif|avif|pdf|mp4|webm|mp3)$'
 and (select portfolio_private.allowed())
);
create policy portfolio_owner_read on storage.objects for select to authenticated using (
 bucket_id='portfolio' and (select portfolio_private.allowed())
);
create policy portfolio_public_read on storage.objects for select to anon,authenticated using (
 bucket_id='portfolio' and strpos((select public.portfolio_read())::text, to_jsonb('asset:'||name)::text)>0
);
-- Objects are immutable. New uploads get new names, preserving previous revisions.
notify pgrst,'reload schema';
commit;
