-- Requires admin/setup.sql. No contact data is part of a public CMS snapshot.
create table portfolio_private.inquiries (
 id uuid primary key, created timestamptz not null default now(),
 sender text not null, email text not null, topic text not null, body text not null,
 state text not null default 'unread' check(state in ('unread','read','resolved')),
 source text, proof text unique, confirmed timestamptz
);
create index inquiries_recent on portfolio_private.inquiries(created desc);
create table portfolio_private.contact_settings (
 singleton boolean primary key default true check(singleton),
 recipient text not null, pending text, proof text, requested timestamptz, challenge uuid,
 subject text not null default 'Thank you for your {topic}',
 message text not null default E'Thank you for contacting Abhigyan Neog. Your {topic} has been received and your email address is confirmed.\n\nThis is an automatic acknowledgement. Any personal response will follow separately.'
);
insert into portfolio_private.contact_settings(recipient)
 select o.email from portfolio_private.owner o join auth.users u on o.uid=u.id
 where lower(u.email)=o.email and u.email_confirmed_at is not null;
create table portfolio_private.contact_mail (
 ref uuid, kind text, status text not null default 'pending', provider_id text unique,
 primary key(ref,kind)
);
alter table portfolio_private.inquiries enable row level security;
alter table portfolio_private.contact_settings enable row level security;
alter table portfolio_private.contact_mail enable row level security;
revoke all on portfolio_private.inquiries,portfolio_private.contact_settings,portfolio_private.contact_mail from public,anon,authenticated;

create function public.portfolio_inbox(op text, args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='portfolio_private','pg_temp' as $$
declare n integer; items jsonb; prefs jsonb;
begin
 if not portfolio_private.allowed() then raise exception 'Admin access required'; end if;
 if op='state' then
   update inquiries set state=args->>'state' where id=(args->>'id')::uuid;
   if not found then raise exception 'Message not found'; end if;
 elsif op='template' then
   if coalesce(length(trim(args->>'subject')),0) not between 1 and 140 or
      args->>'subject' ~ '[[:cntrl:]]' or coalesce(length(trim(args->>'message')),0) not between 1 and 3000
   then raise exception 'Check subject and message length'; end if;
   update contact_settings set subject=args->>'subject',message=args->>'message' where singleton;
 elsif op='cancel' then
   update contact_settings set pending=null,proof=null,challenge=null where singleton;
 elsif op not in ('count','list') then raise exception 'Unknown inbox operation';
 end if;
 select count(*) into n from inquiries where state='unread';
 if op<>'list' then return jsonb_build_object('unread',n); end if;
 select jsonb_build_object('recipient',recipient,'pending',pending,'subject',subject,'message',message,
   'delivery',(select status from contact_mail where ref=challenge and kind='recipient')) into prefs from contact_settings;
 select jsonb_agg(to_jsonb(t)) into items from (
   select id,created,sender,email,topic,body,state,confirmed,
   (select jsonb_object_agg(kind,status) from contact_mail where ref=i.id) mail
   from inquiries i where (coalesce(args->>'topic','')='' or topic=args->>'topic')
   and strpos(lower(concat_ws(' ',sender,email,body)),lower(coalesce(args->>'search','')))>0
   order by created desc,id limit 21 offset greatest(0,(args->>'offset')::integer)
 ) t;
 return jsonb_build_object('unread',n,'settings',prefs,'items',coalesce(items,'[]'));
end $$;
revoke all on function public.portfolio_inbox(text,jsonb) from public,anon;
grant execute on function public.portfolio_inbox(text,jsonb) to authenticated;

-- The Edge Function alone can submit, redeem a proof or record provider events.
create function public.portfolio_contact(op text, args jsonb) returns jsonb
language plpgsql security definer set search_path='portfolio_private','pg_temp' as $$
declare
 cfg contact_settings%rowtype; item inquiries%rowtype;
 k uuid := (args->>'id')::uuid; addr text:=args->>'email';
begin
 if op='result' then
   update contact_mail set status=args->>'status',provider_id=args->>'provider'
    where ref=k and kind=args->>'kind' and status='pending';
   return '{}';
 elsif op='event' then
   update contact_mail set status=case when status in ('failed','bounced','suppressed','complained') then status else args->>'status' end
    where provider_id=args->>'provider';
   return jsonb_build_object('matched',found);
 end if;
 -- Serialize short DB operations, including rate checks. Never hold locks during email I/O.
 select * into strict cfg from contact_settings where singleton for update;
 if op='submit' then
   select * into item from inquiries where id=k;
   if found then
     if (item.email,item.sender,item.topic,item.body) is distinct from
        (addr,args->>'sender',args->>'topic',args->>'body') then return '{"error":"conflict"}'; end if;
     return jsonb_build_object('duplicate',true,'status',(select status from contact_mail where ref=k and kind='verify'));
   end if;
   if (select count(*) from inquiries where created>now()-interval '1 hour')>=40
     or (select count(*) from inquiries where created>now()-interval '1 hour' and source=args->>'source')>=6
     or (select count(*) from inquiries where created>now()-interval '1 hour' and email=addr)>=3
     or exists(select from inquiries where created>now()-interval '5 minutes' and email=addr and body=args->>'body')
   then return '{"error":"limit"}'; end if;
   update inquiries set source=null,proof=null where created<now()-interval '1 day' and source is not null;
   insert into inquiries(id,sender,email,topic,body,source,proof)
    values(k,args->>'sender',addr,args->>'topic',args->>'body',args->>'source',args->>'proof');
   insert into contact_mail(ref,kind) values(k,'verify'),(k,'notification');
   return jsonb_build_object('recipient',cfg.recipient);
 elsif op='recipient' then
   if cfg.requested>now()-interval '1 minute' then return '{"error":"limit"}'; end if;
   update contact_settings set pending=addr,proof=args->>'proof',challenge=k,requested=now() where singleton;
   insert into contact_mail(ref,kind) values(k,'recipient');
   return '{}';
 elsif op='verify' then
   if cfg.proof=args->>'proof' and cfg.requested>now()-interval '1 day' then
     update contact_settings set recipient=pending,pending=null,proof=null,challenge=null where singleton;
     return '{"changed":true}';
   end if;
   update inquiries set confirmed=now(),proof=null where proof=args->>'proof'
    and created>now()-interval '1 day' and confirmed is null returning * into item;
   if not found then return '{"error":"expired"}'; end if;
   insert into contact_mail(ref,kind) values(item.id,'thanks');
   return jsonb_build_object('id',item.id,'email',item.email,'topic',item.topic,'subject',cfg.subject,'message',cfg.message);
 end if;
 raise exception 'Unknown operation';
end $$;
revoke all on function public.portfolio_contact(text,jsonb) from public,anon,authenticated;
grant execute on function public.portfolio_contact(text,jsonb) to service_role;
