'use strict';

// The two images have the same active frame area as the moving picture.
// A locked scale lets the viewer compare positions directly.
function prepareComparison({ timecode, marks, jump, prepareReturn }) {
  const { $, $$, cue, restart, reduced } = Site;
  const modal = $('#compare-dialog');
  const stage = $('.compare-stage',modal);
  const pictures = $$('figure',stage);
  const panes = $$('.compare-image',stage);
  const modes = $$('[data-mode]',modal);
  const lines = $('.compare-line',modal);
  const slider = $('.compare-slider',stage);
  const input = $('input',slider);
  const close = $('.compare-close',modal);
  const seek = $$('.compare-seek button',modal);
  const instruction=document.createElement('span');
  instruction.className='compare-hint';
  instruction.setAttribute('aria-hidden','true');
  seek[0].after(instruction);
  let selected;
  let hold=null,pinned=false,examining=false,x=.5,y=.5;
  let lastTap,tap,recenter;
  const lenses=panes.map(pane=>{
    const lens=document.createElement('i');
    lens.className='print-loupe';
    lens.setAttribute('aria-hidden','true');
    pane.append(lens);
    return lens;
  });
  function hint() {
    instruction.textContent= !slider.hidden ? '双击回到中线' :
      pinned ? '再次点按取消放大' : examining ? '点按固定放大镜' : '拖动画面同步放大';
  }
  function release() {
    pinned=examining=false;
    hold=null;
    stage.classList.remove('magnified','locked');
    panes.forEach(pane=>pane.setAttribute('aria-pressed','false'));
    hint();
  }
  function inspect(xPos,yPos,lock) {
    if (!slider.hidden || !modal.open) return;
    x=Site.clamp(xPos);
    y=Site.clamp(yPos);
    // Both original frames have equal fields of view. Offset the lens near
    // image edges, keeping its crosshair on the same source point in A and B.
    const box=panes[0].getBoundingClientRect();
    const diameter=Math.min(box.height*.73,Math.max(96,Math.min(220,box.width*.26)));
    const radius=diameter/2,zoom=2.5;
    const left=Site.clamp(x*box.width,radius+3,box.width-radius-3);
    const top=Site.clamp(y*box.height,radius+3,box.height-radius-3);
    const style=stage.style;
    style.setProperty('--lens-size',diameter+'px');
    style.setProperty('--lens-left',left+'px');
    style.setProperty('--lens-top',top+'px');
    style.setProperty('--sample-size',(box.width*zoom)+'px '+(box.height*zoom)+'px');
    style.setProperty('--sample-point',(radius-x*box.width*zoom)+'px '+(radius-y*box.height*zoom)+'px');
    if(!examining || pinned!==lock) {
      pinned=lock;
      examining=true;
      stage.classList.add('magnified');
      stage.classList.toggle('locked',lock);
      panes.forEach(pane=>pane.setAttribute('aria-pressed',String(lock)));
      hint();
    }
  }
  function sample(e,lock) {
    const rect=e.currentTarget.getBoundingClientRect();
    inspect((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height,lock);
  }
  panes.forEach(pane=>{
    pane.setAttribute('role','button');
    pane.addEventListener('pointerdown',e=>{
      if(!slider.hidden || !e.isPrimary || e.button!==0) return;
      settle();
      hold={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,wasLocked:pinned};
      pane.setPointerCapture(e.pointerId);
      sample(e,false);
    });
    pane.addEventListener('pointermove',e=>{
      if(!slider.hidden || !e.isPrimary) return;
      if (hold) {
        if (hold.id!==e.pointerId) return;
        if(Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>5) hold.moved=true;
      } else if(e.pointerType!=='mouse'||pinned||movements.some(a=>a.playState==='running')) return;
      sample(e,false);
    });
    pane.addEventListener('pointerup',e=>{
      if (!hold||hold.id!==e.pointerId) return;
      const reset=hold.wasLocked&&!hold.moved;
      hold=null;
      if (reset) release(); else sample(e,true);
      cue('step');
    });
    pane.addEventListener('pointerleave',()=>{if(!hold&&!pinned)release();});
    pane.addEventListener('pointercancel',release);
    pane.addEventListener('lostpointercapture',e=>{if(e.target===pane && hold?.id===e.pointerId)release();});
    pane.addEventListener('click',e=>{
      if (e.detail===0 && slider.hidden) pinned?release():inspect(.5,.5,true);
    });
    pane.addEventListener('keydown',e=>{
      if (!slider.hidden || e.ctrlKey||e.altKey||e.metaKey) return;
      const step=e.shiftKey ? .01 : .04;
      if (e.key==='Enter' || e.code==='Space') {
        e.preventDefault();
        if(!e.repeat) pane.click();
      } else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const dx=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0;
        const dy=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0;
        inspect((examining?x:.5)+dx,(examining?y:.5)+dy,true);
      }
    });
  });
  window.addEventListener('resize',()=>{if(examining)release();});

  // Track the two original rectangles as they meet at a single cut. The
  // keyboard and slider already operate at their destination during travel.
  const moving=[...panes,...$$('.compare-heading,.compare-description,.compare-seek',modal)];
  let movements=[];
  function settle() {
    for (const animation of movements) animation.cancel();
    movements=[];
  }
  function carry(before) {
    const timing={duration:490,easing:'cubic-bezier(.19,1,.22,1)'};
    moving.forEach((node,i)=>{
      const b=before[i],r=node.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const from={transformOrigin:'0 0',transform:'translate('+(b.left-r.left)+'px,'+(b.top-r.top)+'px)'};
      const to={transformOrigin:'0 0',transform:'none'};
      if (i<panes.length) {
        from.transform+=' scale('+(b.width/r.width)+','+(b.height/r.height)+')';
        const clip=getComputedStyle(node).clipPath;
        from.clipPath=b.clip==='none'?'inset(0%)':b.clip;
        to.clipPath=clip==='none'?'inset(0%)':clip;
      }
      movements.push(node.animate([from,to],timing));
    });
    for (const caption of $$('figcaption',stage)) {
      movements.push(caption.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
        {delay:225,duration:250,easing:'ease-out',fill:'backwards'}));
    }
    if(!slider.hidden) movements.push(slider.animate([{opacity:0},{opacity:1}],{delay:180,duration:280,fill:'backwards'}));
  }
  function place() {
    const pct=Number(input.value);
    stage.style.setProperty('--dividing',pct+'%');
    const moveLeft=selected.file==='wing';
    input.setAttribute('aria-valuetext','左侧 '+(moveLeft?'B':'A')+' 帧 '+pct+'%，右侧 '+(moveLeft?'A':'B')+' 帧 '+(100-pct)+'%');
  }
  function changeMode(wipe,animate=false) {
    settle();
    lastTap=tap=null;
    cancelAnimationFrame(recenter);
    stage.classList.remove('comparing');
    stage.classList.remove('appear');
    const before=animate&&!reduced.matches&&stage.animate ? moving.map(node=>{
      const {top,left,width,height}=node.getBoundingClientRect();
      return {top,left,width,height,clip:getComputedStyle(node).clipPath};
    }):null;
    for (const mode of modes) mode.setAttribute('aria-pressed',String((mode.dataset.mode==='wipe')===wipe));
    slider.hidden=!wipe;
    stage.classList.toggle('wipe',wipe);
    panes.forEach(pane=>{pane.inert=wipe;pane.tabIndex=wipe?-1:0;});
    release();
    if(wipe) {
      input.value='50';
      place();
    }
    moveIndex();
    if(before)carry(before);
    else restart(stage,'appear');
  }
  // Two views share one film gate. Split the image at its midpoint, then
  // unpack into the two full frames, stacked vertically on a narrow page.
  const paper=document.createElement('div');
  paper.className='print-underlay';
  paper.setAttribute('aria-hidden','true');
  paper.hidden=true;
  modal.prepend(paper);
  modal.classList.add('pair-projector');
  const selector=modes[0].parentElement;
  let inFlight=[], clean, pendingClose, resetting;
  function moveIndex(){
    if(!modal.open)return;
    const on=modes[slider.hidden?0:1];
    selector.style.setProperty('--chosen-left',on.offsetLeft+'px');
    selector.style.setProperty('--chosen-width',on.offsetWidth+'px');
  }
  if('ResizeObserver' in window)new ResizeObserver(moveIndex).observe(selector);
  const settleGate=()=>{
    clearTimeout(clean);
    for(const a of inFlight)a.cancel();
    inFlight=[];
    paper.hidden=true;
    modal.classList.remove('opening-prints');
    if(pendingClose){
      const finish=pendingClose;
      pendingClose=null;
      finish();
    }
  };
  const project=(back=false,target=-1,done=null)=>{
    if(reduced.matches || !modal.animate){
      done?.();
      return;
    }
    const aperture=$('#viewer .screen').getBoundingClientRect();
    const boxes=panes.map(el=>el.getBoundingClientRect());
    const joined=!slider.hidden;
    const vertical=!joined && Math.abs(boxes[1].top-boxes[0].top)>boxes[0].height*.55;
    const closeEnough=aperture.bottom>10 && aperture.top<innerHeight-10;
    const length=back?384:624;
    const ease=back?'cubic-bezier(.51,.01,.2,.99)':'cubic-bezier(.31,.36,.16,1)';
    pendingClose=done;
    paper.hidden=false;
    modal.classList.add('opening-prints');
    const roll=(el,keys,start=0,span=1)=>{
      const motion=el.animate(keys,{easing:ease,duration:Math.round(length*span),
        delay:Math.round(length*start),fill:'both'});
      inFlight.push(motion);
      return motion;
    };
    roll(paper,back?[{opacity:1},{opacity:.87,offset:.64},{opacity:0}]:
      [{opacity:0},{opacity:.7,offset:.18},{opacity:1}],0,back?1:.68);
    const edges=vertical?
      ['inset(0% 0% 50% 0%)','inset(50% 0% 0% 0%)']:
      ['inset(0% 50% 0% 0%)','inset(0% 0% 0% 50%)'];
    for(const [i,pane] of panes.entries()){
      const box=boxes[i];
      if(!box.width||!box.height)continue;
      const dx=closeEnough ? (aperture.left-box.left)+(aperture.width-box.width)*.5 : 0;
      const dy=closeEnough ? (aperture.top-box.top)+(aperture.height-box.height)*.5 : (i?42:-42);
      const f=closeEnough? aperture.width/box.width:.94;
      const clip=joined?getComputedStyle(pane).clipPath:'none';
      const cut=clip==='none'?'inset(0% 0% 0% 0%)':clip;
      const from={
        transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+f+')',
        clipPath:target<0&&!joined&&closeEnough?edges[i]:cut,opacity:0
      };
      const to={transform:'none',opacity:1,clipPath:cut};
      // Exit with a chosen frame: preserve its full field while the other
      // image and all type retreat. For a wipe keep the current cut intact.
      if(back&&target>=0&&target!==i&&!joined){
        roll(pane,[to,{transform:'scale(.93)',opacity:0}],0,.53);
      }else{
        const full=back?{...from,opacity:1,offset:.78}:{...from,opacity:1,offset:.09};
        roll(pane,back?[to,full,from]:[from,full,to]);
      }
    }
    const stories=$$('.compare-bar,.compare-heading,figcaption,.compare-description,.compare-seek,.compare-slider',modal);
    stories.forEach((node,i)=>{
      if(node.hidden)return;
      const off={opacity:0,transform:'translateY('+(i===0?-18:20)+'px)',clipPath:'inset(0 0 90% 0)'};
      const on={opacity:1,transform:'none',clipPath:'inset(-10px)'};
      roll(node,back?[on,off]:[off,on],back?0:.21+i*.038,back ? .52 : .55);
    });
    clean=setTimeout(settleGate,length+5);
  };
  const accelerate=()=>{
    if(modal.open&&inFlight.length&&!pendingClose)settleGate();
  };
  for(const event of ['pointerdown','wheel','keydown','touchmove']) {
    modal.addEventListener(event,accelerate,{capture:true,passive:true});
  }
  const endAll=()=>{
    if(!modal.open)return;
    settleGate();settle();moveIndex();
  };
  reduced.addEventListener('change',endAll);
  window.addEventListener('resize',endAll);
  function hide(target=-1) {
    if (!modal.open || modal.classList.contains('out'))return;
    settleGate();
    settle();
    release();
    clearTimeout(resetting);
    if(target>=0)prepareReturn(selected.pair.points[target][0]);
    const back=()=>{
      modal.classList.remove('out');
      modal.close();
      document.dispatchEvent(new Event('folio:overlay'));
      if(target>=0) jump(selected.pair.points[target][0]);
    };
    cue('close');
    modal.classList.add('out');
    project(true,target,back);
  }
  function show(shot,index) {
    settleGate();
    clearTimeout(resetting);
    selected=shot;
    const pair=shot.pair;
    $('.compare-serial',modal).textContent='03 / '+Site.two(index+1);
    $('.compare-category',modal).textContent=pair.tag+' · 两帧对照';
    $('#compare-title',modal).textContent=pair.title;
    $('.compare-delta',modal).textContent='相隔 '+(pair.points[1][0]-pair.points[0][0])+' 帧';
    $('.compare-description p',modal).textContent=pair.note;
    pair.points.forEach(([frame,caption],i)=>{
      const fig=pictures[i];
      const side=i?'B':'A';
      const stamp=timecode(shot.base+frame);
      const art=$('img',fig);
      art.alt=caption;
      art.src=Site.asset('assets/reel/'+shot.file+'-'+side.toLowerCase()+'.webp');
      art.draggable=false;
      lenses[i].style.backgroundImage='url("'+art.src+'")';
      panes[i].setAttribute('aria-label',caption+'，同步放大。用方向键查看相同位置，按回车切换。');
      $('svg',fig).innerHTML=marks(frame);
      $('figcaption .mono',fig).textContent=side+'   '+stamp;
      $('figcaption span:last-child',fig).textContent=caption;
      seek[i].setAttribute('aria-label','回到 '+side+' 帧 '+stamp+'，'+caption);
    });
    stage.classList.add('marked','new-pair');
    resetting=setTimeout(()=>stage.classList.remove('new-pair'),1020);
    // The subject travels left. The later exposure is on the left in a wipe
    // so both silhouettes are visible when the control sits at the midpoint.
    stage.classList.toggle('leftward',shot.file==='wing');
    lines.setAttribute('aria-pressed','true');
    modal.classList.remove('out');
    modal.showModal();
    changeMode(false);
    modal.scrollTop=0;
    close.focus({preventScroll:true});
    project();
    cue('open',index);
    document.dispatchEvent(new Event('folio:overlay'));
  }
  modes.forEach(b=>b.addEventListener('click',()=>{
    if (b.getAttribute('aria-pressed')==='true') return;
    const wipe=b.dataset.mode==='wipe';
    changeMode(wipe,true);
    if (wipe && b.matches(':focus-visible')) input.focus({preventScroll:true});
    cue('select',wipe?1:0);
  }));
  input.addEventListener('input',place);
  input.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0) return;
    cancelAnimationFrame(recenter);
    tap={x:e.clientX,y:e.clientY};
    stage.classList.add('comparing');
  });
  input.addEventListener('pointerup',e=>{
    stage.classList.remove('comparing');
    if (!tap||Math.hypot(tap.x-e.clientX,tap.y-e.clientY)>6) {lastTap=tap=null;return;}
    const now=performance.now();
    if (lastTap&&now-lastTap.time<380&&Math.hypot(tap.x-lastTap.x,tap.y-lastTap.y)<18) {
      // A touch range may never emit click. Firefox updates its final value
      // after pointerup. Wait until the native action has finished.
      recenter=requestAnimationFrame(()=>{input.value=50;place();cue('step');});
      lastTap=null;
    } else lastTap={...tap,time:now};
    tap=null;
  });
  for(const event of ['pointercancel','blur']) input.addEventListener(event,()=>{lastTap=tap=null;stage.classList.remove('comparing');});
  lines.addEventListener('click',()=>{
    stage.classList.remove('new-pair');
    const on=stage.classList.toggle('marked');
    lines.setAttribute('aria-pressed',String(on));
    cue('step');
  });
  seek.forEach((b,i)=>b.addEventListener('click',()=>hide(i)));
  close.addEventListener('click',()=>hide());
  modal.addEventListener('cancel',event=>{event.preventDefault();hide();});
  return show;
}
