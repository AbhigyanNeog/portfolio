(() => {
  if (self !== top) return;
  const token = location.hash.slice(1);
  history.replaceState(null,'',location.pathname);
  const button = document.querySelector('button');
  const status = document.querySelector('[role=status]');
  if (!/^[a-f0-9]{64}$/.test(token)) {
    button.hidden = true;
    status.textContent = 'Please open the full link from your email.';
    return;
  }
  button.onclick = async () => {
    button.disabled = true;
    status.textContent = 'Confirming…';
    try {
      const {url,key} = PORTFOLIO_BACKEND;
      const res = await fetch(url+'/functions/v1/contact',{
        method:'POST', headers:{apikey:key,'Content-Type':'application/json'},
        body:JSON.stringify({action:'verify',token}), signal:AbortSignal.timeout(22000)
      });
      if (!res.ok && res.status !== 410) throw Error();
      status.textContent = (await res.json()).message;
      button.hidden = true;
    } catch {
      status.textContent = 'Unable to confirm the result. Please retry.';
      button.disabled = false;
    }
  };
})();
