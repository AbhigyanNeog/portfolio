const topics = {
  'Internship Opportunity': 'internship inquiry',
  'Technical Collaboration': 'collaboration request',
  'General Inquiry': 'general inquiry'
};
const verifyURL = 'https://abhigyanneog.github.io/portfolio/verify/#';
const validAddress = s => s.length <= 254 && !s.includes('..') &&
  /^[a-z0-9_+%-][a-z0-9._+%-]{0,63}(?<!\.)@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,63}$/i.test(s);
const clean = v => typeof v === 'string' ? v.trim() : '';
const digest = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(s))), b=>b.toString(16).padStart(2,'0')).join('');
const headers = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type',
  'Access-Control-Allow-Methods':'OPTIONS,POST','Cache-Control':'no-store'};
const reply = (message,status=200) => Response.json({message},{status,headers});
const accepted = state => state === 'accepted';
const limited = () => reply('Too many requests or a recent duplicate. Please wait before retrying.',429);

export function handler(env, request, smtp) {
  const service = JSON.parse(env.SUPABASE_SECRET_KEYS || '{}').default || env.SUPABASE_SERVICE_ROLE_KEY;
  const publicKey = JSON.parse(env.SUPABASE_PUBLISHABLE_KEYS || '{}').default || env.SUPABASE_ANON_KEY;
  async function rpc(name,op,args,authorization) {

    const response = await request(env.SUPABASE_URL+'/rest/v1/rpc/portfolio_'+name,{
      method:'POST',headers:{'Content-Type':'application/json',
        apikey:authorization ? publicKey : service,
        ...(authorization ? {Authorization:authorization} : {})},
      body:JSON.stringify({op,args}),signal:AbortSignal.timeout(6000)
    });
    if (!response.ok) throw Error('Database request failed');
    return response.json();
  }
  const db = (op,args)=>rpc('contact',op,args);

  const user = clean(env.GMAIL_USER).toLowerCase();
  const pass = clean(env.GMAIL_APP_PASSWORD).replace(/\s/g,'');
  const transport = validAddress(user) && pass ? smtp.createTransport({
    host:'smtp.gmail.com', port:465, secure:true,
    auth:{user,pass}, tls:{minVersion:'TLSv1.2',servername:'smtp.gmail.com'},
    connectionTimeout:5000, greetingTimeout:5000, socketTimeout:8000,
    disableFileAccess:true, disableUrlAccess:true
  }) : null;

  // The database grants one send attempt per message and kind. SMTP has no
  // idempotency API, so don't retry if Gmail's final response was lost.
  async function mail(id,kind,to,subject,text) {
    let status='unconfigured', provider=null;
    if (transport) {
      const messageId='<portfolio.'+id+'.'+kind+'@'+user.split('@')[1]+'>';
      try {
        const result=await transport.sendMail({
          from:{name:'Abhigyan Neog',address:user}, to:[to], subject, text, messageId
        });
        if (result.accepted?.length===1) {
          provider=messageId;
          status='accepted';
        } else status='rejected';
      } catch (error) {
        // Never expose or log SMTP responses, credentials or inquiry content.
        if (error.code==='EAUTH') status='authentication failed';
        else if (Number.isInteger(error.responseCode)) status='failed (SMTP '+error.responseCode+')';
        else status='unknown';
      }
    }
    await db('result',{id,kind,status,provider});
    return status;
  }

  return async req=>{
    if (req.method==='OPTIONS') return new Response(null,{headers});
    if (req.method!=='POST') return reply('POST required.',405);
    if (new URL(req.url).searchParams.has('events')) return reply('Endpoint retired.',410);
    const limit=32000;
    if (+req.headers.get('content-length')>limit) return reply('Too large.',413);
    try {
      const raw=await req.text();
      if (raw.length>limit) return reply('Too large.',413);
      let data;
      try { data=JSON.parse(raw); } catch { return reply('Invalid request.',400); }
      if (data?.action==='verify') {
        if (!/^[a-f0-9]{64}$/.test(clean(data.token))) return reply('Invalid link.',400);
        const info=await db('verify',{proof:await digest(data.token)});
        if (info.error) return reply('This link has expired or was already used.',410);
        if (info.changed) return reply('Address confirmed. New inquiries will go to this mailbox.');
        const render=s=>s.replaceAll('{topic}',topics[info.topic]);
        const state=await mail(info.id,'thanks',info.email,render(info.subject),render(info.message));
        return reply(accepted(state)?'Email confirmed. Thank you for getting in touch.':
          'Email confirmed. Your inquiry is saved, but acknowledgement delivery is unconfirmed.');
      }
      const email=clean(data?.email).toLowerCase();
      if (!validAddress(email)) return reply('Enter a valid email address.',400);
      const token=(crypto.randomUUID()+crypto.randomUUID()).replaceAll('-','');
      const proof=await digest(token);
      const link=verifyURL+token;
      const footer='\n\nThis link expires in 24 hours. If you did not request this, ignore this email.';
      if (data.action==='recipient') {
        const auth=req.headers.get('authorization');
        if (!auth?.startsWith('Bearer ')) return reply('Sign in as the owner.',403);
        try { await rpc('inbox','count',{},auth); } catch { return reply('Owner session required.',403); }
        const id=crypto.randomUUID();
        const result=await db('recipient',{id,email,proof});
        if (result.error) return limited();
        const state=await mail(id,'recipient',email,'Confirm portfolio inbox notifications',
          'Confirm this address to receive private inquiries from Abhigyan Neog’s portfolio:\n'+link+footer);
        return accepted(state)?reply('Check the new mailbox and confirm the link.'):
          reply('Verification delivery unconfirmed. The current recipient is unchanged.',502);
      }
      const {id,topic}=data;
      const sender=clean(data.sender), body=clean(data.body);
      if (data.action!=='submit'||data.website||!Object.hasOwn(topics,topic)||typeof topic!=='string'||
          !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(clean(id))||
          !sender||sender.length>120||/[\x00-\x1f\x7f]/.test(sender)||!body||body.length>5000||body.includes('\0'))
        return reply('Check your name, inquiry type and message.',400);
      const ip=req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown';
      const source=await digest(service+ip);
      const record=await db('submit',{id,email,sender,body,topic,proof,source});
      if (record.error==='limit') return limited();
      if (record.error) return reply('Please refresh before submitting a different inquiry.',409);
      let state=record.status;
      if (!record.duplicate) {
        [state]=await Promise.all([
          mail(id,'verify',email,'Confirm your portfolio inquiry',
            'Please confirm the email address for your '+topics[topic]+' to Abhigyan Neog:\n'+link+footer),
          mail(id,'notification',record.recipient,'Portfolio · '+topic,
            'New inquiry. Sender details are unverified at submission. Check the inbox before replying.\n\nName: '+sender+
            '\nEmail: '+email+'\nType: '+topic+'\n\nVisitor message:\n'+body)
        ]);
      }
      return accepted(state)?reply('Inquiry saved. Check your inbox or spam folder and confirm your email within 24 hours.'):
        reply('Inquiry saved. Verification delivery is unconfirmed. Please use the direct email link if needed.',202);
    } catch { return reply('Unable to confirm the result. Please retry or use the direct email link.',503); }
  };
}
