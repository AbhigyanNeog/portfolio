// Resolve the snapshot before binding gallery and certificate listeners.
window.portfolioReady=(async()=>{
  try {
    if(self!==parent && new URLSearchParams(location.search).has('preview') &&
       parent.location.origin===location.origin && parent.portfolioPreview) {
      PortfolioContent.apply(structuredClone(parent.portfolioPreview));
    } else if(PortfolioAPI.configured) {
      const snapshot=await PortfolioAPI.rpc('read');
      if(!snapshot)return;
      PortfolioContent.validate(snapshot,true);
      PortfolioContent.apply(await PortfolioAPI.resolve(snapshot));
    }
  } catch(error) {
    console.warn('Using bundled portfolio content.',error.message);
  }
})();
