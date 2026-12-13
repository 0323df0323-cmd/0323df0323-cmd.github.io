'use strict';

// The gap in the last shot of the film carries into the contact panel.
// Follow a hand, leave a little space, then close it on a confirmed copy.
(() => {
  const { $, $$, reduced, clamp }=Site;
  const section=$('#contact');
  if (!section || $('.signal-ribbon',section)) return;
  const light=$('.touch-light',section), links=$('.contact-links',section);
  const buttons=$$('[data-copy]',links), terminal=$('.contact-thread circle',section);
  const surface=document.createElement('canvas');
  const ctx=surface.getContext('2d');
  if (!ctx || !light || !terminal || !buttons.length) return;
  surface.className='signal-ribbon';
  surface.setAttribute('aria-hidden','true');
  section.insertBefore(surface,$('.wrap',section));

  const tau=Math.PI*2;
  const mobile=matchMedia('(max-width:680px)');
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const mix=(a,b,t)=>a+(b-a)*t;
  const fade=t=>clamp(t)**2*(3-2*clamp(t));
  const middle=r=>({x:r.left+r.width/2,y:r.top+r.height/2});

  let visible=false, ready=false, active=false, raf=0, previous=0;
  let base,field,tip,reach,leftBound,topBound,bottomBound,railX;
  let cursor,held,focused,hovered,pulseTime=-Infinity,releaseTimer=0;
  let tail,pressure=0,touchTimer=0,lastMove=0,phase=0;

  function measure() {
    base=section.getBoundingClientRect();
    const origin=middle(light.getBoundingClientRect());
    tip={x:origin.x-base.left,y:origin.y-base.top};
    const heading=$('.contact-body h2',section).getBoundingClientRect();
    const top=$('.section-top',section).getBoundingClientRect();
    const cols=links.getBoundingClientRect();
    railX=buttons[0].getBoundingClientRect().right-base.left+26;
    leftBound=mobile.matches ? 0 : heading.right-base.left+14;
    topBound=top.bottom-base.top+6;
    bottomBound=mobile.matches ? heading.top-base.top-10 : $('footer',section).getBoundingClientRect().top-base.top-10;
    reach=mobile.matches ? Math.min(base.width*.66,310) : clamp(base.width*.285,200,580);

    // Limit the backing store to the interactive band, even on ultrawide screens.
    const x0=Math.max(0,Math.floor(Math.min(tip.x-reach-50,cols.left-base.left)));
    const x1=Math.min(base.width,Math.ceil(tip.x+reach+56));
    const y0=Math.max(0,Math.floor(Math.max(topBound-40,tip.y-reach-56)));
    const y1=Math.min(base.height,Math.ceil(Math.max(tip.y+reach+56,cols.bottom-base.top+44)));
    const w=(mobile.matches ? base.width : x1)-x0, h=y1-y0;
    if (w<=0 || h<=0) return;
    const ratio=Math.min(devicePixelRatio||1,2,1700/w);
    field={w,h,x0,y0};
    const width=Math.ceil(w*ratio),height=Math.ceil(h*ratio);
    if(surface.width!==width || surface.height!==height){
      surface.width=width;
      surface.height=height;
    }
    Object.assign(surface.style,{left:x0+'px',top:y0+'px',width:w+'px',height:h+'px'});
    ctx.setTransform(ratio,0,0,ratio,-x0*ratio,-y0*ratio);
    ready=true;
  }

  function lightAt(x,y,radius,strength) {
    const halo=ctx.createRadialGradient(x,y,0,x,y,radius);
    halo.addColorStop(0,'#f4ffff');
    halo.addColorStop(.09,'#83b4ff');
    halo.addColorStop(.31,'#396aff8c');
    halo.addColorStop(1,'#1537ff00');
    ctx.globalAlpha=strength;
    ctx.fillStyle=halo;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }

  // Sample the strand along its centre line, then displace fine threads
  // normal to that line. All filaments share the same two endpoints.
  function paint(end,age,clock) {
    const linked=end.row;
    const sent=age>=0 && age<1410;
    const joined=sent ? (reduced.matches?1:fade(age/130)) : 0;
    const dx=end.x-tip.x,dy=end.y-tip.y,d=Math.hypot(dx,dy);
    if (d<38 && !linked)lightAt(tip.x,tip.y,54,pressure*(1-fade(d/38))*.65);
    if (d<2) return;
    const gap=Math.min(d*.42,(linked?12:17)*(1-joined));
    const x=end.x+(linked?gap:-gap*dx/d),y=end.y-(linked?0:gap*dy/d);
    const narrow=mobile.matches && linked;
    const lower=linked===buttons[1];
    const swing=clamp(d*.11,2,36)*(linked ? .78 : 1);
    const amplitude=clamp(d*.15,2,48);
    const n=Math.ceil(clamp(d*.36,32,124));
    const rail=base.width-14;
    const path=[];
    const cubic=(a,b,c,d,t)=>((1-t)**3)*a+3*(1-t)*(1-t)*t*b+3*(1-t)*t*t*c+t*t*t*d;
    for(let i=0;i<=n;i++){
      const t=i/n;
      let u,v;
      if(narrow){
        // Route the mobile reply around the title and down the right gutter.
        const a=clamp(t/.59), b=clamp((t-.59)/.41);
        const elbow=bottomBound-16;
        u=t<.59 ? cubic(tip.x,tip.x+14,rail,rail,a) : cubic(rail,rail,rail,x,b);
        v=t<.59 ? cubic(tip.y,elbow,tip.y,elbow,a) : cubic(elbow,elbow+(y-elbow)*.8,y,y,b);
      } else if(lower) {
        // Round the outer shoulder of the first button before coming back
        // across the second row, keeping its neighbour's hit area clear.
        const rail=Math.max(railX,mix(tip.x,x,.39));
        const bend=(y-tip.y)*.58+tip.y;
        if(t<.51) {
          const a=t/.51;
          u=cubic(tip.x,mix(tip.x,rail,.84),rail,rail,a);
          v=cubic(tip.y,tip.y,mix(tip.y,bend,.4),bend,a);
        } else {
          const b=(t-.51)/.49;
          u=cubic(rail,rail,mix(rail,x,.23),x,b);
          v=cubic(bend,mix(bend,y,.98),y,y,b);
        }
      } else {
        const turn=linked?1:Math.sin(clock*.92)*.56;
        const bend=swing*turn*Math.sin(tau*t)*Math.sin(Math.PI*t);
        u=cubic(tip.x,tip.x+(x-tip.x)*.48,tip.x+(x-tip.x)*.64,x,t)-bend*dy/d;
        v=cubic(tip.y,tip.y+(y-tip.y)*.02,tip.y+(y-tip.y)*.98,y,t)+bend*dx/d;
      }
      const window=Math.sin(Math.PI*t);
      const spread=narrow ? amplitude*(1-.83*fade((t-.32)/.26)) : lower ? amplitude*.68 : amplitude;
      path.push({u,v,t,edge:window*spread});
    }
    const pulse=1-fade((age-60)/545);
    for(let i=0;i<=n;i++){
      const p=path[i], q=path[Math.min(i+1,n)], r=path[Math.max(0,i-1)];
      const len=Math.hypot(q.u-r.u,q.v-r.v)||1;
      const travel=tau*(p.t*1.37-clock*.27);
      const wave=Math.sin(travel)*.52+Math.sin(travel*1.63+.32)*.31;
      const surge=sent&&!reduced.matches ? Math.exp(-((p.t-pulse)**2)*76) : 0;
      p.bend=wave*(.67+surge*.7);
      p.arc=Math.sin(3.8*p.t+clock*.69)*.29;
      p.rx=(r.v-q.v)/len*p.edge;
      p.ry=(q.u-r.u)/len*p.edge;
    }
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    const strands=mobile.matches?14:20;
    for(let i=0;i<=strands;i++) {
      const f=i/strands*2-1;
      ctx.beginPath();
      for(const p of path) {
        const offset=f*p.bend+f*f*p.arc;
        const xx=p.u+p.rx*offset,yy=p.v+p.ry*offset;
        if(p.t===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
      }
      ctx.strokeStyle=i===strands/2?'#c5edff':i%4?'#2b57ff':'#79a9ff';
      ctx.lineWidth=i===strands/2?1:.67;
      ctx.globalAlpha=pressure*(i===strands/2 ? .79 : .34+.12*Math.cos(i*1.8));
      ctx.stroke();
    }
    lightAt(x,y,16,pressure*.86);
    if (sent && !reduced.matches && age<740) {
      const p=path[Math.round(n*pulse)];
      lightAt(p.u,p.v,30,pressure*fade(age/100)*(1-fade((age-590)/150)));
    }
    ctx.restore();
  }

  function draw(time) {
    raf=0;
    if (!visible || document.hidden) return;
    if (!ready) measure();
    if (!ready) return;
    const dt=previous?clamp(time-previous,0,64):16;
    if(!reduced.matches && dt<1000/72){raf=requestAnimationFrame(draw);return;}
    previous=time;
    phase+=dt*.001;
    const age=time-pulseTime;
    const row=held||focused||hovered;
    let next=cursor;
    if(row) {
      const r=section.getBoundingClientRect(),btn=row.getBoundingClientRect();
      next={x:Math.min(base.width-8,btn.right-r.left+10),y:btn.top-r.top+btn.height/2,row};
      if (terminal.parentNode.classList.contains('focused')) {
        next.x=Number(terminal.getAttribute('cx'));
        next.y=Number(terminal.getAttribute('cy'));
      }
    }
    const goal=next ? row ? 1 : fade((reach-distance(tip,next))/(reach*.22)) : 0;
    const instant=reduced.matches;
    if(instant || !tail || pressure<.01 || row || (next&&tail.row))tail=next||tail;
    else if(next) {
      const amount=1-Math.exp(-dt/46);
      tail={x:mix(tail.x,next.x,amount),y:mix(tail.y,next.y,amount)};
    }
    pressure=instant?goal:mix(pressure,goal,1-Math.exp(-dt/(goal>pressure?72:105)));
    ctx.clearRect(field.x0,field.y0,field.w,field.h);
    const shown=pressure>.01 && !!tail;
    if(shown!==active) {
      section.classList.toggle('signal-live',shown);
      active=shown;
    }
    if(!shown){pressure=0;tail=null;previous=0;return;}
    paint(tail,age,instant?0:phase);
    if(!instant && (time-lastMove<5600 || age<1500 || !goal))raf=requestAnimationFrame(draw);
  }
  function refresh() {
    if(visible && !document.hidden && !raf)raf=requestAnimationFrame(draw);
  }
  function wake() {
    lastMove=performance.now();
    refresh();
  }
  function resetPointer() {
    clearTimeout(touchTimer);
    cursor=null;
    wake();
  }
  function point(event) {
    if(!visible || !event.isPrimary) return;
    if(!ready)measure();
    if(!ready)return;
    const r=section.getBoundingClientRect();
    const p={x:event.clientX-r.left,y:event.clientY-r.top};
    const inArt=p.x>leftBound&&p.y>topBound&&p.y<bottomBound&&distance(p,tip)<reach;
    if(!inArt){if(cursor)resetPointer();return;}
    cursor=p;
    wake();
  }

  section.addEventListener('pointerdown',e=>{clearTimeout(touchTimer);point(e);},{passive:true});
  section.addEventListener('pointermove',point,{passive:true});
  section.addEventListener('pointerup',e=>{
    if(e.pointerType==='touch')touchTimer=setTimeout(resetPointer,750);
  },{passive:true});
  section.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')resetPointer();});
  section.addEventListener('pointercancel',resetPointer);
  addEventListener('blur',resetPointer);
  addEventListener('scroll',()=>{if(cursor)resetPointer();},{passive:true});
  buttons.forEach(button=>{
    const row=button.parentNode;
    row.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=button;wake();}});
    row.addEventListener('pointerleave',()=>{hovered=null;wake();});
    row.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')){focused=button;wake();}});
    row.addEventListener('focusout',()=>{focused=null;wake();});
    // site.js switches the icon only when the clipboard actually accepted the value.
    const icon=$('use',button);
    new MutationObserver(()=>{
      if(icon.getAttribute('href')!=='#i-check')return;
      held=button;
      pulseTime=performance.now();
      clearTimeout(releaseTimer);
      // Keep the static confirmation for the same interval when CSS
      // animations are disabled and site.js skips its 'sent' class.
      releaseTimer=setTimeout(()=>{held=null;wake();},1410);
      wake();
    }).observe(icon,{attributes:true,attributeFilter:['href']});
  });

  const invalidate=()=>{ready=false;cursor=null;refresh();};
  $('.contact-body',section).addEventListener('transitionend',e=>{
    if (e.currentTarget===e.target && e.propertyName==='transform'){ready=false;refresh();}
  });
  function enable(value) {
    visible=value;
    section.classList.toggle('signal-near',value && !document.hidden);
    if(value && !document.hidden) {invalidate();return;}
    cancelAnimationFrame(raf);
    raf=0;pressure=0;previous=0;cursor=null;hovered=null;tail=null;active=false;
    section.classList.remove('signal-live');
    if(field)ctx.clearRect(field.x0,field.y0,field.w,field.h);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>enable(entries.at(-1).isIntersecting)).observe(section);
  }else enable(true);
  if('ResizeObserver' in window)new ResizeObserver(invalidate).observe(section);
  reduced.addEventListener('change',invalidate);
  document.addEventListener('visibilitychange',()=>enable(visible));
  addEventListener('resize',invalidate,{passive:true});
  document.fonts?.ready.then(invalidate);
})();
