// Editable values are data only. Original project widgets stay in the local templates.
(() => {
  'use strict';
  const one=(s,d=document)=>d.querySelector(s);
  const all=(s,d=document)=>[...d.querySelectorAll(s)];
  const str=node=>node?.textContent.trim().replace(/\s+/g,' ') || '';
  const read=(s,d)=>str(one(s,d));
  const put=(s,v,d)=>{const node=one(s,d); if(node && str(node)!==v) node.textContent=v||'';};
  const lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const num=n=>String(n).padStart(2,'0');
  const el=(tag,cls,text)=>{
    const item=document.createElement(tag);
    item.className=cls;
    if(text!=null)item.textContent=text;
    return item;
  };
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function validUrl(value,asset=false) {
    if (!value) return true;
    if (typeof value!=='string' || /[\x00-\x1f<>"\\]/.test(value)) return false;
    if (asset && (/^asset:[a-f0-9-]{36}\.(png|jpg|webp|avif|gif|pdf|mp4|webm|mp3)$/.test(value)
      || /^(assets|videos)\//.test(value) && !value.includes('..'))) return true;
    try {const u=new URL(value);return u.protocol==='https:' && !u.username && !u.password;} catch {return false;}
  }
  function validate(data,publish) {
    if(data?.schema!==1) throw Error('Unsupported content version.');
    const p=data.profile;
    if(!p || Object.values(p).some(v=>typeof v!=='string'))throw Error('Profile values must be text.');
    if (!/^\S+@[^@\s]+\.[^@\s]+$/.test(p.email)) throw Error('Contact email is invalid.');
    if (publish && (!p.name.trim() || !p.heading.trim() || !p.resume)) throw Error('Fill in the name, heading and résumé.');
    function check(v,field,asset=false) {
      if(!validUrl(v,asset))throw Error('Invalid '+field+'. Use HTTPS or upload a file.');
    }
    check(p.github,'GitHub'); check(p.linkedin,'LinkedIn'); check(p.resume,'résumé',true);
    for(const key of ['projects','certificates','experience','skills']) {
      const ids=new Set();
      for (const item of data[key]) {
        if(Object.entries(item).some(([k,v])=>k==='media'?(!Array.isArray(v)||v.some(x=>typeof x!=='string')):
          k==='hidden'?typeof v!=='boolean':typeof v!=='string' && v!=null && typeof v!=='number'))
          throw Error('Invalid fields in '+key+'.');
        if(!/^[a-z0-9-]{1,80}$/.test(item.id) || ids.has(item.id)) throw Error('Invalid or duplicate item ID.');
        ids.add(item.id);
        const label=item.title || key;
        if (publish && !item.title.trim()) throw Error('A title is missing in '+key+'.');
        if(publish && key==='certificates' && (!item.issuer.trim()||!item.date.trim())) throw Error(label+' needs issuer and date.');
        for(const f of ['repository','live','verificationUrl']) check(item[f],label+' '+f);
        for(const f of ['previewImage','pdfPath','image','video','attachment']) check(item[f],label+' '+f,true);
        for(const v of item.media||[]) check(v,label+' media',true);
      }
    }
  }
  function caseText(study) {
    if(!study)return '';
    const template=document.createElement('template');
    template.innerHTML=study.content;
    return [...template.content.children].map(n=>str(n)).join('\n\n');
  }
  const fields={name:'.brand-name',heading:'.welcome-copy h1',projectsTitle:'#projects .section-title',projectsText:'#projects .section-sub',introduction:'.welcome-copy p',
    footer:'.footer-tagline',role:'.brand-role',aboutTitle:'.about-title',location:'.signoff-val',contactTitle:'.contact-title',
    contactText:'.contact-sub',email:'.email-link'};
  function seed(doc) {
    const profile=Object.fromEntries(Object.entries(fields).map(([k,s])=>[k,read(s,doc)]));
    profile.about=all('.about-paragraph',doc).map(str).join('\n\n');
    profile.resume=one('a[download]',doc).getAttribute('href');
    const socials=all('.social-link',doc);
    profile.github=socials[0].getAttribute('href');
    profile.linkedin=socials[1].getAttribute('href');
    profile.githubLabel=str(socials[0]); profile.linkedinLabel=str(socials[1]);
    const projects=all('#gallery-track .project-card',doc).map((card,i)=>{
      const id=card.id.slice(8);
      const study=window.CASE_STUDIES[id];
      const quick=one('.case-study-quick-card[data-project="'+id+'"]',doc);
      const links=all('.project-actions a',card).map(a=>a.getAttribute('href'));
      return {id,title:read('.project-title',card),shortTitle:all('.gallery-pill',doc)[i].lastChild.textContent.trim(),
        subtitle:read('.project-subtitle',card),description:read('.project-description',card),
        category:card.dataset.category,badge:read('.project-badge',card),year:read('.project-year',card),
        status:read('.project-status',card),note:read('.editorial-note',card),
        highlights:all('.highlights-list li',card).map(str).join('\n'),
        technologies:all('.project-tags .tag',card).map(str).join(', '),
        repository:links.find(x=>x.includes('github.com'))||'',live:links.find(x=>!x.includes('github.com'))||'',
        media:all('img[src],video[src]',card).map(n=>n.getAttribute('src')),
        contextTitle:read('.role-badge',card),context:read('.role-desc',card),
        caseCategory:quick?read('.quick-card-category',quick):'',excerpt:quick?read('.quick-card-excerpt',quick):'',
        image:'',video:'',attachment:'',caseStudy:caseText(study),caseTitle:study?.title||'',caseSubtitle:study?.subtitle||''};
    });
    const skills=all('.skill-category-card',doc).map((c,i)=>({id:'skill-'+i,title:read('.skill-cat-title',c),
      items:all('.skill-list li',c).map(li=>read('.skill-name',li)+' | '+read('.skill-context',li)).join('\n')}));
    const experience=all('.timeline-entry',doc).map((c,i)=>({id:'entry-'+i,title:read('.timeline-title',c),
      badge:read('.timeline-badge',c),date:read('.timeline-date',c),organization:read('.timeline-org',c),description:read('.timeline-desc',c)}));
    const cert=window.CERTIFICATIONS_DATA;
    const certificates=[cert.featured,...cert.credentials].filter(Boolean).map(c=>({...c,
      skills:(c.skills||[]).join(', '),metrics:(c.metrics||[]).map(m=>m.label+' | '+m.value).join('\n')}));
    return {schema:1,profile,projects,certificates,skills,experience};
  }
  function showProfile(p) {
    for(const [key,selector] of Object.entries(fields)) {
      if(key!=='heading') all(selector).forEach(n=>{if(str(n)!==p[key]) n.textContent=p[key];});
    }
    put('.footer-name',p.name);
    put('.footer-copy','© 2026 '+p.name+'. All rights reserved.');
    one('.brandmark')?.setAttribute('aria-label',p.name+' Home');
    document.title=document.title.replace('Abhigyan Neog',()=>p.name);
    all('a[download]').forEach(a=>a.href=p.resume);
    all('a[href="https://github.com/AbhigyanNeog"]').forEach(a=>{if(p.github)a.href=p.github;else if(!a.matches('.social-link'))a.remove();});
    if(!one('#welcome'))return;
    const brand=one('.welcome-brand');
    brand.lastChild.textContent=' '+p.name;
    one('.email-link').href='mailto:'+p.email;
    const heading=one('.welcome-copy h1');
    const split=p.heading.lastIndexOf(' ')+1;
    put('span',p.heading.slice(0,split).trim(),heading);
    put('em',p.heading.slice(split),heading);
    const about=one('.about-col-content');
    all('.about-paragraph',about).forEach(n=>n.remove());
    about.prepend(...p.about.split(/\n\s*\n/).map(t=>el('p','about-paragraph',t)));
    all('.social-link').forEach((a,i)=>{
      const key=i?'linkedin':'github';
      if(!p[key])return a.remove();
      a.href=p[key];a.lastChild.textContent=' '+(p[key+'Label']||p[key]);
    });
  }
  function showTimeline(data) {
    for(const [key,selector,container] of [['skills','.skill-category-card','.skills-editorial-grid'],['experience','.timeline-entry','.timeline-container']]) {
      const originals=all(selector);
      one(container).replaceChildren(...data[key].map((value,i)=>{
        const index=Number(value.id.split('-')[1]);
        const card=(originals[index]||originals[0]).cloneNode(true);
        if(key==='skills') {
          put('.skill-cat-title',value.title,card);put('.skill-cat-num',num(i+1),card);
          one('.skill-list',card).replaceChildren(...lines(value.items).map(row=>{
            const [name,...rest]=row.split('|');
            const li=el('li','');li.append(el('span','skill-name',name.trim()),el('span','skill-context',rest.join('|').trim()));
            return li;
          }));
        } else {
          for(const [cls,field] of Object.entries({title:'title',org:'organization',desc:'description',badge:'badge',date:'date'}))put('.timeline-'+cls,value[field],card);
        }
        return card;
      }));
    }
  }
  function outbound(href,label) {
    const a=el('a','btn btn-secondary btn-sm',label);
    a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function showProjects(projects) {
    const track=one('#gallery-track'), strip=one('.gallery-pills-strip'), studies=one('.case-study-cards-grid');
    const cards=all('.project-card',track),quick=all('.case-study-quick-card',studies);
    const template=cards[0].cloneNode(true);
    const originals={...window.CASE_STUDIES};
    for(const key of Object.keys(originals)) delete window.CASE_STUDIES[key];
    track.replaceChildren();strip.replaceChildren();studies.replaceChildren();
    one('.horizontal-gallery-wrapper').style.display=projects.length?'':'none';
    put('.gallery-counter-total',num(projects.length));
    all('.project-filter-bar .filter-btn').forEach(btn=>{
      const n=projects.filter(p=>btn.dataset.filter==='all'||btn.dataset.filter===p.category).length;
      btn.textContent=str(btn).replace(/\(\d+\)/,'('+n+')');btn.disabled=!n;
    });
    projects.forEach((p,i)=>{
      const number=num(i+1),id='project-'+p.id;
      const original=cards.find(c=>c.id===id);
      const card=original||template.cloneNode(true);
      card.id=id;card.dataset.category=p.category;
      const pill=el('a','gallery-pill');pill.href='#'+id;pill.dataset.slide=i;pill.setAttribute('role','tab');
      pill.append(el('span','pill-num',number),' '+(p.shortTitle||p.title));strip.append(pill);
      put('.project-index','PROJECT '+number+' / '+num(projects.length),card);
      put('.project-bg-number',number,card);
      for(const k of ['title','subtitle','description','badge','year','status'])put('.project-'+k,p[k],card);
      put('.editorial-note',p.note,card);
      one('.individual-role-callout',card)?.remove();
      if(p.context){
        const callout=el('div','individual-role-callout');
        callout.append(el('span','role-badge',p.contextTitle),el('span','role-desc',p.context));
        one('.project-editorial-note',card).after(callout);
      }
      one('.project-editorial-note',card).style.display=p.note?'':'none';
      const highlights=one('.highlights-list',card);
      if(highlights && all('li',highlights).map(str).join('\n')!==p.highlights)
        highlights.replaceChildren(...lines(p.highlights).map(t=>el('li','',t)));
      if(highlights)highlights.parentElement.style.display=p.highlights?'':'none';
      one('.project-tags',card).replaceChildren(...p.technologies.split(',').filter(Boolean).map(t=>el('span','tag',t.trim())));
      const media=one('.project-card-preview',card);
      if(!original || p.image || p.video) {
        const box=el('div','preview-frame');
        if(p.image && !p.video){const img=el('img','preview-img');img.src=p.image;img.alt=p.title;box.append(img);}
        if(p.video){const v=el('video','project-inline-video');v.controls=true;v.playsInline=true;v.preload='none';v.src=p.video;if(p.image)v.poster=p.image;box.append(v);}
        if(!p.image&&!p.video)box.append(el('h3','project-title',p.shortTitle||p.title));
        media.replaceChildren(box);
      } else all('img[src],video[src]',card).forEach((n,j)=>{if(p.media[j]) n.src=p.media[j];});
      const actions=one('.project-actions',card);
      const oldLinks=original?all('a',actions):[];
      actions.replaceChildren();
      if(p.caseStudy) {
        const prior=originals[p.id];
        let content;
        if(prior && p.caseStudy===caseText(prior)){
          const body=el('template','');body.innerHTML=prior.content;
          all('a',body.content).forEach(a=>{
            const url=a.hostname==='github.com'?p.repository:p.live;
            if(!url)a.closest('tr')?.remove();
            else if(a.href!==url){a.href=url;a.textContent=url+' ↗';}
          });
          content=body.innerHTML;
        } else content=
          lines(p.caseStudy).map(t=>'<p class="drawer-p">'+esc(t)+'</p>').join('');
        window.CASE_STUDIES[p.id]={number:'CASE STUDY '+number+' / '+num(projects.length),badge:p.caseCategory||p.badge,
          title:esc(p.caseTitle||p.title),subtitle:esc(p.caseSubtitle||p.subtitle),content};
        const button=el('button','btn btn-primary btn-sm open-case-study magnetic-target','Read Technical Case Study');
        button.dataset.project=p.id;actions.append(button);
        const priorQuick=quick.find(q=>q.dataset.project===p.id);
        const q=priorQuick||quick[0].cloneNode(true);
        q.dataset.project=p.id;q.setAttribute('aria-label','Open '+p.title+' case study');
        put('.quick-card-num',number,q);
        put('.quick-card-category',p.caseCategory||p.badge,q);
        put('.quick-card-title',p.caseTitle||p.title,q);put('.quick-card-excerpt',p.excerpt||p.description,q);studies.append(q);
      }
      for(const [url,label] of [[p.live,'Live demo ↗'],[p.repository,'GitHub ↗'],[p.attachment,'Attachment ↗']]) {
        if(url)actions.append(oldLinks.find(a=>a.getAttribute('href')===url)||outbound(url,label));
      }
      track.append(card);
    });
    one('#case-studies').style.display=studies.childElementCount?'':'none';
  }
  function showCertificates(items) {
    const data=window.CERTIFICATIONS_DATA;
    const originals=[data.featured,...data.credentials];
    const unchanged=c=>{
      const prior=originals.find(v=>v.id===c.id);
      return prior && Object.keys(prior).every(k=>JSON.stringify(prior[k])===JSON.stringify(c[k]));
    };
    const list=items.map(c=>({...c,previewImage:c.previewImage||'admin/document.svg',
      skills:c.skills.split(',').map(s=>s.trim()).filter(Boolean),
      metrics:lines(c.metrics).map(row=>{
        const [label,...v]=row.split('|');
        return {label:label.trim(),value:v.join('|').trim()};
      })}));
    const featured=list[0]?.id===data.featured.id && unchanged(list[0]);
    if(!featured) one('#flagship-certification')?.remove();
    data.featured=featured?list[0]:null;
    data.credentials=list.slice(featured?1:0).map((c,i)=>({...c,number:num(i+1)}));
    data.meta.totalCredentials=list.length;
    put('.cert-telemetry-bar .accent-num',list.length);
    ['azure-ai-fundamentals','nptel-llm','oracle-java-programming'].forEach((id,i)=>{
      if(!list.some(c=>c.id===id && unchanged(c)))all('.cert-telemetry-pill')[i+1]?.style.setProperty('display','none');
    });
    all('.cert-filter-btn').forEach(b=>put('.cert-filter-count',b.dataset.filter==='all'?data.credentials.length:
      list.filter(c=>c.category===b.dataset.filter).length,b));
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(node.parentNode.tagName!=='SCRIPT' && /16 (Verified )?Credentials/.test(node.data))
        node.data=node.data.replace('16 ',list.length+' ');
    }
    if(!['azure-ai-fundamentals','nptel-llm','deloitte-cyber'].every(id=>list.some(c=>c.id===id && unchanged(c))))
      put('.experience-cert-banner p','Explore certificates, technical courses and professional learning.');
    const grid=one('.cert-spotlight-grid');
    if(!grid)return;
    const cards=all('.cert-card',grid);
    grid.replaceChildren(...list.slice(0,4).map((c,i)=>{
      const prior=cards.find(n=>one('[data-cert-id]',n).dataset.certId===c.id);
      const card=(prior||cards[0]).cloneNode(true);
      put('.cert-card-num',num(i+1),card);
      if(prior && unchanged(c))return card;
      all('[data-cert-id]',card).forEach(n=>n.dataset.certId=c.id);
      one('.cert-card-media',card).setAttribute('aria-label','Inspect '+c.title);
      const image=one('img',card);image.src=c.previewImage;image.alt=c.title;
      for(const [field,k] of Object.entries({title:'title',desc:'description',issuer:'issuer','date-badge':'date',cat:'categoryLabel'}))
        put('.cert-card-'+field,c[k],card);
      put('.cert-card-score-row',c.score,card);
      one('.cert-card-skills',card).replaceChildren(...c.skills.slice(0,4).map(t=>el('span','cert-skill-chip',t)));
      const a=one('.cert-btn-verify',card);
      if(c.verificationUrl||c.pdfPath){
        a.href=c.verificationUrl||c.pdfPath;a.textContent=c.verificationUrl?'Verify Record ↗':'View PDF ↗';
      } else a.remove();
      return card;
    }));
  }
  function apply(data) {
    showProfile(data.profile);
    if(one('#gallery-track')){showTimeline(data);showProjects(data.projects);}
    showCertificates(data.certificates);
  }
  window.PortfolioContent={seed,validate,apply,esc};
})();
