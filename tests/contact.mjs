import assert from 'node:assert/strict';
import {handler} from '../supabase/functions/contact/handler.js';

const env={SUPABASE_URL:'https://example.test',RESEND_API_KEY:'test-only',CONTACT_FROM:'noreply@example.test'};
const sent=[], results=[];
let proof, fail=false;
async function mock(url,init) {
  const data=JSON.parse(init.body);
  if(url==='https://api.resend.com/emails'){
    assert.ok(init.headers['Idempotency-Key']);
    sent.push(data);
    return fail?new Response('',{status:429}):Response.json({id:crypto.randomUUID()});
  }
  if (url.endsWith('portfolio_inbox')) return new Response('{}',{status:init.headers.Authorization==='Bearer owner'?200:403});
  const {op,args}=data;
  switch(op){
    case 'submit':
      proof=args.proof;
      return Response.json({recipient:'owner@example.org'});
    case 'result':results.push(args);break;
    case 'verify':
      assert.equal(args.proof,proof);
      return Response.json({...input,subject:'Thanks for your {topic}',message:'Received your {topic}.'});
    case 'recipient':break;
    default: throw Error(op);
  }
  return Response.json({});
}
const serve=handler(env,mock,()=>{throw Error('bad signature')});
const post=(data,auth='',suffix='')=>serve(new Request('https://example.test/contact'+suffix,{
  method:'POST',body:JSON.stringify(data),headers:{authorization:auth}}));
const input={action:'submit',id:crypto.randomUUID(),topic:'Technical Collaboration',sender:'<b>Visitor</b>',body:'A project',email:'me@example.org'};
assert.equal((await post({...input,email:'invalid'})).status,400);
assert.equal((await post({...input,website:'spam'})).status,400);
assert.equal(sent.length,0);
assert.equal((await post(input)).status,200);
assert.equal(sent.length,2);
assert.equal(sent[1].to[0],'owner@example.org');
assert.ok(sent[1].text.includes(input.body)&&!sent[1].html);
const token=sent[0].text.match(/#([a-f0-9]{64})/)[1];
assert.equal((await post({action:'verify',token})).status,200);
assert.equal(sent[2].subject,'Thanks for your collaboration request');
assert.equal(sent[2].to[0],input.email);
const change={action:'recipient',email:'new@example.org'};
assert.equal((await post(change,'Bearer outsider')).status,403);
assert.equal((await post(change,'Bearer owner')).status,200);
assert.equal(sent[3].to[0],change.email);
assert.equal((await post({},'','?events')).status,401);
fail=true;
assert.equal((await post({...input,id:crypto.randomUUID()})).status,202);
assert.equal(results.at(-1).status,'failed (HTTP 429)');
delete env.RESEND_API_KEY;
assert.equal((await post({...input,id:crypto.randomUUID()})).status,202);
assert.equal(results.at(-1).status,'unconfigured');
console.log('Contact handler passed with mocked RPC and mail transport');
