'use strict';

(() => {
  const { $, $$, two, icon, clamp, reveal, restart, cue, reduced, fine } = Site;
  const captions = [
    '从零搭建电影、动漫与设计文字三个专项，构建 180+ 道评测题，围绕两个版本完成两轮评测。',
    '从三款竞品收敛到两款主测对象，组织同题对比，并在上线前复查杂色、帧率异常与模糊。',
    '按片段判断画面质量。团队三批次共有 565 条通过记录，其中 441 条达到优质及以上。',
    '把人像问题拆成 50+ 个标签，结合试评和复判，校准外包小组对同一问题的判断。',
    '固定首帧和提示词，完成三轮匿名对比，整理 50+ 个典型差异案例。',
    '把构图、光影和镜头变化写进视频描述，用正反样例培训标注员，辅以脚本质检。'
  ];
  const list = $('#work-list');
  const plate = $('#plate');
  const cover = $('.cover',plate);
  const stack = $('.cover-stack',plate);
  const label = $('.plate-label',plate);
  const caption = $('#plate-caption');
  const dialog = $('#case-dialog');
  const content = $('.detail-content',dialog);
  const scroller = $('.detail-scroll',dialog);
  const close = $('.close-case',dialog);
  let active = 0;
  let reading = -1;
  let enterTimer, closingTimer;
  let previewing=-1, progressFrame=0;
  let opener, dispose, returnPoint;
  const href = item => '#project/' + item.id;
  const path = item => Site.asset('assets/art/' + item.image + '.webp');
  const last = cases.length - 1;
  const move = step => (reading + step + cases.length) % cases.length;
  const indexFromHash = () => cases.findIndex(item => location.hash === href(item));
  const images = cases.map((item, i) => {
    if (!i) return $('img',stack);
    const img = new Image(1536,1024);
    img.alt = item.alt;
    img.decoding = 'async';
    return img;
  });
  function prepare(i) {
    const img = images[i];
    if (!img.hasAttribute('src')) img.src = path(cases[i]);
    return img;
  }
  list.innerHTML = cases.map((item,i) => `
    <a class="work-row project-link${i === 0 ? ' active' : ''}" href="${href(item)}" data-index="${i}" aria-haspopup="dialog">
      <span class="row-num">${two(i+1)}</span>
      <img class="mobile-thumb" src="${Site.asset('assets/index/'+item.image+'.webp')}" alt="" width="336" height="224" loading="lazy" decoding="async" fetchpriority="low">
      <span class="row-name">
        <small>${item.group} <span>${item.summary}</span></small>
        <strong>${item.name}</strong>
      </span>
      <span class="row-arrow">${icon('arrow','northeast')}</span>
    </a>`).join('');
  const rows = $$('.work-row',list);
  cover.setAttribute('aria-haspopup','dialog');
  // Some engines report zero movement for every PointerEvent. Compare client
  // coordinates as well, without changing the preview as rows scroll past.
  let previousX=-1,previousY=-1;
  document.addEventListener('pointermove',e=>{
    previousX=e.clientX;
    previousY=e.clientY;
  },{passive:true});
  rows.forEach((row,i) => {
    reveal(row,i*35);
    const enter = e => {
      if (!fine.matches || e.pointerType==='touch' || i === active || previewing===i) return;
      if (e.clientX===previousX && e.clientY===previousY && !e.movementX && !e.movementY) return;
      clearTimeout(enterTimer);
      previewing=i;
      prepare(i);
      enterTimer = setTimeout(() => {previewing=-1;select(i);},45);
    };
    row.addEventListener('pointermove',enter,{passive:true});
    row.addEventListener('pointerleave',() => {previewing=-1;clearTimeout(enterTimer);});
    row.addEventListener('focus',() => select(i));
    row.addEventListener('keydown',e => {
      if (!['ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? last : clamp(i+(e.key === 'ArrowUp' ? -1 : 1),0,last);
      const choice=rows[next];
      choice.focus({preventScroll:true});
      const edge=$('.site-nav').getBoundingClientRect().bottom+12;
      const rect=choice.getBoundingClientRect();
      const delta=rect.top<edge ? rect.top-edge : Math.max(0,rect.bottom-innerHeight+12);
      if (delta) window.scrollBy({top:delta,behavior:'instant'});
    });
  });
  if ('IntersectionObserver' in window) {
    const nearby = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      nearby.disconnect();
      if (navigator.connection?.saveData) return;
      images.forEach((img,i) => { if (i) {img.fetchPriority = 'low';prepare(i);} });
    },{rootMargin:'4% 0px'});
    nearby.observe(plate);
  }

  async function select(i, quiet = false) {
    if (i === active) return;
    const prev = active;
    active = i;
    const item = cases[i];
    const img = prepare(i);
    rows.forEach((row,n) => row.classList.toggle('active',n === i));
    if (!quiet) cue('select',i);
    label.innerHTML = '<span class="mono">' + two(i+1) + '</span><b>' + item.role.replace(/^生数科技实习 · /,'') + '</b>';
    caption.textContent = captions[i];
    restart(caption);
    restart($('figcaption',plate));
    cover.setAttribute('aria-label','查看' + item.name);
    cover.setAttribute('href',href(item));
    try { await img.decode(); } catch {}
    if (active !== i || !img.naturalWidth) return;
    const old = stack.lastElementChild;
    if (old === img) return;
    stack.replaceChildren(old);
    img.className = i > prev ? 'incoming' : 'incoming backward';
    stack.append(img);
    const release = () => {
      if (stack.lastElementChild === img) {
        old.remove();
        img.className = '';
      }
    };
    if (reduced.matches || list.closest('[hidden]')) release();
    else img.addEventListener('animationend',release,{once:true});
  }
  cover.addEventListener('pointermove',e => {
    if (!fine.matches || reduced.matches) return;
    const rect = cover.getBoundingClientRect();
    cover.style.setProperty('--cursor-x',clamp(e.clientX-rect.left,46,rect.width-46)+'px');
    cover.style.setProperty('--cursor-y',clamp(e.clientY-rect.top,46,rect.height-46)+'px');
  },{passive:true});

  function updateProgress() {
    progressFrame=0;
    const end=scroller.scrollHeight-scroller.clientHeight;
    const fraction=end>0 ? clamp(scroller.scrollTop/end) : 0;
    $('.reader-progress',dialog).style.transform='scaleX('+fraction.toFixed(4)+')';
  }
  function requestProgress() {
    if(!progressFrame) progressFrame=requestAnimationFrame(updateProgress);
  }
  const gallery=createProjectReel({list,rows,select,path});
  const develop=new IntersectionObserver(records=>{
    for(const record of records){
      if(record.isIntersecting&&content.contains(record.target)){
        record.target.classList.add('developed');
        develop.unobserve(record.target);
      }
    }
  },{root:scroller,rootMargin:'0px 0px -7% 0px'});
  scroller.addEventListener('scroll',requestProgress,{passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(requestProgress).observe(content);
  const actionNames=['看字形偏差','逐帧检查缺陷','查看数据分布','放大人像细节','开始同题盲评','比较两种标注'];
  function impressions(i,step=1,delay=0){
    if(reduced.matches||!content.animate)return;
    const head=$('h2',content);
    head.setAttribute('aria-label',cases[i].name);
    setProjectType(head,step,delay+35);
    const dy=step*25;
    const place=(el,lag,dist=dy)=>{
      if(!el)return;
      el.animate([
        {opacity:0,transform:'translateY('+dist+'px)',clipPath:'inset(0 0 98% 0)'},
        {opacity:1,transform:'none',clipPath:'inset(-5% -5% -5% -5%)'}
      ],{duration:482,easing:'cubic-bezier(.2,.74,.08,1)',fill:'backwards',delay:delay+lag});
    };
    place($('.overline',content),0,17);
    place($('.case-intro h3',content),110);
    place($('.case-intro p',content),144);
    $$('.facts dd',content).forEach((el,n)=>{
      setProjectType(el,step,delay+177+n*54);
      place(el.previousElementSibling,254+n*54,13);
    });
    place($('.case-skip',content),329,18);
    place($('.case-image figcaption',content),240,8);
    const indexEl=$('.detail-index',dialog);
    indexEl.getAnimations().forEach(a=>a.cancel());
    place(indexEl,0,step*23);
  }
  // A single print follows the reader from the mounting gate to the article.
  // This layer lives in the native dialog so focus and Esc keep working.
  let passage;
  function finishTravel(){
    const p=passage;
    if(!p)return;
    passage=null;
    p.animations.forEach(a=>a.cancel());
    p.photo?.remove();
    p.target.style.visibility='';
    dialog.classList.remove('exposing');
  }
  function travel(i,out=false){
    finishTravel();
    if(reduced.matches||!dialog.animate)return;
    const target=$('.case-image img',content);
    const origin=gallery.origin(i,opener);
    const a=origin?.getBoundingClientRect();
    const b=target.getBoundingClientRect();
    const usable=a && a.width>1 && a.top<innerHeight-12 && a.bottom>68;
    const crop=usable?'inset('+[a.top,innerWidth-a.right,innerHeight-a.bottom,a.left].map(v=>Math.max(0,v)+'px').join(' ')+')':'inset(99% 0 0 0)';
    const duration=out?510:795;
    const turn=out?'cubic-bezier(.6,0,.23,1)':'cubic-bezier(.61,.005,.17,1)';
    const animations=[];
    const run=(el,frames,options={})=>{
      const anim=el.animate(out?frames.slice().reverse():frames,{duration,easing:turn,fill:'both',...options});
      animations.push(anim);return anim;
    };
    const master=run(dialog,[{clipPath:crop},{clipPath:'inset(0px 0px 0px 0px)'}],{duration:out?duration:duration-60});
    let photo;
    if(usable&&target.naturalWidth){
      photo=target.cloneNode();
      photo.removeAttribute('width');photo.removeAttribute('height');photo.className='travel-print';
      photo.alt='';
      const srcPos=getComputedStyle(origin.matches('img')?origin:$('img',origin)).objectPosition;
      const destPos=getComputedStyle(target).objectPosition;
      dialog.append(photo);
      target.style.visibility='hidden';
      const box=(r,pos)=>({transform:'translate3d('+r.left+'px,'+r.top+'px,0)',width:r.width+'px',height:r.height+'px',objectPosition:pos,opacity:1});
      const atStart=box(a,srcPos);
      // Keep the entire photographic surface visible when a reader exits
      // from an exhibit several screens down, where the top photo is gone.
      if(b.bottom<55||b.top>innerHeight){
        run(photo,[atStart,{...atStart,transform:atStart.transform+' scale(1.24)',opacity:0}]);
      }else {
        const atEnd=box(b,destPos);
        const full=a.width>innerWidth*.23;
        if(full){
          const opening={
            width:Math.min(innerWidth*.91,Math.max(a.width,b.width)*1.29),
            height:Math.min(innerHeight*.83,Math.max(a.height,b.height)*1.12)
          };
          opening.left=clamp((a.left+b.left)*.5+(a.width+b.width)*.25-opening.width*.5,0,innerWidth-opening.width);
          opening.top=clamp((a.top+b.top)*.5+(a.height+b.height)*.25-opening.height*.5,0,innerHeight-opening.height);
          run(photo,[atStart,box(opening,destPos),atEnd]);
        }else run(photo,[atStart,atEnd]);
      }
    }
    if(!out)impressions(i,1,usable?303:176);
    else {
      for(const el of $$('.case-heading,.case-intro,.case-image figcaption,.detail-bar,.exhibition,.detail-steps',dialog)){
        run(el,[{opacity:0},{opacity:1}],{duration:172,easing:'ease-out'});
      }
    }
    passage={photo,target,animations};
    const tail=animations.at(-1)||master;
    if(!out)tail.onfinish=()=>{if(passage?.animations===animations)finishTravel();};
  }
  function interrupt() {
    if(!dialog.classList.contains('leaving'))finishTravel();
  }
  for(const type of ['wheel','pointerdown','keydown','touchmove','resize'])window.addEventListener(type,interrupt,{capture:true,passive:true});
  content.addEventListener('click',event=>{
    if(!event.target.closest('.case-skip'))return;
    interrupt();
    const figure=$('.exhibition',content);
    const y=figure.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop;
    const pad=clamp((scroller.clientHeight-figure.offsetHeight)/2,14,100);
    figure.tabIndex=-1;
    figure.focus({preventScroll:true});
    scroller.scrollTo({top:y-pad,behavior:reduced.matches?'instant':'smooth'});
    cue('jump',reading);
  });
  // Feather the next print underneath the grabbed one. A release that
  // doesn't meet the threshold springs back to the exact original crop.
  let stroke, previewTimer;
  const glimpse=(step,x,held=false)=>{
    if(reduced.matches||!dialog.open||dialog.classList.contains('leaving'))return;
    const fig=$('.case-window',content);
    const i=move(step);
    const src=prepare(i).src;
    fig.style.setProperty('--preview','url("'+src+'")');
    fig.style.setProperty('--next-align',i===1?'94%':'50%');
    fig.style.setProperty('--seam',step>0?'100%':'0%');
    fig.style.setProperty('--pull',x+'px');
    fig.style.setProperty('--sample','1');
    fig.classList.toggle('held',held);
    fig.classList.add('peeking');
  };
  function flatten(){
    clearTimeout(previewTimer);
    const fig=$('.case-window',content);
    if(!fig)return;
    fig.classList.remove('held','peeking');
    fig.style.removeProperty('--pull');
    fig.style.removeProperty('--sample');
  }
  $$('.step-previous,.step-next',dialog).forEach(el=>{
    const hoverPreview=()=>{
      if(!fine.matches||stroke||reduced.matches||outgoing||passage)return;
      clearTimeout(previewTimer);
      previewTimer=setTimeout(()=>{
        const step=el.matches('.step-next')?1:-1;
        const r=$('.case-window',content)?.getBoundingClientRect();
        if(r&&r.bottom>120)glimpse(step,-step*r.width*.15);
      },167);
    };
    el.addEventListener('pointerenter',hoverPreview);
    el.addEventListener('pointerleave',()=>{if(!stroke)flatten();});
  });
  content.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!e.target.closest('.case-image'))return;
    stroke={x:e.clientX,y:e.clientY,id:e.pointerId};
    content.setPointerCapture(e.pointerId);
  });
  const abort=()=>{
    if(!stroke)return;
    flatten();
    stroke=undefined;
  };
  content.addEventListener('pointermove',e=>{
    if(stroke?.id!==e.pointerId)return;
    const x=e.clientX-stroke.x,y=e.clientY-stroke.y;
    if(Math.abs(y)>10&&Math.abs(y)>Math.abs(x))return abort();
    if(Math.abs(x)>8){
      if(!reduced.matches)glimpse(x<0?1:-1,clamp(x*.68,-195,195),true);
    }
  });
  content.addEventListener('pointerup',e=>{
    if(stroke?.id!==e.pointerId)return;
    const x=e.clientX-stroke.x;
    if(Math.abs(x)>Math.min(innerWidth*.15,80))swap(Math.sign(-x));
    else abort();
  });
  content.addEventListener('pointercancel',e=>{if(stroke?.id===e.pointerId)abort();});
  content.addEventListener('lostpointercapture',e=>{
    if(e.target===content && stroke?.id===e.pointerId)abort();
  });
  function render(i) {
    finishTravel();abort();
    clearTimeout(previewTimer);
    develop.disconnect();
    dispose?.();
    const item = cases[i];
    const facts = item.facts.map(([v,label]) => '<div><dt>' + label + '</dt><dd>' + v + '</dd></div>').join('');
    const steps = item.steps.map(([head,body]) => '<section><h3>' + head + '</h3><p>' + body + '</p></section>').join('');
    $('.detail-index',dialog).textContent = two(i+1)+' / '+two(cases.length);
    $('.detail-label',dialog).innerHTML = '<span>'+item.group+'</span><span class="detail-slash">   /   </span><span>'+item.category+'</span>';
    content.innerHTML = `
      <div class="case-lead">
        <div class="case-heading">
          <div class="overline">${item.role}</div>
          <h2 id="case-title" tabindex="-1">${item.name}</h2>
        </div>
        <figure class="case-image">
          <div class="case-window"><img src="${path(item)}" alt="${item.alt}" width="1536" height="1024" draggable="false"></div>
          <figcaption>AI 概念配图 · 非项目样本</figcaption>
        </figure>
        <div class="case-intro">
          <h3>${item.title}</h3><p>${item.lead}</p>
          ${facts ? '<dl class="facts" style="--fact-count:'+item.facts.length+'">'+facts+'</dl>' : ''}
          <button type="button" class="case-skip">${actionNames[i]}<i>${icon('arrow','south')}</i></button>
        </div>
      </div>
      <div class="exhibition" hidden></div>
      <div class="detail-steps">${steps}</div>
      <p class="delivery"><strong>交付内容</strong>${item.delivery}</p>
      <p class="fact-note">${item.note}</p>`;
    dispose=drawExhibit($('.exhibition',content),item.id);
    $$('.detail-steps section',content).forEach(el=>develop.observe(el));
    $$('.step-previous, .case-prev',dialog).forEach(el=>el.setAttribute('aria-label','上一个项目 ' + cases[move(-1)].name));
    $$('.step-next, .case-next',dialog).forEach(el=>el.setAttribute('aria-label','下一个项目 ' + cases[move(1)].name));
  }
  function read(i, turning=false) {
    if (i < 0 || i > last) return;
    clearTimeout(closingTimer);
    dialog.classList.remove('leaving');
    const fresh = !dialog.open;
    reading = i;
    render(i);
    if (fresh) {
      returnPoint = history.state?.folioCase ? history.state.position : null;
      if (!opener) opener = document.activeElement;
      dialog.showModal();
      close.focus({preventScroll:true});
      cue('open',i);
    } else {
      if(!turning) restart(content);
      scroller.focus({preventScroll:true});
      cue('select',i);
    }
    // A closed dialog has no scroll box. Reset only after showModal restores it.
    scroller.scrollTo({top:0,behavior:'instant'});
    requestProgress();
    select(i,true);
    gallery.stop(i);
    if(fresh)travel(i);
    document.title = cases[i].name + ' · 林令军';
    document.dispatchEvent(new Event('folio:overlay'));
  }
  function done() {
    if (!dialog.open) return;
    stopTurn();
    const point=returnPoint;
    // Some engines restore the section's hash instead of the scrolled position.
    const restorePosition=()=>{
      if(!point || location.hash!==point.hash || innerWidth!==point.width || Math.abs(innerHeight-point.height)>110)return;
      if(Math.abs(scrollY-point.y)>1) window.scrollTo({top:point.y,behavior:'instant'});
    };
    const hide = () => {
      const current=gallery.focus(reading);
      const box=current.getBoundingClientRect();
      const inList=opener?.closest('.work-row') && box.top>$('.site-nav').offsetHeight-4 && box.bottom<innerHeight+4;
      dialog.classList.remove('leaving');
      finishTravel();
      dialog.close();
      dispose?.();
      dispose=null;
      reading = -1;
      const restore=opener && opener!==document.body && !opener.closest('.reel') && !inList ? opener : current;
      restore.focus({preventScroll:true});
      restorePosition();
      // A same-document history traversal can transfer focus back to the
      // fragment after the popstate handler has closed the reader.
      requestAnimationFrame(()=>{
        if(dialog.open)return;
        if(document.activeElement===document.body) restore.focus({preventScroll:true});
        restorePosition();
      });
      opener = null;
      document.title = initialTitle;
      Site.recalc();
      document.dispatchEvent(new Event('folio:overlay'));
    };
    clearTimeout(closingTimer);
    cue('close');
    if (reduced.matches) hide();
    else {
      dialog.classList.add('leaving');
      requestAnimationFrame(()=>{if(dialog.classList.contains('leaving')) restorePosition();});
      travel(reading,true);
      closingTimer = setTimeout(hide,515);
    }
  }
  function requestClose() {
    finishTravel();
    if (dialog.classList.contains('leaving')) return;
    if (history.state?.folioCase) history.back();
    else {
      history.replaceState(null,'','#work');
      done();
      $('#work').scrollIntoView({behavior:'instant'});
    }
  }
  let outgoing, turnTimer, shutter;
  function stopTurn() {
    clearTimeout(turnTimer);
    outgoing?.remove();
    shutter?.remove();
    shutter=null;
    outgoing=null;
  }
  function exposeNext(step){
    if(!outgoing||reduced.matches)return;
    const oldFrame=$('.case-window',outgoing);
    const newFrame=$('.case-window',content);
    const r=oldFrame.getBoundingClientRect(), dest=newFrame.getBoundingClientRect();
    if(Math.abs(r.top-dest.top)>6||Math.abs(r.height-dest.height)>6){
      // When leaving a live demonstration, keep its last frame exposed
      // until the next print travels across it. Land on the new crop.
      impressions(reading,step,182);
      const bounds=scroller.getBoundingClientRect();
      const poster=$('img',newFrame);
      const photo=poster.cloneNode();
      const mat=document.createElement('div');
      mat.inert=true;
      mat.setAttribute('aria-hidden','true');
      mat.className='case-rush';
      const x=dest.left-bounds.left,y=dest.top-bounds.top;
      const width=bounds.width,height=bounds.height;
      Object.assign(mat.style,{top:bounds.top+'px',left:bounds.left+'px',width:width+'px',height:height+'px',background:'#153cc8'});
      Object.assign(photo.style,{left:x+'px',top:y+'px',width:dest.width+'px',height:dest.height+'px',objectPosition:getComputedStyle(poster).objectPosition});
      photo.alt='';photo.loading='eager';
      mat.append(photo);dialog.append(mat);shutter=mat;
      const start=step>0?'inset(0% 0% 0% 100%)':'inset(0% 100% 0% 0%)';
      const end='inset('+y+'px '+(width-x-dest.width)+'px '+(height-y-dest.height)+'px '+x+'px)';
      const zoom=Math.max(width/dest.width,height/dest.height)*1.06;
      const origin='translate('+(width/2-x-dest.width/2)+'px,'+(height/2-y-dest.height/2)+'px) scale('+zoom+')';
      const ease='cubic-bezier(.51,.02,.16,1)';
      mat.animate([{clipPath:start,easing:ease},{offset:.4,clipPath:'inset(0% 0% 0% 0%)',easing:ease},{clipPath:end}],{duration:593,fill:'both'});
      photo.animate([{transform:origin},{offset:.4,transform:origin,easing:ease},{transform:'none'}],{duration:593,fill:'both'});
      return;
    }
    // Clear the words before the wipe crosses them, so a title or metric
    // can never be assembled from halves of two different projects.
    for(const el of $$('.case-heading,.case-intro,.case-image figcaption,.exhibition,.detail-steps,.delivery,.fact-note',outgoing)){
      el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateX('+step*-17+'px)'}],
        {duration:164,easing:'ease-out',fill:'both'});
    }
    impressions(reading,step,188);
    const art=$('img',oldFrame);
    const next=$('img',newFrame);
    const gap=Math.abs(parseFloat(getComputedStyle(oldFrame).getPropertyValue('--pull'))||0);
    const layer=document.createElement('div');
    layer.className='case-rush';
    layer.inert=true;layer.setAttribute('aria-hidden','true');
    Object.assign(layer.style,{left:dest.left+'px',top:dest.top+'px',width:dest.width+'px',height:dest.height+'px'});
    dialog.append(layer);
    oldFrame.style.visibility='hidden';
    shutter=layer;
    const crop=getComputedStyle(art).objectPosition;
    // The outgoing paper would otherwise show through the slots. Use a
    // matching print for the incoming frame, synchronized with the lead.
    const under=next.cloneNode();
    under.alt='';
    under.style.objectPosition=getComputedStyle(next).objectPosition;
    layer.append(under);
    const lines=[0,19,53,81,100];
    const easing='cubic-bezier(.5,0,.15,1)';
    for(let i=0;i<4;i++){
      const img=art.cloneNode();
      img.className='';img.alt='';
      img.style.objectPosition=crop;
      const ink=document.createElement('b');
      const left=lines[i], right=lines[i+1];
      const delay=(step>0?3-i:i)*28;
      const mask='inset(0 '+(100-right-.15)+'% 0 '+(left-.15)+'%)';
      const direction=(i%2?-1:1)*step;
      layer.append(ink,img);
      for(const el of [ink,img]){
        const trail=el===ink;
        el.style.clipPath=mask;
        const offset=-step*gap;
        el.animate([
          {transform:'translateX('+offset+'px)',opacity:trail ? .76 : 1},
          {transform:'translate('+offset+'px,'+direction*102+'%)',opacity:trail ? .21 : 1}
        ],{duration:436,delay:delay+(trail?42:0),easing,fill:'both'});
      }
    }
    for(const frame of [under,next])frame.animate([{transform:'scale(1.18) translateX('+step*3+'%)'},{transform:'none'}],
      {duration:760,easing:'cubic-bezier(.18,.69,.15,1)'});
  }
  function retainPage(step) {
    // The previous article is a short-lived, inert visual layer. Copy the
    // canvases before disposing their renderers, and retain its scroll position.
    const previous=scroller.cloneNode(true);
    previous.className='page-proof';
    previous.removeAttribute('tabindex');
    $$('[id]',previous).forEach(el=>el.removeAttribute('id'));
    previous.setAttribute('aria-hidden','true');
    previous.inert=true;
    const canvases=$$('canvas',scroller);
    $$('canvas',previous).forEach((copy,i)=>{
      const source=canvases[i];
      if(!source.width || !source.height || source.hidden)return;
      try {copy.getContext('2d')?.drawImage(source,0,0);} catch {}
    });
    const veil=document.createElement('div');
    veil.className='outgoing-page'+(step<0?' backward':'');
    veil.setAttribute('aria-hidden','true');
    veil.inert=true;
    veil.style.top=scroller.offsetTop+'px';
    veil.style.width=scroller.clientWidth+'px';
    veil.append(previous);
    dialog.append(veil);
    previous.scrollTop=scroller.scrollTop;
    outgoing=veil;
    previous.addEventListener('animationend',e=>{
      if(e.target===previous && outgoing===veil)stopTurn();
    });
    turnTimer=setTimeout(stopTurn,610);
  }
  function swap(step) {
    if(!dialog.open || dialog.classList.contains('leaving'))return;
    finishTravel();
    const i=move(step);
    stopTurn();
    if(!reduced.matches)retainPage(step);
    history.replaceState(history.state,'',href(cases[i]));
    read(i,true);
    exposeNext(step);
  }
  const initialTitle = document.title;
  document.addEventListener('click',e => {
    const link = e.target.closest('a[href^="#project/"]');
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button) return;
    const i = cases.findIndex(item => href(item) === link.hash);
    if (i < 0) return;
    e.preventDefault();
    opener = link;
    const position={hash:location.hash,y:scrollY,width:innerWidth,height:innerHeight};
    history.pushState({folioCase:true,position},'',link.hash);
    read(i);
  });
  close.addEventListener('click',requestClose);
  dialog.addEventListener('cancel',e => { e.preventDefault();requestClose(); });
  dialog.addEventListener('click',e => {
    if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) requestClose();
  });
  $$('.step-previous, .case-prev',dialog).forEach(el=>el.addEventListener('click',() => swap(-1)));
  $$('.step-next, .case-next',dialog).forEach(el=>el.addEventListener('click',() => swap(1)));
  dialog.addEventListener('keydown',e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      swap(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  function route() {
    const i = indexFromHash();
    if (i >= 0) {
      if (i !== reading || dialog.classList.contains('leaving')) read(i);
    } else if (reading >= 0 && !dialog.classList.contains('leaving')) done();
  }
  window.addEventListener('hashchange',route);
  window.addEventListener('popstate',route);
  route();
  Site.recalc();
})();
