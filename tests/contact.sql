-- Run as postgres against the configured project. No outgoing requests or durable changes.
begin;
do $$
declare
 a jsonb:=jsonb_build_object('id',gen_random_uuid(),'email','test@example.org','sender','Test','topic','General Inquiry','body',gen_random_uuid(),'proof','sample','source','test');
 first_addr text; before_count int; owner_id uuid; sid uuid; result jsonb;
begin
 assert not has_function_privilege('anon','public.portfolio_inbox(text,jsonb)','execute');
 assert not has_function_privilege('authenticated','public.portfolio_contact(text,jsonb)','execute');
 assert not has_table_privilege('anon','portfolio_private.inquiries','select');
 begin
   perform public.portfolio_inbox('list');
   raise exception 'Access granted without owner';
 exception when raise_exception then
   assert sqlerrm='Admin access required';
 end;
 select uid,email into owner_id,first_addr from portfolio_private.owner;
 select id into sid from auth.sessions where user_id=owner_id and (not_after is null or not_after>now()) limit 1;
 if sid is null then raise exception 'Sign into the test dashboard first'; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'session_id',sid)::text,true);
 before_count:=(public.portfolio_inbox('count')->>'unread')::int;
 assert public.portfolio_contact('submit',a)->>'recipient'=first_addr;
 assert public.portfolio_contact('submit',a)->>'duplicate'='true';
 assert public.portfolio_contact('submit',a||jsonb_build_object('id',gen_random_uuid()))->>'error'='limit';
 result:=public.portfolio_inbox('list',jsonb_build_object('search',a->>'body','topic','General Inquiry'));
 assert (result->>'unread')::int=before_count+1 and result#>>'{items,0,id}'=a->>'id';
 assert (public.portfolio_inbox('state',a||'{"state":"read"}')->>'unread')::int=before_count;
 perform public.portfolio_inbox('state',a||'{"state":"unread"}');
 perform public.portfolio_inbox('state',a||'{"state":"resolved"}');
 perform public.portfolio_inbox('template','{"subject":"Acknowledged","message":"Thanks"}');
 assert public.portfolio_contact('verify',a)->>'subject'='Acknowledged';
 assert public.portfolio_contact('verify',a)->>'error'='expired';
 perform public.portfolio_contact('result',a||'{"kind":"thanks","status":"accepted","provider":"test-id"}');
 perform public.portfolio_contact('event','{"provider":"test-id","status":"bounced"}');
 assert (select status='bounced' from portfolio_private.contact_mail where provider_id='test-id');
 perform public.portfolio_contact('recipient',a||'{"proof":"next"}');
 assert (select recipient=first_addr from portfolio_private.contact_settings);
 assert public.portfolio_contact('verify','{"proof":"next"}')->>'changed'='true';
 assert (select recipient='test@example.org' from portfolio_private.contact_settings);
end $$;
select 'passed' as result;
rollback;
