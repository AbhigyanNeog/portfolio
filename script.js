/**
 * ABHIGYAN NEOG — EDITORIAL PORTFOLIO MOTION & INTERACTION ENGINE
 * Experimental Motion Meets Premium Light Editorial Design
 *
 * Core Systems:
 *  1. Custom Dual-Stage Cobalt Cursor with Semantic Context Badges
 *  2. Ambient Canvas Particles with Delicate Butterfly/Geometry Flutter
 *  3. Kinetic Headline Typography Slot-Roller
 *  4. 3D Tilt Physics & Parallax for Project Showcase Cards
 *  5. Magnetic Button Physics with Spring Snapping
 *  6. Staggered IntersectionObserver Scroll Storyteller & Telemetry Counters
 *  7. Scroll Progress Tracking Bar
 *  8. Deep-Dive Case Study Drawer Controller with Hash Navigation
 *  9. Project Category Filter
 * 10. Live Bangalore (IST) Station Clock
 * 11. Clipboard Email Copy & Contact Inquiries
 */

document.addEventListener('DOMContentLoaded', () => {

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  // Project a sparse longitude/latitude mesh onto the visible hemisphere.
  function globe(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const mobile = innerWidth < 680;
    const ratio = Math.min(devicePixelRatio, mobile ? 1 : 1.5);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;

    const rad = Math.PI / 180;
    // Simplified continental silhouettes, sampled once into spherical points.
    const land = new Path2D('M-17 -35 L10 -37 35 -31 44 -12 52 -11 41 5 34 33 18 35 10 19 4 5 -16 12 Z M-10 -36 L-5 -55 24 -70 55 -66 90 -76 165 -65 146 -47 123 -34 105 -9 96 -18 79 -7 67 -25 52 -26 47 -13 34 -31 18 -43 Z M112 22 L141 11 154 29 145 39 114 34 Z M-168 -66 L-95 -74 -58 -51 -83 -24 -78 -8 -108 -20 -124 -48 Z M-80 -10 L-50 -3 -35 9 -68 56 -79 15 Z');
    const points = [];
    for (let lat = -72; lat < 78; lat += mobile ? 4 : 2.6) {
      for (let lon = -180; lon < 180; lon += (mobile ? 4 : 2.6) / Math.cos(lat * rad)) {
        if (ctx.isPointInPath(land, lon, -lat)) points.push([lon, lat]);
      }
    }
    ctx.scale(ratio, ratio);
    const hubs = [[77,13],[55,25],[12,48],[104,1],[140,36],[31,-25],[116,40],[151,-32]];
    const stars = Array.from({length:mobile?32:86}, (_,n) =>
      [w*((n*.618034)%1),h*((n*.414214)%1),.4+(n%9)*.15]);
    return (t, push, lift) => {
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle='#b4ceff';
      for (const [x,y,depth] of stars) {
        const drift = depth*(push*12+lift*25+t*2);
        ctx.globalAlpha = .32+.15*Math.sin(t*3+y);
        ctx.fillRect(x+drift*(x/w-.5),y-drift,depth,depth);
      }
      ctx.globalAlpha = 1;
      const r = Math.min(w*.39,h*.34) * (1 + push*.34 + lift*.52);
      const angle = 44 + push*21 + t*6;
      function project(lon,lat) {
        const a = (lon-angle)*rad, b = lat*rad;
        const z = Math.cos(a)*Math.cos(b);
        return [r*Math.sin(a)*Math.cos(b), r*(.225*z-.974*Math.sin(b)), .974*z+.225*Math.sin(b)];
      }
      const [x,y] = project(...hubs[0]);
      ctx.save();
      ctx.translate(w/2-x*push*(1-lift),h/2-y*push-h*.07*lift);
      ctx.shadowColor='#386aff';
      ctx.shadowBlur=16+25*lift;
      const light = ctx.createRadialGradient(-r*.4,-r*.5,0,0,0,r);
      light.addColorStop(0,'#112f74'); light.addColorStop(.91,'#050f29'); light.addColorStop(1,'#163e99');
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='#719bff'; ctx.stroke(); ctx.shadowBlur=0;
      ctx.strokeStyle='#769aff36';
      ctx.beginPath();
      for (let i=-180;i<180;i+=20) {
        for (const vertical of [true,false]) {
          if (!vertical && Math.abs(i)>80) continue;
          let pen = false;
          for (let j=-180;j<=180;j+=6) {
            if (vertical && Math.abs(j)>90) continue;
            const [u,v,z] = vertical ? project(i,j) : project(j,i);
            if (z>0) pen ? ctx.lineTo(u,v) : ctx.moveTo(u,v);
            pen = z>0;
          }
        }
      }
      ctx.stroke();
      ctx.fillStyle='#709aff';
      for (const p of points) {
        const [u,v,z] = project(...p);
        if (z>0) ctx.fillRect(u,v,1.7+push,1.7+push);
      }
      ctx.strokeStyle='#86b1ff9c'; ctx.fillStyle='#e1ecff';
      for (const p of hubs.slice(1)) {
        const [u,v,z] = project(...p);
        if (z<0) continue;
        ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo((x+u)/2,(y+v)/2-r*.16,u,v); ctx.stroke();
        const f = (t*.65+p[0]/180)%1;
        const px = x+(u-x)*f, py = y+(v-y)*f-.32*r*f*(1-f);
        ctx.beginPath(); ctx.arc(px,py,2,0,7); ctx.fill();
        ctx.beginPath(); ctx.arc(u,v,2.6,0,7); ctx.fill();
      }
      ctx.shadowColor='#659aff'; ctx.shadowBlur=16;
      ctx.beginPath(); ctx.arc(x,y,5,0,7); ctx.fill();
      ctx.beginPath(); ctx.arc(x,y,12+push*24,0,7); ctx.stroke();
      ctx.restore();
    };
  }

  // Draw in display coordinates. The laptop rig and its camera keep their own transforms.
  function lightPortal(canvas, name) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const compact = innerWidth < 680;
    const density = compact ? 1 : 1.6;
    canvas.width = 600*density;
    canvas.height = 360*density;
    ctx.scale(density,density);
    const tau = 2*Math.PI;
    function smooth(t) {
      const x = Math.min(1,Math.max(0,t));
      return x*x*(3-2*x);
    }

    // Sample the entire wordmark, so light can settle into all its strokes together.
    const mask = document.createElement('canvas');
    mask.width = 1200;
    mask.height = 720;
    const ink = mask.getContext('2d');
    if (!ink) return null;
    ink.scale(2,2);
    ink.font = '70px Georgia, serif';
    ink.textAlign = 'center';
    ink.fillStyle = '#fffaf0';
    ink.fillText(name,300,200);
    const pixels = ink.getImageData(0,0,1200,720).data;
    const sparks = [];
    const step = compact ? 8 : 6;
    for (let y=260;y<450;y+=step) {
      for (let x=0;x<1200;x+=step) {
        if (pixels[(y*1200+x)*4+3]<105) continue;
        const i = sparks.length;
        sparks.push({x:x/2-300,y:y/2-180,phase:tau*((i*.618034)%1),depth:(i*.414214)%1});
      }
    }

    function glow(x,y,r,color,opacity) {
      const gradient = ctx.createRadialGradient(x,y,0,x,y,r);
      gradient.addColorStop(0,color);
      gradient.addColorStop(1,'transparent');
      ctx.fillStyle = gradient;
      ctx.globalAlpha = opacity;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }

    // Twist a stack of translucent elliptical contours around the optical axis.
    // The layers turn at different rates and spread apart as the camera advances.
    function silk(t,layer,settle) {
      const strands = compact ? 10 : 18;
      const samples = compact ? 72 : 112;
      const phase = t*(layer===1 ? -.67 : .52)+layer*2.1;
      ctx.save();
      ctx.rotate(.42*Math.sin(phase)+layer*.44-.55);
      const tint = ctx.createLinearGradient(-250,-65,255,60);
      tint.addColorStop(0,'#2025af');
      tint.addColorStop(.32,'#458aff');
      tint.addColorStop(.52,'#93ceff');
      tint.addColorStop(.76,'#9954ff');
      tint.addColorStop(1,'#4914bd');
      ctx.strokeStyle = tint;
      const path = new Path2D();
      for (let j=0;j<=strands;j++) {
        const u = j/strands;
        for (let k=0;k<=samples;k++) {
          const a = tau*k/samples;
          const twist = Math.sin(3*a+phase+u*1.7);
          const radius = 1+.13*twist+.09*Math.sin(2*a-phase*2+u);
          const x = (168+layer*27+u*70+settle*94)*radius*Math.cos(a);
          const y = (75+layer*18+u*40+settle*63)*radius*Math.sin(a)
            + (42-28*settle)*Math.cos(2*a+phase+u*2.3);
          if (k===0) path.moveTo(x,y);
          else path.lineTo(x,y);
        }
        path.closePath();
        if (j===0) {
          ctx.globalAlpha = .42;
          ctx.lineWidth = 1.35;
          ctx.stroke(path);
        }
      }
      ctx.globalAlpha = .055;
      ctx.lineWidth = compact ? 7 : 4;
      ctx.stroke(path);
      ctx.globalAlpha = .16;
      ctx.lineWidth = .6;
      ctx.stroke(path);
      ctx.restore();
    }

    return seconds => {
      const t = Math.max(0,seconds);
      const waking = smooth(t/1.4);
      const settle = smooth((t-2.25)/1.65);
      const solid = smooth((t-3.48)/.84);
      const opening = smooth((t-5.88)/1.28);
      ctx.save();
      ctx.fillStyle = '#030619';
      ctx.fillRect(0,0,600,360);
      ctx.translate(300,180);
      ctx.globalCompositeOperation = 'lighter';
      glow(-116,52,307,'#113ea9',.4+waking*.32);
      glow(163,-69,230,'#6921c8',.22+waking*.31);
      ctx.scale(.28+.72*waking+opening*1.1,.28+.72*waking+opening*1.1);
      for (let i=0;i<3;i++) silk(t,i,settle);
      glow(0,0,130,'#85bcff',.78*(1-waking));
      glow(0,0,34,'#ffffff',.94*(1-waking));

      ctx.fillStyle = '#b3dbff';
      for (const s of sparks) {
        if (solid===1) break;
        const p = smooth((t-2.08-s.depth*.62)/1.26);
        const angle = s.phase+t*(.32+s.depth*.28)+p*1.4;
        const r = 112+135*s.depth+24*Math.sin(3*angle+t);
        const x = (1-p)*r*Math.cos(angle)+p*s.x;
        const y = (1-p)*r*.61*Math.sin(angle)+p*s.y;
        const dot = .4+s.depth*1.2+p*.9;
        ctx.globalAlpha = (.12+s.depth*.42+p*.42)*(1-solid);
        ctx.fillRect(x,y,dot,dot);
      }
      ctx.restore();

      // Project the same sampled lettering sharply, then carry it into the light.
      ctx.save();
      ctx.translate(300,180);
      ctx.scale(1+opening*.39,1+opening*.39);
      ctx.globalAlpha = solid*(1-smooth(opening*1.42));
      ctx.drawImage(mask,-300,-180,600,360);
      ctx.restore();
      if (opening>0) {
        ctx.save();
        glow(300,180,50+opening*510,'#fff2d9',opening);
        ctx.globalAlpha = smooth((opening-.28)/.72)*.92;
        ctx.fillStyle = '#f2efe7';
        ctx.fillRect(0,0,600,360);
        ctx.restore();
      }
    };
  }

  const welcome = document.getElementById('welcome');
  const portfolio = document.getElementById('portfolio');
  let introActive = false;
  const intro = document.getElementById('cinematic-intro');
  if (intro) {
    const page = welcome;
    const studio = intro.querySelector('.studio');
    const canvas = document.getElementById('earth');
    const camera = intro.querySelector('.intro-viewport-3d');
    const lid = intro.querySelector('.laptop-lid');
    const rig = intro.querySelector('.laptop-rig');
    const display = intro.querySelector('.laptop-display');
    const key = intro.querySelector('.kb-enter-key');
    let paintPortal;
    const surface = display.querySelector('.light-portal');
    const fallbackName = display.querySelector('.screen-name');
    const explore = document.getElementById('explore-portfolio');
    // Project a twisted band, splitting it at the equator for real occlusion.
    const art = page.querySelector('.welcome-art');
    const front = art.querySelector('.orb-front');
    const back = art.querySelector('.orb-back');
    for (let strand=0; strand<=42; strand++) {
      const u = strand/42;
      for (const side of [front,back]) {
        const path = document.createElementNS('http://www.w3.org/2000/svg','path');
        let d = '';
        for (let i=0;i<=96;i++) {
          const a = Math.PI*(i/96 + (side===back ? 1 : 0));
          const r = 208 + 41*Math.cos(2*a+u*2.65);
          const x = r*Math.cos(a);
          const y = .41*r*Math.sin(a) + 51*Math.sin(2*a+u*2.65);
          d += (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
        }
        path.setAttribute('d',d);
        path.setAttribute('stroke-width',strand%14===0 ? '1.6' : '.92');
        path.setAttribute('opacity',side===front ? '.85' : '.53');
        side.append(path);
      }
    }
    const paused = () => motion.matches || page.classList.contains('paused');
    function aim(x,y) {
      art.style.setProperty('--dx',x+'px');
      art.style.setProperty('--dy',y+'px');
    }
    page.addEventListener('pointermove',event => {
      if (paused() || introActive || event.pointerType!=='mouse') return;
      aim(24*(event.clientX/innerWidth-.5),20*(event.clientY/innerHeight-.5));
    });
    page.addEventListener('pointerleave',() => aim(0,0));
    page.querySelector('.motion-toggle').addEventListener('click',event => {
      const stopped = page.classList.toggle('paused');
      event.currentTarget.textContent = stopped ? 'Resume motion' : 'Pause motion';
    });

    function enterSite(projects) {
      if (page.inert || page.hidden) return;
      const from = art.getBoundingClientRect();
      const previousScroll = scrollY;
      const transition = !projects && !paused() && page.animate;
      page.inert = true;
      if (transition) {
        page.classList.add('departing');
        page.style.top = -previousScroll+'px';
      } else page.hidden = true;
      portfolio.inert = false;
      portfolio.classList.add('explored');
      syncGalleryViewportHeight();
      const destination = document.getElementById(projects ? 'projects' : 'hero');
      if (projects) {
        destination.setAttribute('tabindex','-1');
        const offset = document.getElementById('header').offsetHeight;
        window.scrollTo({top:destination.getBoundingClientRect().top+scrollY-offset,behavior:'instant'});
      } else window.scrollTo({top:0,behavior:'instant'});
      destination.focus({preventScroll:true});
      if (!transition) return;

      // Carry the orb's light across the live homepage as the welcome layer lifts.
      const title = destination.querySelector('h1').getBoundingClientRect();
      const glow = document.createElement('div');
      glow.className = 'welcome-afterglow';
      document.body.append(glow);
      const move = (x,y,s) => 'translate('+x+'px,'+y+'px) scale('+s+')';
      const timing = {duration:720,easing:'cubic-bezier(.22,.7,.25,1)',fill:'forwards'};
      glow.animate([
        {opacity:.2,transform:move(from.left+from.width/2,from.top+from.height/2,.55)},
        {opacity:.36,offset:.38},
        {opacity:0,transform:move(title.left+title.width/2,title.top+title.height/2,1.4)}
      ],timing).finished.then(()=>glow.remove());
      const fade = page.animate([{opacity:1},{opacity:0}],{...timing,duration:510});
      fade.finished.then(() => {
        page.hidden = true;
        page.classList.remove('departing');
        page.style.top = '';
        fade.cancel();
      });
    }
    explore.addEventListener('click', () => enterSite(false));
    document.getElementById('welcome-projects').addEventListener('click', () => enterSite(true));
    const skip = document.getElementById('intro-skip-btn');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    let frame, size, draw;
    function resize() {
      const h = studio.clientHeight;
      size = Math.min(1.16, studio.clientWidth/894, (h-(h<=480 ? 74 : 142))/560);
      studio.style.setProperty('--size',size);

    }
    const ease = n => n*n*(3-2*n);
    const progress = (t,start,duration) => ease(Math.min(1,Math.max(0,(t-start)/duration)));
    function finish() {
      if (!introActive) return;
      cancelAnimationFrame(frame);
      introActive = false;
      draw = null;
      intro.hidden = true;
      studio.classList.remove('through-glass');
      page.inert = false;
      page.classList.add('arriving');
      page.classList.remove('projected');
      page.style.cssText = '';
      root.classList.remove('entering');
      studio.dataset.stage = 'idle';
      window.scrollTo({top:0,behavior:'instant'});
      page.focus({preventScroll:true});
    }

    let start, box, lastGlobe;
    function animate(now) {
      const t = now-start;
      const appear = progress(t,1050,930);
      const lift = progress(t,1800,1450);
      if (t >= 11150) return finish();
      if (draw && t-lastGlobe > (innerWidth<680?50:33)) {
        draw(t/2000,progress(t,650,1310),lift);
        lastGlobe = t;
      }
      if (t < 9700) {
        canvas.style.opacity = 1-.7*appear+.18*lift-.28*progress(t,3320,1800);
        camera.style.opacity = appear;
        const push = progress(t,2700,7000);
        camera.style.transform = 'scale('+size*(.34+.66*appear+.055*push)+')';
        rig.style.transform = 'translateY('+(-50+172*lift)+'px) rotateX('+(-30+13*lift)+'deg)';
        lid.style.transform = 'rotateX('+(-90+107*lift)+'deg) translateZ(-2px)';
      }
      const stage = t<2860 ? 'opening' : t<3170 ? 'ready' : t<3300 ? 'press' : 'lit';
      if (studio.dataset.stage!==stage) studio.dataset.stage = stage;
      key.classList.toggle('pressed', t>=3170 && t<3480);
      if (paintPortal && t>=3300 && t<10360) paintPortal((t-3300)/1000);
      if (t>=9700) project(t-9700);
      frame = requestAnimationFrame(animate);
    }

    function play() {
      if (introActive) return;
      introActive = true;
      window.scrollTo({top:0,behavior:'instant'});
      portfolio.classList.remove('explored');
      portfolio.inert = true;
      page.classList.remove('arriving');
      page.hidden = false;
      page.inert = true;
      lastGlobe = -100;
      if (!motion.matches && !paintPortal) {
        try { paintPortal = lightPortal(surface,fallbackName.textContent); } catch {}
        fallbackName.hidden = Boolean(paintPortal);
      }
      root.classList.add('entering');
      intro.hidden = false;
      intro.focus({preventScroll:true});
      studio.dataset.stage = 'opening';
      camera.style.transformOrigin = '';
      box = null;
      key.classList.remove('pressed');
      resize();
      if (!motion.matches) {
        try { draw = globe(canvas); } catch { draw = null; }
      }
      start = performance.now();
      if (motion.matches) finish();
      else animate(start);
    }

    // Project the real responsive homepage from the glass into the viewport.
    function project(t) {
      const base = size*1.055;
      if (!box) {
        box = display.getBoundingClientRect();
        const top = (box.top-camera.getBoundingClientRect().top)/base;
        camera.style.transformOrigin = '50% '+top+'px';
        camera.style.setProperty('--offset', (base-1)*(top-210)+'px');
      }
      const zoom = progress(t,0,1450);
      const width = box.width + (innerWidth-box.width)*zoom;
      const height = box.height + (innerHeight-box.height)*zoom;
      const scale = width/innerWidth;
      const y = box.top*(1-zoom);
      page.classList.add('projected');
      if (t>630) page.classList.add('arriving');
      page.style.opacity = progress(t,0,660);
      if (box.height/box.width > innerHeight/innerWidth) {
        page.style.height = Math.max(innerHeight,height/scale)+'px';
      }
      page.style.clipPath = 'inset(0 0 '+Math.max(0,innerHeight-height/scale)+'px)';
      page.style.transform = 'translateY('+y+'px) scale('+scale+')';
      // Expand the bezel around the same rectangle, keeping text undistorted.
      const factor = base*Math.max(width/box.width,height/box.height);
      studio.classList.toggle('through-glass', t>=660);
      camera.style.transform = 'translateY(calc(var(--offset) - '+(box.top-y)+'px)) scale('+factor+')';
    }
    skip.addEventListener('click',finish);
    document.getElementById('footer-replay-btn').addEventListener('click',play);
    document.addEventListener('keydown',event => {
      if (!introActive || event.isComposing) return;
      if (event.key==='Escape') finish();
    });
    window.addEventListener('resize',() => {
      if (!introActive) return;
      if (page.classList.contains('projected')) finish();
      else resize();
    });
    motion.addEventListener('change',() => { if (motion.matches) finish(); });
    if (replayOnLoad) play();
    root.classList.remove('starting');
  }

  const hero = document.getElementById('hero');
  const reel = hero.querySelector('.work-window');
  const toggle = hero.querySelector('.motion-toggle');
  const list = document.createElement('div');
  list.className = 'work-list';
  for (const project of window.WELCOME_REEL_PROJECTS || []) {
    const link = document.createElement('a');
    link.className = 'work-item';
    link.href = '#' + project.id;
    const preview = document.createElement('img');
    preview.src = project.image;
    preview.alt = '';
    const details = document.createElement('span');
    const category = document.createElement('small');
    category.textContent = String(project.order).padStart(2,'0') + '  /  ' + project.tag;
    const title = document.createElement('strong');
    title.textContent = window.PROJECTS_DATA[project.order-1].shortTitle;
    const summary = document.createElement('span');
    summary.textContent = project.desc;
    details.append(category,title,summary);
    link.append(preview,details);
    list.append(link);
  }
  const track = document.createElement('div');
  track.className = 'work-track';
  const copy = list.cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  copy.querySelectorAll('a').forEach(a => a.tabIndex = -1);
  track.append(list,copy);
  reel.append(track);
  reel.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const index = Array.from(galleryPills).findIndex(pill => pill.hash === link.hash);
    if (index < 0) return;
    updateGalleryUI(index);
    document.getElementById('projects').scrollIntoView();
    galleryPills[index].focus({preventScroll:true});
  });
  toggle.addEventListener('click', () => {
    const paused = hero.classList.toggle('paused');
    toggle.textContent = paused ? 'Resume motion' : 'Pause motion';
    reel.scrollTop = 0;
  });

  // =========================================================================
  // =========================================================================
  // 1. SCROLL PROGRESS TRACKER & STICKY NAV ACTIVE PILL
  // =========================================================================
  const scrollProgressBar = document.getElementById('scroll-progress');
  const navIndicatorPill = document.getElementById('nav-indicator-pill');
  const trackedSections = document.querySelectorAll('section[id]');
  const mainNav = document.getElementById('main-nav');

  function updateNavPill(activeLink) {
    if (!navIndicatorPill || !activeLink || !mainNav) return;
    const rect = activeLink.getBoundingClientRect();
    const parentRect = mainNav.getBoundingClientRect();
    navIndicatorPill.style.left = `${rect.left - parentRect.left}px`;
    navIndicatorPill.style.width = `${rect.width}px`;
    navIndicatorPill.style.opacity = '1';
  }

  function updateScrollSystems() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    
    if (scrollProgressBar) {
      scrollProgressBar.style.width = `${progress}%`;
    }

    // Sticky Nav Active Link Spy
    let currentSectionId = '';
    trackedSections.forEach(section => {
      const top = section.offsetTop - 140;
      const height = section.offsetHeight;
      if (scrollTop >= top && scrollTop < top + height) {
        currentSectionId = section.getAttribute('id');
      }
    });

    if (currentSectionId) {
      const activeLink = document.querySelector(`.nav-link[data-nav="${currentSectionId}"]`);
      if (activeLink) {
        updateNavPill(activeLink);
      }
    } else if (scrollTop < 250 && navIndicatorPill) {
      navIndicatorPill.style.opacity = '0';
    }

    // Layered Parallax for Background Project Numbers
    if (!isTouchDevice && !prefersReducedMotion) {
      document.querySelectorAll('.project-card').forEach(card => {
        const bgNum = card.querySelector('.project-bg-number');
        if (!bgNum) return;
        const rect = card.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          const distFromCenter = rect.top - (window.innerHeight / 2);
          bgNum.style.transform = `translate3d(0, ${distFromCenter * 0.1}px, 0)`;
        }
      });
    }
  }

  window.addEventListener('scroll', updateScrollSystems, { passive: true });
  window.addEventListener('resize', updateScrollSystems, { passive: true });
  setTimeout(updateScrollSystems, 250);

  // =========================================================================
  // 2. KINETIC HEADLINE TYPOGRAPHY ROTATOR (SEAMLESS SEQUENTIAL ROTATION)
  // =========================================================================
  const kineticWrapper = document.getElementById('kinetic-wrapper');
  if (kineticWrapper) {
    const words = Array.from(kineticWrapper.querySelectorAll('.kinetic-word'));
    let currentIndex = 0;

    function updateHeadlineWidth(idx) {
      if (!words[idx]) return;
      const targetWord = words[idx];
      const wordWidth = Math.ceil(targetWord.getBoundingClientRect().width || targetWord.scrollWidth || targetWord.offsetWidth);
      if (wordWidth > 0) {
        kineticWrapper.style.width = `${wordWidth + 6}px`;
      }
    }

    // Set initial width to match active word
    updateHeadlineWidth(0);

    // Recalculate on web font load and viewport resize
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => updateHeadlineWidth(currentIndex));
    }
    window.addEventListener('resize', () => updateHeadlineWidth(currentIndex), { passive: true });

    if (!prefersReducedMotion && words.length > 1) {
      setInterval(() => {
        const currentWord = words[currentIndex];
        currentWord.classList.remove('active');
        currentWord.classList.add('exit-up');

        currentIndex = (currentIndex + 1) % words.length;
        const nextWord = words[currentIndex];

        // Smoothly adjust container width for next word to prevent clipping or text overlap
        updateHeadlineWidth(currentIndex);

        nextWord.classList.remove('exit-up');
        nextWord.classList.add('active');

        setTimeout(() => {
          currentWord.classList.remove('exit-up');
        }, 650);
      }, 2800);
    }
  }

  // =========================================================================
  // 4. NATIVE RESTRAINED CURSOR (Clean native pointers across interactive elements)
  // Obsolete custom cursor and butterfly event listeners removed.
  // =========================================================================

  // =========================================================================
  // 6. 3D TILT & PARALLAX PHYSICS FOR PROJECT CARDS
  // =========================================================================
  if (!isTouchDevice && !prefersReducedMotion) {
    document.querySelectorAll('.tilt-card').forEach(card => {
      const media = card.querySelector('.tilt-media-target');

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const cardX = e.clientX - rect.left;
        const cardY = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((cardY - centerY) / centerY) * -3.2;
        const rotateY = ((cardX - centerX) / centerX) * 3.2;

        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        
        if (media) {
          const moveX = ((cardX - centerX) / centerX) * 9;
          const moveY = ((cardY - centerY) / centerY) * 9;
          media.style.transform = `translate3d(${moveX}px, ${moveY}px, 16px)`;
        }
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
        if (media) {
          media.style.transform = 'translate3d(0, 0, 0)';
        }
      });
    });
  }

  // =========================================================================
  // 7. MAGNETIC BUTTON PHYSICS WITH INNER 3D DEPTH
  // =========================================================================
  if (!isTouchDevice && !prefersReducedMotion) {
    document.querySelectorAll('.magnetic-target').forEach(btn => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        
        btn.style.transform = `translate(${x * 0.24}px, ${y * 0.24}px)`;
        
        // Inner depth offset for icon/label
        Array.from(btn.children).forEach(child => {
          child.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px)`;
        });
      });

      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'translate(0, 0)';
        Array.from(btn.children).forEach(child => {
          child.style.transform = 'translate(0, 0)';
        });
      });
    });
  }

  // =========================================================================
  // 8. STAGGERED SCROLL STORYTELLER & COUNTER ANIMATION
  // =========================================================================
  const revealElements = document.querySelectorAll('[data-reveal]');
  const dividerElements = document.querySelectorAll('.editorial-divider');
  const counterElements = document.querySelectorAll('.counter');
  let countersAnimated = false;

  function animateCounters() {
    if (countersAnimated) return;
    countersAnimated = true;
    counterElements.forEach(counter => {
      const target = parseInt(counter.getAttribute('data-target'), 10);
      const isPlus = counter.textContent.includes('+');
      let count = 0;
      const speed = 25;
      const increment = Math.max(1, Math.ceil(target / speed));
      const timer = setInterval(() => {
        count += increment;
        if (count >= target) {
          counter.textContent = (target < 10 && !isPlus ? `0${target}` : target) + (isPlus ? '+' : '');
          clearInterval(timer);
        } else {
          counter.textContent = (count < 10 && !isPlus ? `0${count}` : count) + (isPlus ? '+' : '');
        }
      }, 35);
    });
  }

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const delay = entry.target.getAttribute('data-delay') || 0;
          setTimeout(() => {
            entry.target.classList.add('revealed');
          }, delay);

          if (entry.target.contains(document.querySelector('.counter'))) {
            animateCounters();
          }

          observer.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '0px 0px -50px 0px',
      threshold: 0.1
    });

    revealElements.forEach(el => revealObserver.observe(el));

    // Editorial Divider Line Animator
    const dividerObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('drawn');
        }
      });
    }, { threshold: 0.2 });

    dividerElements.forEach(d => dividerObserver.observe(d));
  } else {
    revealElements.forEach(el => el.classList.add('revealed'));
    dividerElements.forEach(d => d.classList.add('drawn'));
    animateCounters();
  }

  // =========================================================================
  // 8. VERIFIED TECHNICAL CASE STUDIES DICTIONARY
  // Loaded from data/projects.js for clean content separation
  // =========================================================================
  const CASE_STUDIES = (typeof window !== 'undefined' && window.CASE_STUDIES)
    ? window.CASE_STUDIES
    : (typeof window !== 'undefined' && window.PROJECT_CASE_STUDIES ? window.PROJECT_CASE_STUDIES : {});

  // =========================================================================
  // 9. CASE STUDY DRAWER CONTROLLER
  // =========================================================================
  const drawerBackdrop = document.getElementById('drawer-backdrop');
  const drawer = document.getElementById('case-study-drawer');
  const drawerNum = document.getElementById('drawer-num');
  const drawerBadge = document.getElementById('drawer-badge');
  const drawerBody = document.getElementById('drawer-body');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const drawerFooterClose = document.getElementById('drawer-footer-close');

  function openCaseStudy(projectId) {
    const data = CASE_STUDIES[projectId];
    if (!data) return;

    drawerNum.textContent = data.number;
    drawerBadge.textContent = data.badge;
    
    drawerBody.innerHTML = `
      <h2 class="drawer-title-large" id="drawer-title">${data.title}</h2>
      <h3 class="drawer-sub-large">${data.subtitle}</h3>
      ${data.content}
    `;

    drawerBackdrop.classList.add('active');
    drawerBackdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // Accessible focus management: focus close button
    setTimeout(() => {
      if (drawerCloseBtn) drawerCloseBtn.focus();
    }, 60);

    // Update URL hash without jumping
    history.replaceState(null, '', `#case-study-${projectId}`);
  }

  function closeCaseStudy() {
    drawerBackdrop.classList.remove('active');
    drawerBackdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    // Clear hash if it was a case study
    if (window.location.hash.startsWith('#case-study-')) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  // Attach click listeners to case study triggers
  document.querySelectorAll('.open-case-study').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const projectId = trigger.getAttribute('data-project');
      if (projectId) {
        openCaseStudy(projectId);
      }
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const projectId = trigger.getAttribute('data-project');
        if (projectId) {
          openCaseStudy(projectId);
        }
      }
    });
  });

  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeCaseStudy);
  if (drawerFooterClose) drawerFooterClose.addEventListener('click', closeCaseStudy);
  if (drawerBackdrop) {
    drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === drawerBackdrop) {
        closeCaseStudy();
      }
    });
  }

  // Escape key listener to close drawer
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawerBackdrop.classList.contains('active')) {
      closeCaseStudy();
    }
  });

  // Check URL on load for hash navigation
  if (window.location.hash.startsWith('#case-study-')) {
    const id = window.location.hash.replace('#case-study-', '');
    if (CASE_STUDIES[id]) {
      openCaseStudy(id);
    }
  }

  // =========================================================================
  // 10. PROJECT CATEGORY FILTER
  // =========================================================================
  // 10. PROJECT CATEGORY FILTER (Integrated with Phase 9 Horizontal Gallery)
  // Handled dynamically in Phase 9 Horizontal Gallery Controller below

  // =========================================================================
  // 11. COPY EMAIL TO CLIPBOARD WITH TOAST FEEDBACK
  // =========================================================================
  const copyBtn = document.getElementById('copy-email-btn');
  const toast = document.getElementById('toast');
  const emailText = 'abhineog06@gmail.com';

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3200);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(emailText).then(() => {
        const copySpan = copyBtn.querySelector('.copy-text');
        if (copySpan) copySpan.textContent = 'Copied!';
        showToast('Email address copied to clipboard: abhineog06@gmail.com');
        setTimeout(() => {
          if (copySpan) copySpan.textContent = 'Copy';
        }, 2000);
      }).catch(() => {
        showToast('Failed to copy. Please write to abhineog06@gmail.com');
      });
    });
  }

  // =========================================================================
  // 12. LIVE BANGALORE (IST) STATION CLOCK
  // =========================================================================
  const clockElement = document.getElementById('live-bangalore-clock');

  function updateBangaloreTime() {
    if (!clockElement) return;
    try {
      const now = new Date();
      const options = {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      };
      const formatter = new Intl.DateTimeFormat([], options);
      clockElement.textContent = `${formatter.format(now)} IST`;
    } catch {
      clockElement.textContent = new Date().toLocaleTimeString();
    }
  }

  updateBangaloreTime();
  setInterval(updateBangaloreTime, 1000);

  // =========================================================================
  // 13. CONTACT FORM SUBMISSION HANDLER
  // =========================================================================
  const contactForm = document.getElementById('contact-form');
  const formFeedback = document.getElementById('form-feedback');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('contact-name').value.trim();
      const email = document.getElementById('contact-email').value.trim();
      const subject = document.getElementById('contact-subject').value;
      const message = document.getElementById('contact-message').value.trim();

      if (!name || !email || !message) {
        formFeedback.textContent = 'Please fill in all required fields.';
        formFeedback.style.color = 'var(--color-coral)';
        return;
      }

      formFeedback.textContent = `Thank you, ${name}. Your message regarding "${subject}" has been received. I will respond to ${email} promptly.`;
      formFeedback.className = 'form-feedback success';
      contactForm.reset();
      showToast('Message sent successfully!');
    });
  }

  // =========================================================================
  // 14. MOBILE MENU TOGGLE
  // =========================================================================
  const mobileToggle = document.getElementById('mobile-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  if (mobileToggle && mobileMenu) {
    mobileToggle.addEventListener('click', () => {
      const expanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      mobileToggle.setAttribute('aria-expanded', String(!expanded));
      mobileMenu.classList.toggle('active');
      mobileMenu.setAttribute('aria-hidden', String(expanded));
      document.body.style.overflow = expanded ? '' : 'hidden';
    });

    mobileMenu.querySelectorAll('.mobile-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileToggle.setAttribute('aria-expanded', 'false');
        mobileMenu.classList.remove('active');
        mobileMenu.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      });
    });
  }

  // =========================================================================
  // 15. STICKY HEADER SHADOW ON SCROLL
  // =========================================================================
  const header = document.getElementById('header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 20) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }, { passive: true });

  // =========================================================================
  // 16. PHASE 8: INTERACTIVE PROJECT SHOWCASES (TABS, SCANNERS, RXJS STATE)
  // =========================================================================

  // A. Generic Preview Tabs Handler (TRACE-X, Campus Copilot, Log Analyzer, Phish Guard)
  document.querySelectorAll('.preview-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const group = btn.getAttribute('data-tab-group');
      const targetId = btn.getAttribute('data-tab-target');
      if (!group || !targetId) return;

      // Update button states in same group
      document.querySelectorAll(`.preview-tab-btn[data-tab-group="${group}"]`).forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      // Update panels in same card
      const card = btn.closest('.preview-frame');
      if (card) {
        card.querySelectorAll('.preview-view-panel').forEach(p => {
          p.classList.remove('active');
          // If switching away from a video panel, pause it
          const v = p.querySelector('video');
          if (v && !v.paused) {
            v.pause();
            const toggle = p.querySelector('.video-play-toggle-btn');
            if (toggle) {
              const icon = toggle.querySelector('.video-play-icon');
              const label = toggle.querySelector('.video-play-label');
              if (icon) icon.textContent = '▶';
              if (label) label.textContent = 'Play Video';
            }
          }
        });
        const targetPanel = card.querySelector(`#${targetId}`);
        if (targetPanel) targetPanel.classList.add('active');
      }
    });
  });

  // Authentic Video Demonstration Playback Controls
  document.querySelectorAll('.video-play-toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const container = btn.closest('.preview-media-container');
      if (!container) return;
      const video = container.querySelector('video');
      const icon = btn.querySelector('.video-play-icon');
      const label = btn.querySelector('.video-play-label');
      if (!video) return;

      if (video.paused) {
        video.play().then(() => {
          if (icon) icon.textContent = '⏸';
          if (label) label.textContent = 'Pause Video';
        }).catch(() => {});
      } else {
        video.pause();
        if (icon) icon.textContent = '▶';
        if (label) label.textContent = 'Play Video';
      }
    });
  });

  // SFAS OpenCV Real-time Camera Feed Toggle
  const sfasStreamToggle = document.getElementById('sfas-stream-toggle');
  const sfasFaceVideo = document.getElementById('sfas-face-video');
  if (sfasStreamToggle && sfasFaceVideo) {
    sfasStreamToggle.addEventListener('click', () => {
      if (sfasFaceVideo.paused) {
        sfasFaceVideo.play().then(() => {
          sfasStreamToggle.querySelector('span:last-child').textContent = 'STREAM LIVE';
          const dot = sfasStreamToggle.querySelector('.stream-live-dot');
          if (dot) dot.style.animation = 'liveDotPulse 1.5s infinite';
        }).catch(() => {});
      } else {
        sfasFaceVideo.pause();
        sfasStreamToggle.querySelector('span:last-child').textContent = 'STREAM PAUSED';
        const dot = sfasStreamToggle.querySelector('.stream-live-dot');
        if (dot) dot.style.animation = 'none';
      }
    });
  }

  // B. Phish Guard Interactive Shannon Entropy Simulator
  const btnScanSafe = document.getElementById('btn-scan-safe');
  const btnScanPhish = document.getElementById('btn-scan-phish');
  const scannerUrlText = document.getElementById('scanner-url-text');
  const metricEntropy = document.getElementById('metric-entropy');
  const metricFeatures = document.getElementById('metric-features');
  const scannerVerdict = document.getElementById('scanner-verdict');

  if (btnScanSafe && btnScanPhish && scannerUrlText) {
    btnScanSafe.addEventListener('click', () => {
      btnScanSafe.className = 'scanner-btn active-safe';
      btnScanPhish.className = 'scanner-btn';
      scannerUrlText.textContent = 'https://github.com/AbhigyanNeog/PhishGuard';
      if (metricEntropy) metricEntropy.textContent = '3.64 bits';
      if (metricFeatures) metricFeatures.textContent = 'Len: 42 • IPv4: No';
      if (scannerVerdict) {
        scannerVerdict.className = 'scanner-verdict-banner verdict-safe';
        scannerVerdict.innerHTML = '<span>CLASSIFICATION: 98.1% LEGITIMATE (SAFE)</span><span>RANDOM FOREST</span>';
      }
    });

    btnScanPhish.addEventListener('click', () => {
      btnScanPhish.className = 'scanner-btn active-phish';
      btnScanSafe.className = 'scanner-btn';
      scannerUrlText.textContent = 'http://paypal-security-login.update-token.xyz/auth?id=99281';
      if (metricEntropy) metricEntropy.textContent = '4.89 bits';
      if (metricFeatures) metricFeatures.textContent = 'Len: 68 • IPv4: Yes';
      if (scannerVerdict) {
        scannerVerdict.className = 'scanner-verdict-banner verdict-phish';
        scannerVerdict.innerHTML = '<span>CLASSIFICATION: 94.2% PHISHING PROBABILITY</span><span>FLAGGED ⚠</span>';
      }
    });
  }

  // C. E-Platform RxJS Cart State Inspector
  const cartState = {
    item1: { qty: 1, price: 129.99 },
    item2: { qty: 1, price: 199.99 },
    promo: null
  };

  function updateCartInspectorUI() {
    const qty1El = document.getElementById('qty-item1');
    const qty2El = document.getElementById('qty-item2');
    const subtotalEl = document.getElementById('cart-subtotal');
    const taxEl = document.getElementById('cart-tax');
    const discountRow = document.getElementById('promo-discount-row');
    const discountEl = document.getElementById('cart-discount');
    const totalEl = document.getElementById('cart-net-total');

    if (qty1El) qty1El.textContent = cartState.item1.qty;
    if (qty2El) qty2El.textContent = cartState.item2.qty;

    const subtotal = (cartState.item1.qty * cartState.item1.price) + (cartState.item2.qty * cartState.item2.price);
    const tax = subtotal * 0.08;
    let discount = 0;

    if (cartState.promo === 'SAVE10') discount = subtotal * 0.10;
    else if (cartState.promo === 'SAVE20') discount = subtotal * 0.20;
    else if (cartState.promo === 'WELCOME') discount = Math.min(15.00, subtotal);

    const netTotal = Math.max(0, subtotal + tax - discount);

    if (subtotalEl) subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
    if (taxEl) taxEl.textContent = `$${tax.toFixed(2)}`;
    if (discountRow && discountEl) {
      if (discount > 0) {
        discountRow.style.display = 'flex';
        discountEl.textContent = `-$${discount.toFixed(2)} (${cartState.promo})`;
      } else {
        discountRow.style.display = 'none';
      }
    }
    if (totalEl) totalEl.textContent = `$${netTotal.toFixed(2)}`;
  }

  document.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const itemKey = btn.getAttribute('data-item');
      if (!itemKey || !cartState[itemKey]) return;
      if (btn.classList.contains('btn-inc')) {
        if (cartState[itemKey].qty < 9) cartState[itemKey].qty++;
      } else if (btn.classList.contains('btn-dec')) {
        if (cartState[itemKey].qty > 0) cartState[itemKey].qty--;
      }
      updateCartInspectorUI();
    });
  });

  document.querySelectorAll('.promo-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const code = btn.getAttribute('data-promo');
      cartState.promo = code === 'RESET' ? null : code;
      updateCartInspectorUI();
      if (code !== 'RESET') {
        showToast(`RxJS Stream: promo applied "${code}"`);
      }
    });
  });
  // =========================================================================
  // PHASE 9: STAGE E — HORIZONTAL PROJECT GALLERY & CONTROLS
  // =========================================================================
  const galleryTrack = document.getElementById('gallery-track');
  const galleryViewport = document.getElementById('gallery-viewport');
  const galleryPrevBtn = document.getElementById('gallery-prev-btn');
  const galleryNextBtn = document.getElementById('gallery-next-btn');
  const galleryCounterCurr = document.getElementById('gallery-counter-curr');
  const galleryProgressFill = document.getElementById('gallery-progress-fill');
  const galleryPills = document.querySelectorAll('.gallery-pill');
  const allProjectArticles = galleryTrack ? galleryTrack.querySelectorAll('.project-card') : [];
  const TOTAL_PROJECTS = allProjectArticles.length || 8;
  let currentProjectSlide = 0;

  function syncGalleryViewportHeight() {
    if (!galleryViewport || !allProjectArticles.length) return;
    const activeCard = allProjectArticles[currentProjectSlide];
    if (activeCard) {
      allProjectArticles.forEach(c => c.classList.add('revealed'));
      const cardHeight = activeCard.offsetHeight;
      if (cardHeight > 100) {
        galleryViewport.style.height = `${cardHeight}px`;
      }
    }
  }

  function updateGalleryUI(index) {
    currentProjectSlide = Math.max(0, Math.min(index, TOTAL_PROJECTS - 1));

    if (galleryTrack) {
      galleryTrack.style.transform = `translateX(-${currentProjectSlide * 100}%)`;
    }

    allProjectArticles.forEach(c => c.classList.add('revealed'));
    syncGalleryViewportHeight();
    requestAnimationFrame(() => syncGalleryViewportHeight());

    if (galleryCounterCurr) {
      galleryCounterCurr.textContent = String(currentProjectSlide + 1).padStart(2, '0');
    }

    if (galleryProgressFill) {
      const pct = ((currentProjectSlide + 1) / TOTAL_PROJECTS) * 100;
      galleryProgressFill.style.width = `${pct}%`;
    }

    galleryPills.forEach((pill, idx) => {
      const isActive = idx === currentProjectSlide;
      pill.classList.toggle('active', isActive);
      pill.setAttribute('aria-selected', isActive ? 'true' : 'false');
      if (isActive && !introActive) {
        const strip = pill.parentElement;
        strip.scrollTo({left:pill.offsetLeft-strip.offsetLeft-(strip.clientWidth-pill.offsetWidth)/2,
          behavior:prefersReducedMotion ? 'instant' : 'smooth'});

      }
    });

    if (galleryPrevBtn) {
      galleryPrevBtn.disabled = currentProjectSlide === 0;
    }
    if (galleryNextBtn) {
      galleryNextBtn.disabled = currentProjectSlide === TOTAL_PROJECTS - 1;
    }

    // Auto-pause video playback on inactive slides
    if (galleryTrack) {
      const cards = galleryTrack.querySelectorAll('.project-card');
      cards.forEach((card, idx) => {
        if (idx !== currentProjectSlide) {
          const videos = card.querySelectorAll('video');
          videos.forEach(v => {
            if (!v.paused) {
              v.pause();
              const toggle = card.querySelector('.video-play-toggle-btn');
              if (toggle) {
                const icon = toggle.querySelector('.video-play-icon');
                const label = toggle.querySelector('.video-play-label');
                if (icon) icon.textContent = '▶';
                if (label) label.textContent = 'Play Video';
              }
            }
          });
        }
      });
    }
  }
  window.goToGallerySlide = updateGalleryUI;
  if (galleryPrevBtn) {
    galleryPrevBtn.addEventListener('click', () => {
      if (currentProjectSlide > 0) {
        updateGalleryUI(currentProjectSlide - 1);
      }
    });
  }

  if (galleryNextBtn) {
    galleryNextBtn.addEventListener('click', () => {
      if (currentProjectSlide < TOTAL_PROJECTS - 1) {
        updateGalleryUI(currentProjectSlide + 1);
      }
    });
  }

  galleryPills.forEach((pill) => {
    pill.addEventListener('click', event => {
      event.preventDefault();
      const slideIdx = parseInt(pill.getAttribute('data-slide'), 10);
      if (!isNaN(slideIdx)) {
        updateGalleryUI(slideIdx);
      }
    });
  });

  // Category filter buttons integration with horizontal slider
  const categoryFilters = document.querySelectorAll('.filter-btn');
  categoryFilters.forEach(btn => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter');
      categoryFilters.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      if (filter === 'all') {
        updateGalleryUI(0);
      } else {
        let foundIdx = -1;
        allProjectArticles.forEach((card, idx) => {
          if (foundIdx === -1 && card.getAttribute('data-category') === filter) {
            foundIdx = idx;
          }
        });
        if (foundIdx !== -1) {
          updateGalleryUI(foundIdx);
        }
      }
    });
  });

  // Arrow Keys Navigation when viewing project gallery
  document.addEventListener('keydown', (e) => {
    if (!galleryViewport) return;
    if (introActive || !welcome.hidden) return;
    if (drawerBackdrop && drawerBackdrop.classList.contains('active')) return;

    const rect = galleryViewport.getBoundingClientRect();
    const isVisible = rect.top < window.innerHeight * 0.8 && rect.bottom > window.innerHeight * 0.2;
    if (!isVisible) return;

    if (e.key === 'ArrowRight') {
      if (currentProjectSlide < TOTAL_PROJECTS - 1) {
        e.preventDefault();
        updateGalleryUI(currentProjectSlide + 1);
      }
    } else if (e.key === 'ArrowLeft') {
      if (currentProjectSlide > 0) {
        e.preventDefault();
        updateGalleryUI(currentProjectSlide - 1);
      }
    }
  });

  // Touch Swipe for mobile navigation
  let touchStartX = 0;
  let touchStartY = 0;
  let touchEndX = 0;
  let touchEndY = 0;

  if (galleryViewport) {
    galleryViewport.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    galleryViewport.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      touchEndY = e.changedTouches[0].screenY;
      const diffX = touchStartX - touchEndX;
      const diffY = touchStartY - touchEndY;
      if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
        if (diffX > 0 && currentProjectSlide < TOTAL_PROJECTS - 1) {
          updateGalleryUI(currentProjectSlide + 1);
        } else if (diffX < 0 && currentProjectSlide > 0) {
          updateGalleryUI(currentProjectSlide - 1);
        }
      }
    }, { passive: true });
  }

  // Scoped horizontal trackpad gesture exclusively for gallery viewport
  // Uses passive wheel listener, strictly respecting vertical scroll without trapping users
  let trackpadWheelTimeout = null;
  if (galleryViewport) {
    galleryViewport.addEventListener('wheel', (e) => {
      // Gesture must be dominantly horizontal (deltaX > 1.4 * deltaY)
      const isHorizontalDominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.4 && Math.abs(e.deltaX) > 22;
      if (!isHorizontalDominant) return; // Allow normal vertical scrolling!

      if (trackpadWheelTimeout) return;

      if (e.deltaX > 22 && currentProjectSlide < TOTAL_PROJECTS - 1) {
        updateGalleryUI(currentProjectSlide + 1);
        trackpadWheelTimeout = setTimeout(() => { trackpadWheelTimeout = null; }, 400);
      } else if (e.deltaX < -22 && currentProjectSlide > 0) {
        updateGalleryUI(currentProjectSlide - 1);
        trackpadWheelTimeout = setTimeout(() => { trackpadWheelTimeout = null; }, 400);
      }
    }, { passive: true });
  }

  // Initial gallery position & viewport height synchronization
  const linkedProject = Array.from(galleryPills).find(pill => pill.hash === location.hash);
  updateGalleryUI(linkedProject ? Number(linkedProject.dataset.slide) : 0);
  if (linkedProject && welcome.hidden) document.getElementById('projects').scrollIntoView({behavior:'instant'});
  window.addEventListener('resize', syncGalleryViewportHeight);
  window.addEventListener('load', syncGalleryViewportHeight);
  setTimeout(syncGalleryViewportHeight, 150);
  setTimeout(syncGalleryViewportHeight, 500);

});


