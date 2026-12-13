'use strict';

// A continuous strip. The sixth mount crosses the back of the arc out of view.
// The mouse, touch, trackpad, and calibration rail share one physical position.
function createProjectReel({list,rows,select,path}) {
  const { $, $$, two, reduced, fine, clamp, icon, cue }=Site;
  const root=$('#work'), body=$('.projects-body',root);
  const modes=$$('.project-view button',root);
  const n=cases.length;
  const mod=x=>(x%n+n)%n;
  const near=(i,ref)=>ref+(mod(i-ref+n/2)-n/2);
  const jump=i=>'#project/'+cases[i].id;
  const reel=document.createElement('div');
  reel.className='reel';
  const subjects=['专项评测','版本评测','训练数据','人像评测','同题盲评','美学标注'];
  const pictures=cases.map((item,i)=>`
    <a class="mount" data-plate="${i}" href="${jump(i)}" draggable="false" aria-haspopup="dialog" tabindex="-1">
      <img src="${path(item)}" alt="${item.alt}" width="1536" height="1024" draggable="false" loading="lazy" decoding="async">
      <span class="film-light"></span>
      <span class="mount-open" aria-hidden="true">${icon('arrow','northeast')}</span>
    </a>`).join('');
  reel.innerHTML=`
    <div class="reel-theatre" role="region" aria-roledescription="轮播" aria-label="项目画廊，横向拖动或用方向键切换">
      <div class="reel-film">${pictures}</div>
      <div class="reel-aperture" aria-hidden="true">
        <i></i><i></i><i></i><i></i>
        <div class="gate-meta mono">FIG. <span>01</span></div>
        <div class="gate-credit">概念配图</div>
      </div>
    </div>
    <div class="reel-foot">
      <button type="button" class="reel-arrow prev" aria-label="上一个项目">${icon('arrow','reverse')}</button>
      <div class="reel-focus" aria-live="polite" aria-atomic="true">
        <div class="reel-meta"><span class="mono"></span><b></b></div>
        <a class="reel-name" href="${jump(0)}" aria-haspopup="dialog"><span></span>${icon('arrow','northeast')}</a>
      </div>
      <button type="button" class="reel-arrow next" aria-label="下一个项目">${icon('arrow')}</button>
    </div>
    <div class="reel-control">
      <span class="rail-count mono"><b>01</b><i></i>06</span>
      <div class="reel-scale" role="group" aria-label="按专项选择">
        <canvas class="rail-exposure" aria-hidden="true"></canvas>
        <div class="perforations"></div><div class="needle"></div>
        ${cases.map((item,i)=>`<button type="button" aria-label="${subjects[i]} · ${item.name}"><span>${subjects[i]}</span></button>`).join('')}
      </div>
      <span class="reel-drag">${icon('arrow','reverse')}左右拖动${icon('arrow')}</span>
    </div>`;
  body.before(reel);
  const stage=$('.reel-theatre',reel), strip=$('.reel-film',stage), mounts=$$('.mount',stage);
  const ticks=$$('.reel-scale button',reel), scale=$('.reel-scale',reel);
  const title=$('.reel-name',reel), meta=$('.reel-meta',reel), count=$('.rail-count b',reel);
  const focus=$('.reel-focus',reel), serial=$('.gate-meta span',stage);
  const prev=$('.prev',reel), next=$('.next',reel);
  const traces=exposeProjectPrints(mounts);
  const rule=$('.rail-exposure',reel), marks=rule.getContext('2d');
  let needleCount=84, pulse=0, trigger=0, camera=0, landing=0;
  function markTicks(fraction){
    if(motionless||!marks)return;
    const w=rule.width, h=rule.height;
    marks.clearRect(0,0,w,h);
    const px=h/29;
    for(let i=0;i<=needleCount;i++){
      const d=i/needleCount-fraction;
      const dist=Math.abs(d)*needleCount;
      const a=clamp(1-dist/9)**2;
      const expansion=a*(3+pulse*(8+Math.cos(dist*.85)*3));
      const x=Math.round(i*w/needleCount);
      const height=(i%(needleCount/12)?4.8:9)+expansion;
      marks.fillStyle=a>.055?'rgba(12,60,242,'+(.45+a*.55)+')':'rgba(23,25,27,.39)';
      marks.fillRect(x,Math.round((23-height*.82)*px),Math.max(1,Math.round(px)),Math.round(height*px));
    }
  }
  function printAfter(delay=0,force=false){
    clearTimeout(trigger);
    if(motionless||rail||busy)return;
    trigger=setTimeout(()=>{
      const r=stage.getBoundingClientRect();
      if(inside&&!busy&&!rail&&r.bottom>0&&r.top<innerHeight&&Math.abs(speed)<.35&&!drag?.on){
        traces.play(index,performance.now(),force);
      }
    },Math.max(delay,landing-performance.now()));
  }
  document.addEventListener('folio:land',e=>{
    if(e.detail?.id==='work'){
      landing=performance.now()+(e.detail.delay||0)+80;
      printAfter(0,true);
    }
  });
  let index=-1,position=0,goal=0,speed=0,tilt=0,roll=0,rail=false,drag,inside=false;
  let raf=0,t0=0,blockClick=0,scrollProgress=1,hover=0,hoverY=0,swipeTimer,rotateId=0;
  let motionless=reduced.matches;
  let busy=false;
  const animate=(el,keys,duration,delay=0,easing='cubic-bezier(.18,.8,.19,1)')=>{
    if(motionless || !el.animate) return;
    const a=el.animate(keys,{duration,delay,easing,fill:'backwards'});
    a.onfinish=()=>a.cancel();
    return a;
  };
  const running=new Set();
  function fly(el,keys,time,delay=0) {
    const anim=animate(el,keys,time,delay);
    if(!anim)return;
    running.add(anim);
    anim.onfinish=()=>{running.delete(anim);anim.cancel()};
  }
  function label(i,direction,quiet) {
    if (i===index) return;
    const previous=index;
    index=i;
    const item=cases[i];
    select(i,true);
    serial.textContent=count.textContent=two(i+1);
    $('span',meta).textContent=item.group;
    $('b',meta).textContent=item.summary;
    const caption=$('span',title);
    caption.textContent=item.name;
    title.href=jump(i);
    title.setAttribute('aria-label',item.name);
    for(let k=0;k<n;k++){
      const on=k===i;
      mounts[k].setAttribute('aria-label',(on?'打开':'选中')+cases[k].name);
      mounts[k].classList.toggle('front',on);
      mounts[k].setAttribute('aria-hidden',String(!on));
      ticks[k].setAttribute('aria-pressed',String(on));
    }
    traces.clear();
    if(previous<0||quiet||rail)return;
    cue('select',i);
    if(motionless)return;
    pulse=1;
    const y=direction>0?1:-1;
    for(const e of [title,meta,count])e.getAnimations().forEach(a=>{if(a instanceof Animation && !a.transitionProperty)a.cancel()});
    setProjectType(caption,y,0);
    animate($('svg',title),[{opacity:0,transform:'translate3d(-8px,8px,0)'},{opacity:1,transform:'none'}],390,161);
    animate(meta,[{opacity:0,transform:'translateX('+y*18+'px)'},{opacity:1,transform:'none'}],420,25);
    animate(count,[{transform:'translateY('+y*8+'px)',opacity:0},{transform:'none',opacity:1}],325);
  }
  // Project each mount onto a receding arc. Adjacent edges are separated by
  // the same aperture gap at every fractional position, including halfway.
  let width=0, height=0, gap=0;
  function measure() {
    if(rail)return;
    width=strip.offsetWidth;
    height=strip.offsetHeight;
    gap=clamp(width*.048,15,51);
    needleCount=innerWidth<=680?48:84;
    const k=Math.min(2,devicePixelRatio);
    rule.width=Math.round(scale.offsetWidth*k);
    rule.height=Math.round(29*k);
  }
  function render(quiet=false) {
    if(rail||!width)return;
    const central=Math.round(position), idx=mod(central);
    const deltaIndex=index<0?0:central-near(index,central);
    label(idx,Math.sign(speed)||Math.sign(deltaIndex)||1,quiet);
    const spread=motionless?1:scrollProgress;
    const t=position-Math.floor(position);
    const low=Math.floor(position);
    const proj=1.75-camera*.32, data=[];
    // Place the two central points first, then build away from them.
    for(let j=-2;j<=3;j++){
      const d=j-t,a=Math.abs(d),s=Math.sign(d),f=clamp(a);
      const h=f*f*(3-2*f);
      const slope=clamp((a-1)/1.2);
      const rotation=((42-9*camera)*h+18*slope)*s;
      const scale=(1-.25*h-.22*slope)*(1-camera*(.155-.088*h));
      const angle=rotation*Math.PI/180;
      const z=Math.sin(angle)*scale*.5/proj;
      const dx=Math.cos(angle)*scale*.5;
      data.push({d,a,s,h,slope,rotation,scale,L:dx/(1-z),R:dx/(1+z),i:mod(low+j)});
    }
    const step=(a,b)=>a.R+b.L+gap/width;
    const delta=step(data[2],data[3]);
    data[2].x=-t*delta;data[3].x=(1-t)*delta;
    for(let k=1;k>=0;k--)data[k].x=data[k+1].x-step(data[k],data[k+1]);
    for(let k=4;k<6;k++)data[k].x=data[k-1].x+step(data[k-1],data[k]);
    for(const tile of data){
      const {i,x,a,d,rotation,scale,h,slope}=tile;
      const el=mounts[i];
      const f=clamp(spread*1.34-.25*clamp(a,0,1.45));
      const fall=1-f*f*(3-2*f);
      const size=scale*(1-fall*.16);
      const xPos=x*width*(1-fall*.88);
      const yPos=height*(.009*h+.025*slope+fall*(.22+.058*a)+roll*d*.063);
      const twist=rotation*(1-.7*fall)+roll*5.1+tilt*(1-h)*-3.3;
      const zAngle=fall*(-7+d*7)+roll*(2.3-h);
      el.style.transform='translate3d('+xPos.toFixed(2)+'px,'+yPos.toFixed(2)+'px,0) perspective('+(width*proj).toFixed(1)+'px) rotateZ('+zAngle.toFixed(2)+'deg) rotateY('+twist.toFixed(2)+'deg) rotateX('+(hoverY*(1-h)*1.85).toFixed(2)+'deg) scale('+size.toFixed(5)+')';
      el.style.zIndex=Math.round(100-a*24);
      el.style.opacity=clamp((2.85-a)*1.5)*(1-fall*(.4+.6*h));
      el.style.setProperty('--shade',(h*.17+slope*.24).toFixed(3));
      // In Chromium a second composited transform can clip a projected edge.
      // Keep the photograph on the mount's plane until the gate is square.
      const zoom=clamp(1-a/.19);
      const parallax=zoom&& (tilt||hoverY||camera)
        ? 'translate('+(-tilt*1.62*zoom).toFixed(2)+'%,'+(-hoverY*1.62*zoom).toFixed(2)+'%) scale('+(1+zoom*(.052*Math.max(Math.abs(tilt),Math.abs(hoverY))+.25*camera)).toFixed(4)+')'
        : '';
      el.firstElementChild.style.transform=parallax;
      traces.follow(i,parallax);
    }
    const cursor=mod(position+.5);
    markTicks(cursor/n);
    scale.style.setProperty('--tick',(cursor/n*100).toFixed(3)+'%');
    stage.style.setProperty('--steady',((1-clamp(Math.abs(speed)*.5))*clamp((spread-.9)*10)).toFixed(2));
  }
  function frame(t) {
    raf=0;
    const dt=clamp((t-t0)/1000,.004,.033);
    t0=t;
    if(!drag){
      // Analytic damped spring. Retarget without discarding momentum.
      const omega=14.9, offset=position-goal, v=speed+omega*offset, decay=Math.exp(-omega*dt);
      position=goal+(offset+v*dt)*decay;
      speed=(speed-omega*v*dt)*decay;
      if(Math.abs(position-goal)<.00028 && Math.abs(speed)<.008){position=goal;speed=0;}
    }
    const factor=1-Math.exp(-dt*13);
    const depth=drag?.on ? .52 : clamp(Math.abs(speed)/4);
    camera+=(depth-camera)*(1-Math.exp(-dt*(depth>camera?17:9)));
    if(Math.abs(camera-depth)<.003)camera=depth;
    pulse*=Math.exp(-dt*7);
    if(pulse<.005)pulse=0;
    roll+=(clamp(speed/7,-1,1)-roll)*factor;
    tilt+=(hover-tilt)*factor;hoverY+=(targetY-hoverY)*factor;
    if(Math.abs(roll)<.0015&&speed===0)roll=0;
    if(Math.abs(hover-tilt)<.002)tilt=hover;
    if(Math.abs(targetY-hoverY)<.002)hoverY=targetY;
    render();
    if((!drag&&(position!==goal||roll||camera))||tilt!==hover||targetY!==hoverY||pulse||camera!==depth)schedule(t);
    else if(!drag&&stage.classList.contains('travelling')){
      stage.classList.remove('travelling');
      printAfter(0,true);
    }
  }
  let targetY=0;
  function schedule(previous) {
    if(!raf&&!rail&&!motionless){t0=previous??performance.now();raf=requestAnimationFrame(frame);}
  }
  function stop(i){
    cancelAnimationFrame(raf);raf=0;
    position=goal=near(i,position);pulse=camera=roll=speed=tilt=targetY=hover=hoverY=0;
    stage.classList.remove('travelling');
    label(mod(Math.round(position)),1,true);
    render(true);
  }
  function seek(v) {
    goal=Math.round(v);hover=targetY=0;
    if(motionless||rail){
      if(index!==mod(goal))cue('select',mod(goal));
      stop(mod(goal));
    }else{
      stage.classList.add('travelling');
      schedule();
    }
  }
  function step(s) {seek(clamp(goal+s,Math.round(position)-3,Math.round(position)+3));}
  next.addEventListener('click',()=>step(1));
  prev.addEventListener('click',()=>step(-1));
  ticks.forEach((button,i)=>button.addEventListener('click',()=>seek(near(i,position))));
  reel.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    const k=e.key;
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(k))return;
    e.preventDefault();
    if(k==='Home'||k==='End')seek(near(k==='Home'?0:n-1,position));
    else step(k==='ArrowRight'?1:-1);
    if(e.target.closest('.reel-scale'))ticks[mod(goal)].focus({preventScroll:true});
  });
  function pointed(e) {
    if(!fine.matches||motionless||drag||e.pointerType==='touch'||busy||Math.abs(speed)>.4)return;
    const target=e.target.closest('.mount.front');
    if(!target){hover=targetY=0;schedule();return;}
    const r=strip.getBoundingClientRect();
    hover=clamp(((e.clientX-r.left)/width-.5)*2,-1,1);
    targetY=clamp(((e.clientY-r.top)/height-.5)*2,-1,1);
    target.style.setProperty('--mx',clamp(e.clientX-r.left,47,width-47)+'px');
    target.style.setProperty('--my',clamp(e.clientY-r.top,47,height-47)+'px');
    target.style.setProperty('--yaw',(hover*86+targetY*40).toFixed(1)+'deg');
    schedule();
  }
  stage.addEventListener('pointermove',pointed,{passive:true});
  mounts.forEach(el=>el.addEventListener('pointerenter',e=>{
    if(el.classList.contains('front')&&e.pointerType==='mouse'&&!drag)printAfter(36);
  }));
  stage.addEventListener('pointerleave',()=>{targetY=hover=0;schedule()});
  function begin(e) {
    if(rail||!e.isPrimary||e.button!==0||drag||busy)return;
    clearTimeout(swipeTimer);
    blockClick=0;
    drag={id:e.pointerId,base:e.currentTarget,rail:e.currentTarget===scale,
      x:e.clientX,y:e.clientY,t:performance.now(),last:e.clientX,from:position,on:false};
  }
  function pull(e) {
    if(!drag||drag.id!==e.pointerId)return;
    const h=e.clientX-drag.x, v=e.clientY-drag.y;
    if(!drag.on){
      if(Math.abs(v)>7 && Math.abs(v)>Math.abs(h)) {drag=null;schedule();return;}
      if(Math.abs(h)<6)return;
      drag.on=true;hover=targetY=0;
      traces.clear();
      reel.classList.add('handling');
      drag.base.setPointerCapture(e.pointerId);
      stage.classList.add('travelling');
    }
    const t=performance.now(), dx=e.clientX-drag.last;
    const spacing=width*(innerWidth<=680?.78:.68);
    const vel=-dx/spacing*1000/Math.max(8,t-drag.t);
    drag.t=t;drag.last=e.clientX;
    if(drag.rail){
      const r=scale.getBoundingClientRect();
      const fraction=clamp((e.clientX-r.left)/r.width*n-.5,0,n-1);
      position=near(fraction,position);speed=0;
    } else {
      position=drag.from-h/spacing;
      speed=clamp(speed*.45+vel*.55,-6,6);
    }
    if(motionless)position=Math.round(position);
    render();
    schedule();
  }
  function release(e) {
    if(!drag || (e.pointerId!==undefined && drag.id!==e.pointerId))return;
    const d=drag;drag=null;reel.classList.remove('handling');
    if(!d.on){schedule();return;}
    blockClick=performance.now()+430;
    const dx=position-d.from, fling=!d.rail&&performance.now()-d.t<95?speed:0;
    if(d.base.hasPointerCapture(d.id))d.base.releasePointerCapture(d.id);
    let end=Math.round(position+clamp(fling*.13,-.85,.85));
    if(!d.rail&&Math.abs(dx)>.16&&Math.round(d.from)===end&&Math.abs(dx)<1)end+=Math.sign(dx);
    if(e.type==='pointercancel'||e.type==='blur')end=Math.round(d.from);
    speed=fling;
    seek(end);
  }
  [stage,scale].forEach(el=>{
    el.addEventListener('pointerdown',begin);
    el.addEventListener('dragstart',e=>e.preventDefault());
  });
  window.addEventListener('pointermove',pull,{passive:true});
  for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,release);
  reel.addEventListener('click',e=>{
    const ghost=blockClick>performance.now()&&e.detail&&(stage.contains(e.target)||scale.contains(e.target));
    blockClick=0;
    if(ghost||busy) {e.preventDefault();e.stopPropagation();return;}
    // Enter may follow ArrowRight before the spring has reached the midpoint.
    if(!drag && title.contains(e.target) && !e.detail)stop(mod(Math.round(goal)));
    const el=e.target.closest('.mount');
    if(!el||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
    const i=Number(el.dataset.plate);
    if(i!==index||Math.abs(speed)>.9) {
      e.preventDefault();e.stopPropagation();seek(near(i,position));
    }
  },true);
  // A vertical wheel always belongs to the document.
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey||drag||Math.abs(e.deltaX)<1||Math.abs(e.deltaX)<=Math.abs(e.deltaY)*1.3)return;
    e.preventDefault();
    const delta=clamp(e.deltaX*(e.deltaMode===1?18:1)/(width*.8),-.7,.7);
    position+=delta;goal=position;speed=0;
    if(!motionless){
      camera=clamp(camera+Math.abs(delta)*.66,0,.6);pulse=1;
      stage.classList.add('travelling');traces.clear();
      schedule();
    }
    render();
    clearTimeout(swipeTimer);
    swipeTimer=setTimeout(()=>seek(position),116);
  },{passive:false});
  function viewMap(isIndex) {
    return (isIndex?rows.map(row=>$('.mobile-thumb',row)):mounts).map(el=>{
      const box=el.getBoundingClientRect();
      return {el,x:box.left,y:box.top,w:box.width,h:box.height};
    });
  }
  function changeMode(isIndex) {
    if(rail===isIndex || busy)return;
    clearTimeout(swipeTimer);
    traces.clear();
    const i=rail?rows.findIndex(r=>r.classList.contains('active')):index;
    stop(i);
    const from=viewMap(rail);
    const top=root.getBoundingClientRect().top;
    const h=root.offsetHeight;
    // The selected print expands out of the large preview. Retain the
    // typeset list behind it for the first beat to avoid a white flash.
    let departing;
    if(rail&&!motionless) {
      const box=body.getBoundingClientRect(), preview=$('.cover',body).getBoundingClientRect();
      departing=body.cloneNode(true);
      departing.inert=true;
      departing.setAttribute('aria-hidden','true');
      $$('[id]',departing).forEach(el=>el.removeAttribute('id'));
      if(preview.width && preview.height) {
        from[i]={x:preview.left,y:preview.top,w:preview.width,h:preview.height};
        $('.cover',departing).style.visibility='hidden';
        $('.mobile-thumb',$$('.work-row',departing)[i]).style.visibility='visible';
      }
      Object.assign(departing.style,{position:'absolute',pointerEvents:'none',zIndex:2,
        left:box.left-root.getBoundingClientRect().left+'px',top:box.top-top+'px',
        margin:'0',width:box.width+'px',height:box.height+'px',opacity:0});
    }
    rail=isIndex;
    modes.forEach((el,j)=>el.setAttribute('aria-pressed',String(+rail===j)));
    root.classList.toggle('in-index',rail);
    body.hidden=!rail;reel.hidden=rail;
    if(rail){
      $$('.reveal',body).forEach(el=>el.classList.add('is-visible'));
      select(i,true);
    }else{measure();stop(i);}
    const y=root.getBoundingClientRect().top-top;
    if(Math.abs(y)>1)scrollBy({top:y,behavior:'instant'});
    cue('page',1);
    Site.recalc();
    if(motionless)return;
    const dest=viewMap(rail);
    const group=document.createElement('div');
    group.className='moving-frames';
    group.setAttribute('aria-hidden','true');
    group.inert=true;
    const offset=root.getBoundingClientRect();
    const gap=root.offsetHeight-h;
    busy=true;
    root.classList.add('rearranging');
    if(departing) {
      root.append(departing);
      fly(departing,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(16px)'}],285,0);
    }
    root.append(group);
    if(Math.abs(gap)>1)fly(root,[{height:h+'px'},{height:h+gap+'px'}],660);
    for (let k=0;k<n;k++){
      const a=from[k],b=dest[k],dist=Math.abs(near(k,i)-i);
      const fig=document.createElement('div');
      const img=mounts[k].firstElementChild.cloneNode();
      img.style.removeProperty('transform');
      img.loading='eager';fig.append(img);group.append(fig);
      Object.assign(fig.style,{left:(b.x-offset.left)+'px',top:(b.y-offset.top)+'px',width:b.w+'px',height:b.h+'px',zIndex:String(8-dist)});
      const vx=a.x-b.x+(a.w-b.w)*.5,vy=a.y-b.y+(a.h-b.h)*.5;
      const start='translate3d('+vx+'px,'+vy+'px,0) scale('+a.w/b.w+','+a.h/b.h+')';
      const spin='rotate('+(rail?-1:1)*(k-i)*-1.5+'deg)';
      fly(fig,[{transform:start+spin,opacity:rail?clamp(1-.18*dist):1},{transform:'none',opacity:rail?1:clamp(1-.18*dist)}],540,dist*29);
    }
    if(rail){
      rows.forEach((el,j)=>fly($('.row-name',el),[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],440,100+j*42));
      fly($('#plate'),[{opacity:0,clipPath:'inset(100% 0 0 0)'},{opacity:1,clipPath:'inset(0% 0 0 0)'}],520,100);
    }else{
      fly(focus,[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],400,230);
      fly($('.reel-control'),[{opacity:0},{opacity:1}],370,310);
    }
    const finish=()=>{
      clearTimeout(rotateId);
      departing?.remove();
      group.remove();busy=false;
      root.classList.remove('rearranging');
      Site.recalc();measure();render(true);
      if(!rail)printAfter(26,true);
      window.removeEventListener('resize',finish);
    };
    rotateId=setTimeout(finish,640);
    window.addEventListener('resize',finish,{once:true});
  }
  modes.forEach((el,i)=>el.addEventListener('click',()=>changeMode(Boolean(i))));
  function resize(){
    if(rail)return;
    measure();render(true);
  }
  // The natural scroll fans out the frames and then flattens the arc.
  function sweep(){
    if(rail||!inside||busy)return;
    const rect=stage.getBoundingClientRect();
    const start=innerHeight-rect.top;
    const u=motionless?1:clamp(start/Math.min(innerHeight*.64,height*1.13));
    if(Math.abs(u-scrollProgress)>.0001){
      if(u>.86&&scrollProgress<=.86)printAfter(45);
      scrollProgress=u;
      render(true);
    }
  }
  reduced.addEventListener('change',()=>{motionless=reduced.matches;traces.clear();stop(index);sweep()});
  body.hidden=true;
  measure();stop(0);
  const observer=new IntersectionObserver(records=>{
    inside=records.at(-1).isIntersecting;
    stage.classList.toggle('lit-reel',inside);
    if(inside){
      for(const img of $$('img',reel)) img.loading='eager';
      sweep();
      printAfter(245);
    }else{hover=targetY=0;traces.clear();stop(index);}
  },{rootMargin:'30% 0px'});
  observer.observe(root);
  new ResizeObserver(resize).observe(strip);
  Site.watchScroll(sweep);
  function origin(i,entry) {
    if(!entry||!root.contains(entry)||busy)return null;
    if(rail && entry.closest('.work-row'))return $('.mobile-thumb',rows[i]);
    return rail?$('.cover',root):mounts[i];
  }
  return {root,origin,stop,focus:i=>rail?rows[i]:title};
}

