(() => {
  'use strict';
  const {url,key} = window.PORTFOLIO_BACKEND;
  const configured = /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) && /^sb_publishable_[\w-]+$/.test(key);
  let session;
  async function request(path, body, method='POST', token, timeout=15000) {
    if (!configured) throw Error('Connect your Supabase project in admin/config.js first.');
    const headers = {apikey:key};
    if (token) headers.Authorization = 'Bearer '+token;
    if (body !== undefined) headers['Content-Type'] = body instanceof File ? body.type : 'application/json';
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),timeout);
    try {
      const res = await fetch(url+path,{method,headers,cache:'no-store',referrerPolicy:'no-referrer',
        body:body instanceof File ? body : JSON.stringify(body), signal:controller.signal});
      const raw = await res.text();
      let result;
      try { result = raw ? JSON.parse(raw) : null; } catch { throw Error('Invalid service response. Check project configuration.'); }
      if (!res.ok) throw Error(result?.msg || result?.message || result?.error_description || 'Request rejected ('+res.status+').');
      return result;
    } finally { clearTimeout(timer); }
  }
  const auth = (route,params,method,token)=>request('/auth/v1/'+route,params,method,token);
  async function bearer() {
    if (!session) throw Error('Please sign in again.');
    if (session.expires_at*1000 < Date.now()+60000) {
      session = await auth('token?grant_type=refresh_token',{refresh_token:session.refresh_token});
    }
    return session.access_token;
  }
  const rpc = async (name,params={}) => request('/rest/v1/rpc/portfolio_'+name,params,'POST',
    name==='read' ? undefined : await bearer(),name==='read'?5000:15000);
  const types = {'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/avif':'avif',
    'application/pdf':'pdf','video/mp4':'mp4','video/webm':'webm','audio/mpeg':'mp3'};
  async function upload(file) {
    const ext=types[file.type];
    if (!ext || !file.size || file.size>50000000) throw Error('Select a supported, nonempty file up to 50 MB.');
    const path=crypto.randomUUID()+'.'+ext;
    await request('/storage/v1/object/portfolio/'+path,file,'POST',await bearer(),120000);
    return 'asset:'+path;
  }
  async function resolve(document,editor=false) {
    const json=JSON.stringify(document);
    const paths=[...new Set(Array.from(json.matchAll(/"asset:([a-f0-9-]{36}\.[a-z0-9]+)"/g),m=>m[1]))];
    if (!paths.length) return document;
    const links=await request('/storage/v1/object/sign/portfolio',{expiresIn:3600,paths},'POST',editor?await bearer():undefined,8000);
    const signed=new Map();
    for (const link of links) {
      if (link.signedURL) signed.set('asset:'+link.path,url+'/storage/v1'+link.signedURL);
      else if (editor) throw Error('Missing upload. Replace '+link.path);
    }
    return JSON.parse(json,(_,v)=>signed.get(v) || v);
  }
  window.PortfolioAPI={configured,rpc,upload,resolve,types,
    async recipient(email) {
      return request('/functions/v1/contact',{action:'recipient',email},'POST',await bearer(),25000);
    },
    async login(email,password) { session=await auth('token?grant_type=password',{email,password}); },
    async logout() {
      const old=session;
      session=null;
      if (old) await auth('logout',undefined,'POST',old.access_token);
    },
    recover: email=>auth('recover',{email}),
    async setPassword(type,token_hash,password) {
      if (!['invite','recovery'].includes(type)) throw Error('Invalid link type.');
      session=await auth('verify',{type,token_hash});
      try {
        await rpc('editor');
        await auth('user',{password},'PUT',await bearer());
      } finally { await this.logout(); }
    }
  };
})();
