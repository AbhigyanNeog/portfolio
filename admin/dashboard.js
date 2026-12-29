(() => {
  'use strict';
  if(self!==top)return;
  const $=s=>document.querySelector(s);
  const api=PortfolioAPI;
  const token=new URLSearchParams(location.hash.slice(1));
  if(location.hash)history.replaceState(null,'',location.pathname);
  const sections={profile:'Home & contact',projects:'Projects',certificates:'Certificates',skills:'Skills',experience:'Experience & education',history:'History',inbox:'Contact / Inbox'};
  const singular={projects:'project',certificates:'certificate',skills:'skill group',experience:'entry'};
  const schema={
    profile:{name:'Name',role:'Role',heading:'Welcome heading',introduction:'Introduction',projectsTitle:'Projects heading',projectsText:'Projects introduction',
      aboutTitle:'About heading',about:'About • blank line between paragraphs',location:'Location',contactTitle:'Contact heading',contactText:'Contact introduction',
      email:'Public contact email',github:'GitHub URL',githubLabel:'GitHub label',linkedin:'LinkedIn URL',linkedinLabel:'LinkedIn label',resume:'Résumé PDF',footer:'Footer tagline'},
    projects:{title:'Title',shortTitle:'Gallery label',category:'Filter',badge:'Badge',year:'Year',status:'Status',subtitle:'Subtitle',description:'Description',
      technologies:'Technologies • comma separated',highlights:'Highlights • one per line',note:'Editorial note',contextTitle:'Context label',context:'Team or implementation context',repository:'Repository URL',live:'Live URL',
      image:'Cover image or video poster',video:'Video',attachment:'Additional attachment',caseCategory:'Case study category',excerpt:'Case study card excerpt',caseTitle:'Case study title',caseSubtitle:'Case study subtitle',caseStudy:'Case study • plain text, one paragraph per line'},
    certificates:{title:'Title',issuer:'Issuer',date:'Issue date',description:'Description',category:'Category',categoryLabel:'Category label',score:'Score',
      credentialId:'Credential ID',verificationUrl:'Credential URL',pdfPath:'Certificate PDF',previewImage:'Preview image',skills:'Skills • comma separated',metrics:'Metrics • one label | value per line'},
    skills:{title:'Skill group',items:'One skill | context per line'},
    experience:{title:'Title',organization:'Organization or school',date:'Period',badge:'Type',description:'Description'}
  };
  const categories={projects:['systems','web','cybersecurity'],certificates:['cloud-ai','systems-software','security-networks','honors']};
  const uploads={image:'image/',video:'video/',attachment:'',previewImage:'image/',resume:'application/pdf',pdfPath:'application/pdf'};
  const long=['introduction','projectsText','about','contactText','description','highlights','caseStudy','metrics','items'];
  let data,version,revisions,dirty=false,busy=false,section='profile';
  const make=(tag,text,cls='')=>{
    const node=document.createElement(tag);node.className=cls;
    if(text!=null)node.textContent=text;
    return node;
  };
  function status(text,error=false){
    $('#status').className=error?'error':'';
    $('#status').textContent=text;
  }
  async function run(action){
    if(busy)return;
    $('#logout').disabled=true;
    busy=true;
    const container=$('#studio').hidden?$('#login'):$('#studio');
    container.inert=true;
    status('Working…');
    try{await action();}
    catch(e){status(e.name==='AbortError'?'Request timed out. Check history before retrying.':e.message,true);}
    finally{container.inert=false;busy=false;$('#logout').disabled=false;}
  }
  function changed(value=true){
    dirty=value;
    $('#revision').textContent='Revision '+version+(dirty?' · Unsaved':' · Saved');
    status('');
  }
  addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=true;}});
  function button(label,action,cls=''){
    const b=make('button',label,cls);b.onclick=action;return b;
  }
  function field(item,key,label,mime=uploads[key]){
    const wrap=make('div');
    const caption=make('label',label);
    const input=make(key==='category'?'select':long.includes(key)?'textarea':'input');
    input.name=key;
    if(key==='category')categories[section].forEach(c=>input.add(new Option(c,c)));
    if(input.tagName==='TEXTAREA')input.rows=['caseStudy','about'].includes(key)?10:4;
    input.value=item[key]||'';
    input.oninput=()=>{item[key]=input.value;changed();};
    caption.append(input);wrap.append(caption);
    if(mime!==undefined){
      const file=make('input');
      file.type='file';file.setAttribute('aria-label','Upload '+label);
      const accepted=Object.keys(api.types).filter(t=>t.startsWith(mime));
      file.accept=accepted.join(',');
      file.onchange=()=>run(async()=>{
        const selected=file.files[0];file.value='';
        if(!selected||!accepted.includes(selected.type))throw Error('Choose a file matching '+label+'.');
        status('Uploading…');
        input.value=await api.upload(selected);
        input.oninput();status('Uploaded privately. Save to retain this reference.');
      });
      wrap.append(file);
    }
    return wrap;
  }
  function form(item){
    const box=make('div');
    for(const [key,label] of Object.entries(schema[section]))box.append(field(item,key,label));
    item.media?.forEach((v,i)=>box.append(field(item.media,String(i),'Original preview '+(i+1),/\.(mp4|webm)$/i.test(v)?'video/':'image/')));
    return box;
  }
  function render(open){
    $('#title').textContent=sections[section];
    $('nav').replaceChildren(...Object.entries(sections).map(([id,title])=>{
      const b=button(title,()=>{section=id;render();window.scrollTo(0,0);});
      if(id==='inbox') b.id='inbox-nav';
      b.setAttribute('aria-current',id===section);return b;
    }));
    const fields=$('#fields');fields.replaceChildren();
    $('#add').hidden=!singular[section];
    $('.bar').hidden=section==='inbox';
    PortfolioInbox.badge();
    if(section==='inbox')return PortfolioInbox.open(fields);
    if(section==='profile'){
      const box=form(data.profile);box.className='sheet';fields.append(box);return;
    }
    if(section==='history'){
      fields.append(make('p','Restore a saved revision into the editor. Review it before publishing.'));
      for(const r of revisions){
        const row=make('div',null,'sheet row');
        row.append(make('span','#'+r.version+' · '+(r.published?'Published':'Draft')+' · '+new Date(r.saved_at).toLocaleString()),
          button('Restore',()=>run(async()=>{
            if(dirty&&!confirm('Replace unsaved edits?'))return status('');
            const snapshot=await api.rpc('editor',{requested:r.version});
            if(snapshot.version!==version)throw Error('Changes in another tab. Reload first.');
            data=snapshot.content;changed();section='profile';render();status('Restored in editor only.');
          })));
        fields.append(row);
      }
      return;
    }
    $('#add').textContent='Add '+singular[section];
    const list=data[section];
    list.forEach((item,i)=>{
      const details=make('details');details.open=item===open;
      const summary=make('summary');
      function update(){summary.textContent=(i+1)+'. '+(item.title||'Untitled')+(item.hidden?' · Hidden':'');}
      update();
      const controls=make('div',null,'row');
      const move=offset=>{list.splice(i,1);list.splice(i+offset,0,item);changed();render(item);};
      const up=button('Move up',()=>move(-1)),down=button('Move down',()=>move(1));
      up.disabled=i===0;down.disabled=i===list.length-1;
      controls.append(up,down,button(item.hidden?'Show':'Hide',()=>{item.hidden=!item.hidden;changed();render(item);}),
        button('Delete',()=>{if(confirm('Remove from this draft?')){list.splice(i,1);changed();render();}},'danger'));
      details.append(summary,controls,form(item));details.oninput=update;
      fields.append(details);
      if(details.open)summary.scrollIntoView({block:'center'});
    });
  }
  $('#add').onclick=()=>{
    const item=Object.fromEntries(Object.keys(schema[section]).map(k=>[k,'']));
    item.id=crypto.randomUUID();
    if(categories[section])item.category=categories[section][0];
    data[section].unshift(item);changed();render(item);
    $('#fields input[name=title]').focus({preventScroll:true});
  };
  async function save(publish){
    PortfolioContent.validate(data,publish);
    if(publish&&!confirm('Publish all visible changes to the public site?'))return status('');
    version=await api.rpc('save',{document:data,expected:version,publish});
    revisions=[{version,published:publish,saved_at:Date.now()},...revisions].slice(0,50);
    changed(false);if(section==='history')render();
    status(publish?'Published.':'Private draft saved.');
  }
  $('#draft').onclick=()=>run(()=>save(false));
  $('#publish').onclick=()=>run(()=>save(true));
  $('#preview').onclick=()=>run(async()=>{
    PortfolioContent.validate(data,true);
    const copy=structuredClone(data);
    for(const key of Object.keys(singular))copy[key]=copy[key].filter(i=>!i.hidden);
    window.portfolioPreview=await api.resolve(copy,true);
    $('iframe').src=section==='certificates'?'../certifications.html?preview':'../index.html?preview'+(section==='profile'?'':'#'+section);
    $('dialog').showModal();status('');
  });
  $('#close').onclick=()=>$('dialog').close();
  $('dialog').onclose=()=>{$('iframe').removeAttribute('src');delete window.portfolioPreview;};
  $('#logout').onclick=()=>run(async()=>{
    if(dirty&&!confirm('Discard unsaved changes and sign out?'))return status('');
    PortfolioInbox.stop();dirty=false;$('#logout').hidden=true;data=revisions=null;$('#fields').replaceChildren();$('#studio').hidden=true;$('#auth').hidden=false;
    await api.logout();status('Signed out.');
  });
  if(!api.configured){status('Setup required. Follow admin/README.md to connect Supabase.');return;}
  $('#login').hidden=false;
  function passwordVisibility(button,visible){
    const input=document.getElementById(button.dataset.password);
    input.type=visible?'text':'password';
    button.setAttribute('aria-pressed',String(visible));
    button.setAttribute('aria-label',(visible?'Hide ':'Show ')+(input.id==='confirm'?'confirm new password':'password'));
  }
  const passwordToggles=[...document.querySelectorAll('[data-password]')];
  const hidePasswords=()=>passwordToggles.forEach(b=>passwordVisibility(b,false));
  passwordToggles.forEach(b=>b.addEventListener('click',event=>{
    event.preventDefault();
    const input=document.getElementById(b.dataset.password);
    passwordVisibility(b,input.type==='password');
  }));
  function mode(create){
    hidePasswords();
    $('#prompt').textContent=create?'Choose a password':'Sign in';
    $('#address').hidden=$('#forgot').hidden=$('#email').disabled=create;
    $('#again').hidden=!create;
    $('#confirm').required=create;
    $('#password').minLength=create?10:1;
    $('#password').autocomplete=create?'new-password':'current-password';
    $('#submit').textContent=create?'Set password':'Sign in';
    if(create)status('Use at least 10 characters.');
  }
  mode(token.has('token_hash'));
  $('#forgot').onclick=()=>run(async()=>{
    if(!$('#email').reportValidity())return status('Enter your account email.');
    await api.recover($('#email').value.trim());status('If registered, check your email for a reset link.');
  });
  $('#login').onsubmit=e=>{
    e.preventDefault();
    hidePasswords();
    run(async()=>{
      const password=$('#password').value;$('#password').value='';
      if(token.has('token_hash')){
        const match=password===$('#confirm').value;$('#confirm').value='';
        if(!match)throw Error('Passwords must match.');
        const hash=token.get('token_hash');token.delete('token_hash');mode(false);
        await api.setPassword(token.get('type'),hash,password);
        status('Password set. Sign in to continue.');return;
      }
      await api.login($('#email').value.trim(),password);
      try{
        const snapshot=await api.rpc('editor');
        version=snapshot.version;revisions=snapshot.history;data=snapshot.content;
        if(!data){
          const res=await fetch('../index.html',{cache:'no-store'});
          if(!res.ok)throw Error('Unable to import portfolio.');
          data=PortfolioContent.seed(new DOMParser().parseFromString(await res.text(),'text/html'));
          await save(false);
        }
        section='profile';changed(false);render();$('#auth').hidden=true;$('#studio').hidden=false;$('#logout').hidden=false;
        PortfolioInbox.start();status('Latest revision loaded. Only Publish changes the public site.');
      }catch(e){await api.logout();throw e;}
    });
  };
})();
