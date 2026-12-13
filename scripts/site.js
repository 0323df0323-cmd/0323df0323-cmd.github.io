'use strict';

const Site = (() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  // The optional single HTML edition resolves these paths to local Blob URLs.
  const asset = window.folioResource || (path => path);
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const two = n => String(n).padStart(2, '0');
  const icon = (name, classes = '') => '<svg aria-hidden="true" class="icon ' + classes + '"><use href="#i-' + name + '"/></svg>';
  const nav = $('.site-nav');
  // Reveal two matching ink layers on hover so the PDF label remains legible
  // as the edge of the fill cuts through the letters.
  const pdfLink = $('.download',nav);
  const inverse = document.createElement('span');
  inverse.className='download-ink';
  inverse.setAttribute('aria-hidden','true');
  inverse.append(...Array.from(pdfLink.children,node=>node.cloneNode(true)));
  pdfLink.append(inverse);
  const hero = $('.hero');
  const menu = $('.mobile-menu');
  const menuToggle = $('.menu-toggle');
  const sections = $$('[data-section]');
  const navLinks = $$('.desktop-links a, .mobile-menu nav a, .chapter-leds a');
  const toast = $('.toast');
  const activeHandles = new Set();
  let activeId = '';
  let menuTimer, toastTimer, scrollFrame, refreshFrame;
  let height = 1;
  let headerHeight = 84;
  let offsets = [], surfaces = [];
  let showPlan = false;
  let focusedBeforeMenu;

  root.classList.add('js');
  if (location.protocol==='file:' && !window.folioResource) {
    const localDownload=document.createElement('script');
    localDownload.src='output/pdf/download.js';
    document.head.append(localDownload);
  }
  function notify(text) {
    clearTimeout(toastTimer);
    toast.textContent = text;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2100);
  }

  function restart(element, name = 'change') {
    if (reduced.matches) return;
    element.classList.remove(name);
    // Start a fresh transition even when a second choice follows the first immediately.
    void element.getBoundingClientRect();
    element.classList.add(name);
  }

  function cue(name, index = 0) {
    document.dispatchEvent(new CustomEvent('folio:cue', {detail: {name, index}}));
  }

  function measure() {
    refreshFrame = 0;
    offsets = sections.map(el => ({
      el, start:el.offsetTop, h:Math.max(1,el.offsetHeight), light:el.classList.contains('light')
    }));
    // The screening room and the case studies share one navigation entry.
    surfaces=offsets.flatMap(p=>{
      const screen=p.el.querySelector('.cinema');
      return screen?[{...p,light:false},{...p,start:p.start+screen.offsetHeight}]:[p];
    });
    height = Math.max(1, root.scrollHeight - innerHeight);
    schedule();
  }
  function recalc() {
    if (!refreshFrame) refreshFrame = requestAnimationFrame(measure);
  }
  function schedule() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(scroll);
  }
  function scroll() {
    scrollFrame = 0;
    const top = Math.max(0, scrollY);
    const active = offsets.filter(p => p.start <= top + innerHeight * .35).pop();
    const nearNav = surfaces.filter(p => p.start <= top + 40).pop();
    const pinned = top > 65;
    if (pinned && hero.classList.contains('arrival')) hero.classList.remove('arrival');
    const isLast = top >= height - 6 && height > 1;
    const id = isLast ? sections.at(-1).id : active?.el.id;
    if (id && activeId !== id) {
      if (activeId) cue('page', sections.findIndex(s => s.id === id));
      activeId = id;
      for (const a of navLinks) {
        if (a.hash === '#' + id) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      }
    }
    nav.classList.toggle('pinned',pinned);
    nav.classList.toggle('on-light',!!nearNav?.light || (nearNav?.el === hero && showPlan));
    // Carry the actual edge between two sheets of paper through the fixed
    // header. Cross-fading light text and its background would erase the type.
    const edge=surfaces.findIndex(p=>p.start>top && p.start<top+headerHeight);
    const above=surfaces[edge-1];
    const crossing=pinned && edge>0 &&
      (above.el===hero ? showPlan : above.light)!==surfaces[edge].light;
    nav.classList.toggle('crossing',crossing);
    if(crossing) {
      nav.classList.toggle('to-paper',surfaces[edge].light);
      nav.style.setProperty('--boundary',(surfaces[edge].start-top).toFixed(2)+'px');
    }
    nav.style.setProperty('--nav-progress', clamp(top/height).toFixed(5));
    const progress = top / (offsets[0]?.h || innerHeight);
    for (const fn of activeHandles) fn(progress,top);
  }
  function watchScroll(callback) {
    activeHandles.add(callback);
    schedule();
    return () => activeHandles.delete(callback);
  }
  function navPlan(next, splitting, x, dx) {
    nav.classList.toggle('splitting',splitting);
    if(splitting) {
      nav.style.setProperty('--cut-top',x.toFixed(2)+'px');
      nav.style.setProperty('--cut-foot',(x-dx*headerHeight).toFixed(2)+'px');
    }
    if (next === showPlan) return;
    showPlan = next;
    if (scrollY+40 < (offsets[0]?.h || innerHeight)) nav.classList.toggle('on-light',next);
    schedule();
  }
  function reveal(el, delay = 0) {
    if (!el) return;
    el.style.setProperty('--delay',delay + 'ms');
    el.classList.add('reveal');
    if (observer) observer.observe(el);
    else el.classList.add('is-visible');
  }
  const observer = ('IntersectionObserver' in window) ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      if (entry.target.closest('.contact')) $('.contact').classList.add('reached');
      observer.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px -5% 0px', threshold:0}) : null;
  $$('.section-top,.display,.plate,.portrait,.bio > p,.job,.study-grid,.contact-body').forEach(el => reveal(el));
  document.addEventListener('focusin', e => e.target.closest('.reveal')?.classList.add('is-visible'));
  // Reuse the active film poster for the projects entry in the mobile menu.
  function indexPrints() {
    const cover=$('.cinema-scene img');
    const src=[asset('assets/art/flight.webp'),cover?.src||asset('assets/art/monument.webp'),
      asset('assets/reel/encounter.webp'),asset('assets/art/profile.webp'),asset('assets/art/touch.webp')];
    $$('a',menu).forEach((a,i)=>{
      let img=$('img',a);
      if(!img){
        img=new Image();
        img.alt='';img.draggable=false;img.decoding='async';img.className='menu-print';
        a.append(img);
      }
      if(img.getAttribute('src')!==src[i])img.src=src[i];
    });
  }
  function releaseMenuPrint(){
    if(!root.classList.contains('holding-menu'))return;
    root.classList.remove('holding-menu');
    menu.classList.remove('visible');
    menu.hidden=true;
    $('.entering',menu)?.classList.remove('entering');
  }
  function setMenu(open, restoreFocus = false, next = null) {
    releaseMenuPrint();
    clearTimeout(menuTimer);
    if (open) {
      focusedBeforeMenu = menuToggle;
      indexPrints();
      menu.hidden = false;
    }
    root.classList.toggle('menu-open',open);
    menu.inert = !open;
    $('main').inert = open;
    menuToggle.setAttribute('aria-expanded',String(open));
    menuToggle.setAttribute('aria-label',open ? '关闭导航' : '打开导航');
    if (open) {
      requestAnimationFrame(() => menu.classList.add('visible'));
      $('a', menu).focus({preventScroll:true});
    } else if(next) {
      // Retain only the outgoing menu's picture until the cut is opaque.
      // Its controls have already been removed from keyboard navigation.
      root.classList.add('holding-menu');
      next.classList.add('entering');
    } else {
      menu.classList.remove('visible');
      menuTimer = setTimeout(() => { menu.hidden = true; },reduced.matches ? 0 : 360);
      if (restoreFocus) focusedBeforeMenu?.focus({preventScroll:true});
    }
    cue(open ? 'open' : 'close');
  }
  menuToggle.addEventListener('click', () => {
    const open = !root.classList.contains('menu-open');
    setMenu(open,!open);
  });
  // Leave the live page in place until the print fills the screen. Nothing
  // copies a live video, a canvas, or an SVG reference tree on a chapter cut.
  let sheet, projection, cutTimeout, entry;
  function showChapter(){
    if(!entry||entry.landed||location.hash!==entry.hash)return;
    const e=entry;
    releaseMenuPrint();
    e.landed=true;
    if(history.state?.folioPending===e.hash)history.replaceState(null,'',e.hash);
    clearTimeout(e.timer);
    if(e.focus){
      const old=e.target.getAttribute('tabindex');
      e.target.tabIndex=-1;
      e.target.focus({preventScroll:true});
      if(old===null)e.target.removeAttribute('tabindex');
      else e.target.setAttribute('tabindex',old);
    }
    window.scrollTo({top:e.target.offsetTop,behavior:'instant'});
    measure();
    scroll();
    document.dispatchEvent(new CustomEvent('folio:land',{detail:{id:e.target.id,delay:e.delay}}));
  }
  function endCut(event) {
    if(!sheet&&!projection&&!entry)return;
    // Let a second navigation click retarget this cut without briefly
    // mounting the chapter that the visitor has already skipped.
    if(event?.type==='pointerdown'&&event.target.closest?.('a[href^="#"]')&&event.button===0)return;
    clearTimeout(cutTimeout);
    if(entry) {
      clearTimeout(entry.timer);
      if(!entry.landed&&!['popstate','pagehide','retarget'].includes(event?.type)){
        entry.delay=0;
        showChapter();
      }
    }
    releaseMenuPrint();
    const target=entry?.target;
    const settle=!event&&target&&location.hash===entry.hash;
    entry=null;
    projection?.();
    projection=null;
    sheet?.remove();
    sheet=null;
    root.classList.remove('chapter-turn');
    if(settle){
      const y=Math.min(root.scrollHeight-innerHeight,target.offsetTop);
      if(Math.abs(scrollY-y)>1&&Math.abs(scrollY-y)<86)window.scrollTo({top:y,behavior:'instant'});
    }
  }
  function moveFar(event,anchor,target) {
    if(event.defaultPrevented||event.button||event.ctrlKey||event.altKey||event.shiftKey||event.metaKey)return false;
    const pending=entry&&!entry.landed&&history.state?.folioPending===entry.hash;
    endCut({type:'retarget'});
    const distance=target.offsetTop-scrollY;
    if(pending && Math.abs(distance)<innerHeight*.46)history.replaceState(null,'',anchor.hash);
    if(reduced.matches || Math.abs(distance)<innerHeight*.46 || !document.body.animate || typeof ChapterCut==='undefined')return false;
    sheet=document.createElement('div');
    sheet.className='chapter-sheet cinematic';
    sheet.setAttribute('aria-hidden','true');
    sheet.inert=true;
    try {
      const open=root.classList.contains('menu-open');
      if(open)setMenu(false,false,$$('a',menu).find(a=>a.hash===anchor.hash));
      document.body.append(sheet);
      root.classList.remove('follow-links');
      root.classList.add('chapter-turn');
      $$('.reveal',target).forEach(el=>el.classList.add('is-visible'));
      const hash=anchor.hash;
      const back=distance<0;
      const covered=innerWidth<700?393:434;
      entry={target,hash,landed:false,focus:open||event.detail===0,delay:(back?518:556)-covered};
      projection=ChapterCut.play(sheet,target,back,endCut);
      if(pending)history.replaceState({folioPending:hash},'',hash);
      else if(location.hash!==hash)history.pushState({folioPending:hash},'',hash);
      event.preventDefault();
      entry.timer=setTimeout(showChapter,covered);
      cutTimeout=setTimeout(endCut,1460);
      cue('cut',sections.indexOf(target));
      return true;
    }catch {endCut();return false;}
  }
  for(const type of ['wheel','touchmove','pointerdown','keydown','resize'])addEventListener(type,endCut,{passive:true});
  addEventListener('popstate',e=>{
    if(entry)endCut(e);
    // On Forward the browser restores the old scroll position *after*
    // popstate. Only correct an entry that never finished its first landing.
    const hash=e.state?.folioPending;
    if(!hash)return;
    requestAnimationFrame(()=>{
      if(entry||location.hash!==hash||history.state?.folioPending!==hash)return;
      const target=sections.find(s=>'#'+s.id===hash);
      if(!target)return;
      entry={hash,target,delay:0};
      showChapter();
      entry=null;
    });
  });
  reduced.addEventListener('change',endCut);
  addEventListener('pagehide',endCut);
  addEventListener('beforeprint',endCut);

  // Smoothness belongs to the adjacent jump, not to later keyboard focus or Back.
  let followTimeout;
  function releaseScroll() {
    clearTimeout(followTimeout);
    root.classList.remove('follow-links');
  }
  document.addEventListener('scrollend',releaseScroll);
  document.addEventListener('folio:overlay',releaseScroll);
  document.addEventListener('click', e => {
    const anchor = e.target.closest('a[href]');
    if (!anchor) return;
    const chapter=sections.find(s=>'#'+s.id===anchor.hash);
    if (chapter && moveFar(e,anchor,chapter)) return;
    if (root.classList.contains('menu-open')) setMenu(false);
    if (anchor.hasAttribute('download')) cue('download');
    if (chapter) {
      // A direct link should start at its chapter. Animate in-page navigation
      // only after a visitor follows a link.
      root.classList.add('follow-links');
      clearTimeout(followTimeout);
      followTimeout=setTimeout(releaseScroll,1400);
      cue('jump');
      if (location.hash === anchor.hash) {
        e.preventDefault();
        $(anchor.hash)?.scrollIntoView({block:'start'});
      }
    }
  });
  addEventListener('keydown', e => {
    if (!root.classList.contains('menu-open')) return;
    if (e.key === 'Escape') {
      setMenu(false,true);
      return;
    }
    if (e.key === 'Tab') {
      const first = $('.identity',nav);
      const last = $$('a',menu).at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  });
  matchMedia('(min-width: 851px)').addEventListener('change', e => {
    if (e.matches && root.classList.contains('menu-open')) setMenu(false);
  });

  // Route the callout through the free space to the right of the chosen
  // contact method. On narrow screens the fingertip alone acknowledges it.
  const contact=$('#contact');
  const thread=$('.contact-thread',contact);
  const light=$('.touch-light',contact);
  const copyButtons=$$('[data-copy]',contact);
  let currentLink, hoverLink, focusLink, heldLink, acknowledgement;
  function pointTo(button,update=false) {
    if(!update && button===currentLink) return;
    currentLink=button;
    if(!button || innerWidth<=680) {thread.classList.remove('focused');return;}
    const rootRect=contact.getBoundingClientRect();
    const start=light.getBoundingClientRect(),end=button.getBoundingClientRect();
    const sx=start.left+start.width/2-rootRect.left,sy=start.top+start.height/2-rootRect.top;
    const x=end.right+10-rootRect.left, y=end.top+end.height/2-rootRect.top;
    const width=sx-x, dist=Math.abs(y-sy);
    if(width<43) {thread.classList.remove('focused');return;}
    const sign=y>sy?1:-1;
    const run=Math.min(width*.21,37), radius=Math.min((width-run)*.38,dist*.5);
    const d='M'+sx+' '+sy+'h-'+run+'l-'+radius+' '+radius*sign+
      'V'+(y-radius*sign)+'L'+(sx-run-radius*2)+' '+y+'H'+x;
    $$('path',thread).forEach(path=>path.setAttribute('d',d));
    const endpoint=$('circle',thread);
    endpoint.setAttribute('cx',x);
    endpoint.setAttribute('cy',y);
    thread.classList.add('focused');
  }
  const refreshContact=()=>pointTo(heldLink||focusLink||hoverLink);
  copyButtons.forEach(button=>{
    const row=button.parentElement;
    row.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='mouse')return;
      hoverLink=button;
      refreshContact();
    });
    row.addEventListener('pointerleave',()=>{hoverLink=null;refreshContact();});
    row.addEventListener('focusin',e=>{
      if(e.target.matches(':focus-visible')) {focusLink=button;refreshContact();}
    });
    row.addEventListener('focusout',()=>{focusLink=null;refreshContact();});
  });
  addEventListener('resize',()=>{if(currentLink)pointTo(currentLink,true);},{passive:true});
  $('.contact-body',contact).addEventListener('transitionend',e=>{
    if(e.target===e.currentTarget && currentLink) pointTo(currentLink,true);
  });
  function acknowledge(button) {
    clearTimeout(acknowledgement);
    heldLink=button;
    refreshContact();
    restart(contact,'sent');
    acknowledgement=setTimeout(()=>{
      heldLink=null;
      contact.classList.remove('sent');
      refreshContact();
    },1410);
    button.classList.add('received');
  }
  async function copyContact(button) {
    const link = $('a',button.parentElement);
    const value = link.getAttribute('href').replace(/^(mailto|tel):/,'');
    const label = button.dataset.copy === 'email' ? '邮箱' : '电话';
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);
    } catch {
      const field = document.createElement('textarea');
      field.value = value;
      field.setAttribute('readonly','');
      field.style.cssText = 'position:fixed;top:0;left:-200vw;opacity:0';
      document.body.append(field);
      field.focus({preventScroll:true}); field.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      field.remove();
      button.focus({preventScroll:true});
      if (!ok) {
        const range = document.createRange();
        range.selectNodeContents(link);
        const sel = getSelection();
        sel.removeAllRanges(); sel.addRange(range);
        notify('已选中' + label + '，请手动复制');
        return;
      }
    }
    cue('copy');
    acknowledge(button);
    notify(label + '已复制');
    $('use',button).setAttribute('href','#i-check');
    clearTimeout(button.copyTimer);
    button.copyTimer = setTimeout(() => {
      $('use',button).setAttribute('href','#i-copy');
      button.classList.remove('received');
    },1800);
  }
  copyButtons.forEach(button => button.addEventListener('click', () => copyContact(button)));

  if ('ResizeObserver' in window) {
    new ResizeObserver(recalc).observe($('main'));
    new ResizeObserver(entries=>{
      headerHeight=entries[0].contentRect.height;
      schedule();
    }).observe(nav);
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',recalc,{passive:true});
  addEventListener('pageshow',measure);
  addEventListener('load',()=>document.fonts?.ready.then(recalc),{once:true});
  const target=sections.find(el=>'#'+el.id===location.hash);
  if(target && performance.getEntriesByType('navigation')[0]?.type==='navigate') {
    addEventListener('load',async()=>{
      await document.fonts?.ready;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(root.classList.contains('follow-links') || location.hash!=='#'+target.id) return;
        const shift=target.getBoundingClientRect().top;
        if(Math.abs(shift)>1 && Math.abs(shift)<85) target.scrollIntoView({behavior:'instant'});
      }));
    },{once:true});
  }
  const historyPanel=$('.history');
  const entries=$$('.job',historyPanel);
  // Track a common reading line across unequal entries without reflow.
  let inProfile=false;
  const markExperience=()=>{
    if(!inProfile)return;
    const rect=historyPanel.getBoundingClientRect();
    const line=clamp(innerHeight*.43-rect.top,0,rect.height);
    const positions=entries.map(el=>[el.offsetTop,el.offsetHeight]);
    historyPanel.style.setProperty('--elapsed',String(line/rect.height));
    entries.forEach((el,i)=>{
      const [top,size]=positions[i];
      el.classList.toggle('reading',line>=top && line<top+size);
    });
  };
  new IntersectionObserver(list=>{
    inProfile=list.at(-1).isIntersecting;
    markExperience();
  }).observe(historyPanel);
  watchScroll(markExperience);
  recalc();
  return { $, $$, clamp, two, icon, asset, reduced, fine, root, watchScroll, navPlan, reveal, restart, cue, notify, recalc };
})();
