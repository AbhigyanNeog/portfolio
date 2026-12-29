window.PortfolioInbox = (() => {
  const api = PortfolioAPI;
  const call = (op,args={}) => api.rpc('inbox',{op,args});
  const el = (tag,text,cls='') => {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    return node;
  };
  let unread, timer, generation=0;
  function badge() {
    const nav=document.querySelector('#inbox-nav');
    if (nav) nav.textContent='Contact / Inbox'+(unread==null?'':' ('+unread+')');
  }
  async function refresh() {
    const current=generation;
    try {
      const result=await call('count');
      if (generation===current) { unread=result.unread; badge(); }
    } catch { /* Opening the inbox surfaces connection errors. */ }
  }
  function start() {
    refresh();
    timer=setInterval(()=>{ if (!document.hidden) refresh(); },30000);
  }
  function stop() {
    clearInterval(timer);
    generation++;
    unread=null;
    badge();
  }
  function open(fields) {
    const root=el('div','','inbox');
    fields.append(root);
    // Only fixed layout markup. Visitor data is always assigned as text.
    root.innerHTML=`
      <details class="settings"><summary>Notification &amp; thank-you settings</summary>
        <p class="active"></p><p class="pending"></p>
        <button class="cancel" hidden>Cancel pending change</button>
        <form class="destination"><label>New notification address<input type="email" maxlength="254" required></label>
          <button>Send verification link</button></form>
        <form class="template"><label>Thank-you subject<input maxlength="140" required></label>
          <label>Thank-you message<textarea rows="6" maxlength="3000" required></textarea></label>
          <p>Use {topic} for “internship inquiry”, “collaboration request” or “general inquiry”.</p>
          <button class="primary">Save email template</button></form>
      </details>
      <form class="row filters"><label>Search<input type="search" placeholder="Name, email or message"></label>
        <label>Inquiry type<select><option value="">All inquiries</option><option>Internship Opportunity</option>
        <option>Technical Collaboration</option><option>General Inquiry</option></select></label>
        <button>Search / refresh</button></form>
      <p role="status"></p><div class="messages"></div>
      <div class="row"><button class="prev">Previous</button><button class="next">Next</button></div>`;
    const $=s=>root.querySelector(s);
    const note=$('[role=status]');
    let offset=0, loaded=false;
    async function run(action) {
      if(root.inert) return;
      root.inert=true;
      note.className='';
      note.textContent='Working…';
      try { note.textContent=await action() || ''; }
      catch(e) { note.className='danger'; note.textContent=e.message; }
      finally { root.inert=false; }
    }
    function display(item) {
      const card=el('details','');
      const title=el('summary',item.sender+' · '+item.topic);
      const label=el('small',item.state.toUpperCase());
      title.prepend(label);
      const actions=el('div','','row');
      const body=el('p',item.body,'body');
      const delivery=Object.entries(item.mail||{}).map(([kind,state])=>kind+': '+state).join(' · ');
      card.append(title,el('p',new Date(item.created).toLocaleString()+' · '+item.email),
        el('strong',item.confirmed?'Email verified':'Email unverified'),body,el('p',delivery),actions);
      for (const state of ['read','unread','resolved']) {
        const b=el('button','Mark '+state);
        b.disabled=item.state===state;
        b.onclick=()=>run(async()=>{
          const result=await call('state',{id:item.id,state});
          if (!root.isConnected) return;
          unread=result.unread;
          badge();
          label.textContent=state.toUpperCase();
          for (const node of actions.children) node.disabled=node===b;
          return 'Marked '+state+'.';
        });
        actions.append(b);
      }
      return card;
    }
    async function load() {
      const result=await call('list',{offset,search:$('.filters input').value.trim(),topic:$('select').value});
      if (!root.isConnected) return;
      unread=result.unread;
      badge();
      const {settings,items}=result;
      $('.active').textContent='Active recipient · '+settings.recipient;
      $('.pending').textContent=settings.pending?'Awaiting confirmation · '+settings.pending+' · '+settings.delivery:'';
      $('.cancel').hidden=!settings.pending;
      if (!loaded) {
        $('.template input').value=settings.subject;
        $('textarea').value=settings.message;
        loaded=true;
      }
      $('.messages').replaceChildren(...items.slice(0,20).map(display));
      $('.prev').hidden=!offset;
      $('.next').hidden=items.length<=20;
      return items.length?'':'No matching inquiries.';
    }
    $('.prev').onclick=()=>run(()=>{ offset-=20; return load(); });
    $('.next').onclick=()=>run(()=>{ offset+=20; return load(); });
    $('.filters').onsubmit=e=>{ e.preventDefault(); run(()=>{ offset=0; return load(); }); };
    $('.template').onsubmit=e=>{
      e.preventDefault();
      run(async()=>{
        await call('template',{subject:$('.template input').value.trim(),message:$('textarea').value.trim()});
        return 'Thank-you template saved.';
      });
    };
    $('.destination').onsubmit=e=>{
      e.preventDefault();
      run(async()=>{
        try { return (await api.recipient($('.destination input').value.trim())).message; }
        finally { if(root.isConnected) await load(); }
      });
    };
    $('.cancel').onclick=()=>run(async()=>{
      await call('cancel');
      await load();
      return 'Pending link cancelled.';
    });
    run(load);
  }
  return {start,stop,open,badge};
})();