// Keep punctuation and mixed-script runs together. No substitute numbers
// are ever shown while the evidence appears.
function setProjectType(el,direction,delay){
  if(!el||Site.reduced.matches||!el.animate)return;
  const chunks=el.textContent.match(/[a-zA-Z\d .%+→-]+|./gu)||[];
  const letters=chunks.map(part=>{
    const span=document.createElement('i');
    span.className='set-letter';span.textContent=part;
    return span;
  });
  el.replaceChildren(...letters);
  const step=Math.min(24,167/letters.length);
  letters.forEach((span,i)=>{
    const offset=direction>0?i:letters.length-1-i;
    span.animate([
      {opacity:.08,transform:'perspective(180px) translate3d(0,'+direction*63+'%,0) rotateX('+direction*-68+'deg)'},
      {opacity:1,transform:'perspective(180px) translate3d(0,-3%,0) rotateX(4deg)',offset:.79},
      {opacity:1,transform:'none'}
    ],{duration:520,delay:delay+offset*step,easing:'cubic-bezier(.21,.73,.16,1)',fill:'backwards'});
  });
}

// The six drawings are registered to the original 3:2 prints. Each stroke
// stores its own arc length so the light runs at constant speed through bends.
function exposeProjectPrints(mounts) {
  const {clamp,reduced}=Site;
  const sheet=document.createElement('canvas');
  sheet.className='silver-gelatin';
  sheet.setAttribute('aria-hidden','true');
  const c=sheet.getContext('2d');
  const silver='#f7ffff', azure='#759aff', cobalt='#183de7', ice='#9deaff';
  const {sin,cos,PI}=Math;
  const tau=PI*2;
  const track=(path,delay,duration,thickness=.6,color=silver)=>{
    const curve=document.createElementNS('http://www.w3.org/2000/svg','path');
    curve.setAttribute('d',path);
    const length=curve.getTotalLength();
    const points=Array.from({length:Math.ceil(length/2)+2},(_,n)=>curve.getPointAtLength(n/(Math.ceil(length/2)+1)*length));
    return {points,delay,duration,thickness,color};
  };
  let plates;
  const drawings=()=>[
    // A reflected caustic beneath the ribbon's edge.
    [
      track('M158 184 C188 174 209 181 225 174 S260 153 286 158 S313 152 338 149 S368 119 422 109',.03,1.32),
      track('M159 183 C194 174 204 198 233 184 S275 152 310 166 S370 158 424 126',.09,1.42,1.1),
      track('M160 184 C198 179 207 194 238 177 S288 176 311 173 S347 140 364 137 Q391 123 420 118',.23,1.56,.5,ice),
      track('M162 184 Q208 190 226 185 C257 176 265 172 294 182 S351 184 371 167 S399 161 426 147',.17,1.64,.72),
      track('M159 224 Q192 223 224 228 C251 226 268 208 333 224 Q367 228 422 260',.36,1.42,.48,azure),
      track('M151 72 C149 173 306 181 430 72',.18,1.67,.6),
      track('M155 66 C175 131 302 137 430 40',.38,1.25,.5)
    ],
    // The repeated stride resolves into the leading horse.
    [
      track('M-5 129 C42 161 63 113 93 132 S169 125 190 117 S230 126 256 115 S301 73 369 73',0,1.2,.75),
      track('M0 129 C53 137 136 75 205 89 S288 51 350 70',.15,1.5,.4,ice),
      track('M59 142 Q179 90 235 110 C288 134 296 81 363 79',.16,1.15,1.16),
      track('M-12 200 C67 182 110 201 135 177 Q173 143 191 137',.08,.94,.74,silver),
      track('M38 208 C67 205 127 211 153 193 L198 147 Q226 100 258 115',.21,1.28,.63,ice),
      track('M239 135 Q314 178 339 156 Q366 145 404 188',.41,1.11,.66,silver)
    ],
    [track('M156 211 L316 75',.39,1.36,.65),track('M212 214 L368 83',.71,1.32,.61)],
    [
      track('M44 71 Q69 40 113 74',0,1.14,.43),
      track('M47 76 Q84 97 115 74',.21,1.2,.42,azure),
      track('M214 95 Q248 46 294 102',.17,1.25,.5),
      track('M212 99 Q264 117 290 101',.23,1.12,.45,azure)
    ],
    [
      track('M179 40 Q180 72 186 87 L204 130 Q207 145 193 148 L193 162 Q179 170 191 180 Q186 200 169 214',.03,1.37,.58,cobalt),
      track('M239 39 Q233 76 238 85 L215 134 Q210 143 227 149 L232 163 Q241 172 229 180 Q229 207 252 220',.13,1.46,.72),
      track('M123 91 L286 96',.59,.87,.46),
      track('M177 240 Q148 170 -6 131',.71,1.31,.46,cobalt),
      track('M243 246 Q271 178 426 124',.67,1.31,.5,ice)
    ],
    [
      track('M385 285 Q365 196 312 178 C277 160 254 167 214 134 Q208 128 174 122',0,1.3,.51,ice),
      track('M174 123 C132 116 87 141 123 191 C147 236 50 199 84 147 Q114 97 174 123',.36,1.64,.66),
      track('M178 122 C119 131 90 66 35 73 C-22 88 -6 165 23 130 Q57 87 173 122',.42,1.66,.62),
      track('M176 122 Q38 69 38 32 Q71 -29 138 61 Q159 103 176 122',.59,1.23,.58,silver),
      track('M173 123 Q192 6 275 44 C310 64 322 139 289 121 Q306 83 173 123',.61,1.53,.49),
      track('M184 127 Q192 -16 228 7 Q260 12 233 29',.62,1.56,.42,ice),
      track('M322 176 Q264 121 347 71 L391 13',.25,1.44,.76),
      track('M352 216 C305 146 421 98 414 97 Q364 124 352 216',.56,1.48,.59)
    ]
  ];
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  function star(x,y,r,color,alpha){
    if(r<=0||alpha<.01)return;
    c.globalAlpha=alpha;
    c.fillStyle=color;
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function strand(s,t,envelope) {
    const {points,delay,duration,thickness,color}=s;
    const u=1-(1-clamp((t-delay)/duration))**1.48;
    if(u<=0)return;
    const last=points.length-1, head=Math.round(u*last);
    if(!head)return;
    c.strokeStyle=color;
    c.beginPath();
    c.moveTo(points[0].x,points[0].y);
    for(let i=1;i<=head;i++)c.lineTo(points[i].x,points[i].y);
    c.globalAlpha=envelope*.52;
    c.lineWidth=thickness;
    c.stroke();
    const end=points[head], lift=envelope*ease((1-u)*8);
    if(lift<.015)return;
    c.beginPath();
    for(let i=Math.max(0,head-11);i<=head;i++)c.lineTo(points[i].x,points[i].y);
    c.lineWidth=thickness*1.6;
    c.globalAlpha=lift;
    c.stroke();
    star(end.x,end.y,thickness*5.7,color,lift*.19);
    star(end.x,end.y,thickness*2,silver,lift);
  }
  function flower(x,y,s,age,alpha,eye=false) {
    const u=ease(age/1.12);
    if(!u)return;
    c.save();
    c.translate(x,y);
    c.rotate((1-u)*(eye?-1.9:1.11));
    const size=s*(eye?1.75:1.23);
    c.strokeStyle=silver;
    c.lineWidth=.55;c.globalAlpha=.78*alpha;
    c.beginPath();
    c.arc(0,0,size,-PI/2,-PI/2+u*tau);c.stroke();
    c.beginPath();
    c.arc(0,0,size+7,PI/2,PI/2+u*PI*1.48);
    c.strokeStyle=eye?silver:cobalt;
    c.lineWidth=.39;c.stroke();
    c.strokeStyle=silver;
    c.beginPath();
    for(let i=0;i<Math.round(60*u);i++){
      const a=tau*i/60-PI/2, r=size+(i%5?2.1:4.6);
      c.moveTo(cos(a)*(size+.6),sin(a)*(size+.6));
      c.lineTo(cos(a)*r,sin(a)*r);
    }
    c.globalAlpha=.95*alpha;
    c.lineWidth=.68;c.stroke();
    if(!eye){
      for(let i=0;i<16;i++){
        c.rotate(tau/16);
        const portion=ease(age*1.65-.052*i);
        if(!portion)continue;
        const z=s*portion;
        c.beginPath();
        c.moveTo(0,0);c.bezierCurveTo(.22*z,.59*z,.21*z,.75*z,0,z);
        c.bezierCurveTo(-.21*z,.75*z,-.22*z,.59*z,0,0);
        c.strokeStyle=silver;c.lineWidth=.67;c.globalAlpha=.93*alpha;
        c.stroke();star(0,z,1.32,silver,.98*alpha);
      }
    } else {
      c.beginPath();c.arc(0,0,s*1.05,0,tau*ease(age*1.4));c.strokeStyle=ice;c.stroke();
      const a=-PI/2+u*tau;
      star(cos(a)*size,sin(a)*size,1.43,silver,alpha);
    }
    c.restore();
  }
  // Points have short lives. Each trail slows with elevation and falls
  // back into the reflection or disperses into the mane.
  const grains=Array.from({length:107},(_,i)=>[
    Math.sin(32*i+1.71),Math.cos(i*1.41),Math.sin(i*34),Math.cos(i*65.3)
  ]);
  function glints(idx,t,alpha) {
    if(idx===0) {
      c.strokeStyle=ice;
      for(let i=0;i<4;i++) {
        const phase=ease((t-.14*i)*.55);
        c.globalAlpha=.9*alpha*(1-phase);
        c.lineWidth=.65;
        c.beginPath();
        c.ellipse(158,205,83*phase,8.8*phase,0,0,tau);
        c.stroke();
      }
    }
    for(let i=0;i<grains.length;i++){
      const [a,b,p,f]=grains[i];
      const life=clamp((t-.38-.45*a-.2*f)/1.73);
      const rise=sin(life*PI), s=.55+.49*f;
      const opacity=alpha*rise;
      if(opacity<.02)continue;
      if(idx===1){
        const x=(i%3?124:184)+22*p-156*life*(1+.8*b);
        star(x,223+s*4-26*rise*(1.2+p),s*.78,silver,opacity);
      }else if(idx===2) {
        star(221+119*a-86*life,111+18*p+73*life-55*a,s*.95,silver,opacity);
      }else if(idx===5){
        star(175+106*life*p,120-135*life+53*rise*a,s*.71,silver,opacity);
      }else if(idx===4){
        const sign=i%2?1:-1;
        star(210+sign*(110+105*life+56*f),115-46*life+83*a,s*.71,sign>0?silver:cobalt,opacity*.8);
      }else if(idx===0) {
        star(167+242*life+64*rise*b,181-54*life*life+28*rise*f,s*.64,silver,opacity);
      }
    }
  }
  let start=0, raf=0, last=-1, spec, blocked=false;
  function frame(now) {
    raf=0;
    if(!spec)return;
    const {id,ox,oy,k}=spec, t=Math.max(0,now-start)*.001;
    if(t>=2.87||blocked||reduced.matches||document.hidden)return clear();
    c.clearRect(0,0,sheet.width,sheet.height);
    c.save();
    c.translate(ox,oy);c.scale(k,k);
    c.lineCap='round';c.lineJoin='round';
    const alpha=ease(t*6)*ease((2.86-t)/1.2);
    for (const stroke of plates[id]) strand(stroke,t,alpha);
    if(id===2)flower(210,95,43,t,alpha);
    else if(id===3){
      flower(78,69,13.7,t,alpha,true);
      flower(241,92,13.1,t-.21,alpha,true);
    }
    glints(id,t,alpha);
    c.restore();
    raf=requestAnimationFrame(frame);
  }
  function clear(){
    cancelAnimationFrame(raf);raf=0;
    sheet.remove();spec=null;
  }
  function play(id,now=performance.now(),force=false){
    const mount=mounts[id];
    if(!mount||!c||blocked||reduced.matches||document.hidden||(!force&&id===last&&now-start<3200))return;
    const img=mount.firstElementChild;
    const w=img.offsetWidth,h=img.offsetHeight;
    if(w<2||h<2)return;
    if(!plates)plates=drawings();
    const dpr=Math.min(2,devicePixelRatio,1640/w);
    sheet.width=Math.round(w*dpr);sheet.height=Math.round(h*dpr);
    const [x,y]=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)*.01);
    const k=Math.max(sheet.width/420,sheet.height/280);
    spec={id,k,ox:(sheet.width-k*420)*x,oy:(sheet.height-k*280)*y};
    start=now;last=id;
    sheet.style.transform=img.style.transform;
    img.after(sheet);
    if(!raf)raf=requestAnimationFrame(frame);
  }
  document.addEventListener('folio:overlay',()=>{
    blocked=!!document.querySelector('dialog[open],.viewer.large');
    if(blocked)clear();
  });
  return {play,clear,follow(i,transform){if(spec?.id===i)sheet.style.transform=transform;}};
}
