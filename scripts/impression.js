'use strict';

// The print sits behind the original headshot. No replacement portrait, digital
// cut-out or pixel readback is required, even from a file:// URL.
(() => {
  const { $, $$, clamp, reduced, fine }=Site;
  const figure=$('.portrait'), profile=$('#profile'), contact=$('#contact');
  if(!figure || !contact || !profile || !('IntersectionObserver' in window))return;
  const plate=$('div',figure);
  const jobs=$$('.job',profile);
  const history=$('.history',profile);
  const mix=(a,b,t)=>a+(b-a)*t;
  const {sin,cos,PI}=Math, tau=2*PI;
  const ease=x=>clamp(x)**2*(3-2*clamp(x));

  function mountPrint() {
    const screen=document.createElement('canvas');
    const g=screen.getContext('2d');
    if(!g || !window.Path2D)return;
    screen.setAttribute('aria-hidden','true');
    screen.className='portrait-press';
    plate.append(screen);
    plate.classList.add('printed');
    // The photo and its background artwork share a top-centred, 1060 × 1325
    // coordinate space. Keep the entire face outside the print on all sizes.
    const contour=new Path2D(
      'M-10 -10H1070V922C1054 881 1044 872 1019 859Q904 791 762 722'+
      'Q723 682 708 648Q699 632 690 629Q682 615 677 614Q680 568 696 520'+
      'Q725 523 730 493Q740 478 750 430Q757 392 740 385Q772 301 765 256'+
      'C764 207 735 170 699 145Q656 98 610 82C573 59 486 45 443 103'+
      'Q415 94 391 119C349 130 329 172 308 201Q290 237 297 292L323 383'+
      'Q304 392 314 435Q318 464 327 488Q326 513 347 518Q356 591 403 642'+
      'L409 672Q399 684 382 712L158 800Q111 821 99 938L70 1089L71 1110'+
      'Q49 1166 53 1199L34 1292L8 1340H-10Z'
    );
    let width,height,ratio,visible=false,frame=0,stamp=0;
    let progress=0,target=0,turn=0,start=-Infinity,tick=-Infinity;
    let px=0,py=0,dx=0,dy=0,glow=0,lit=false,hovered=-1;
    let scroll=0,resizePending=true;
    function measure() {
      width=plate.clientWidth;
      height=plate.clientHeight;
      if(!width||!height)return;
      ratio=Math.min(2,devicePixelRatio||1,1340/width);
      screen.width=Math.round(width*ratio);
      screen.height=Math.round(height*ratio);
      g.setTransform(screen.width/1060,0,0,screen.height*width/height/1060,0,0);
      resizePending=false;
    }
    // A family of ruled ribbons on a tilted torus. The gauge changes with
    // the four milestones, angular momentum comes from scrolling and touch.
    const scores=[
      [542,140,.74,-.60,2,377,543],
      [421,142,.26, .62,3,702,458],
      [541,166,.87, .74,1,563,658],
      [466,139,.32,-.48,4,407,401]
    ];
    function draw(exposure,ink){
      if(resizePending)measure();
      if(!width || !height)return;
      const short=width<290, rows=short?27:42, segments=short?88:128;
      const index=Math.floor(progress), next=Math.min(index+1,3), frac=progress-index;
      const [radius,arc,tilt,twist,,x0,y0]=scores[index].map((v,i)=>mix(v,scores[next][i],frac));
      const yaw=twist+turn+px*.46;
      const pitch=tilt+.21*py+.14*sin(turn)+.46*(1-exposure);
      const sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch);
      const cx=x0+px*95,cy0=y0+py*72;
      g.clearRect(0,0,1060,1325);
      g.save();
      g.clip(contour);
      const paper=g.createLinearGradient(0,0,920,1260);
      paper.addColorStop(0,'#c9d4e3');
      paper.addColorStop(.52,'#e6e9e8');
      paper.addColorStop(1,'#cad3e2');
      g.fillStyle=paper;
      g.fillRect(0,0,1060,1325);
      g.translate(cx,cy0);
      const r=(345+67*sin(2*turn)+76*glow+49*ink)*(.34+.66*exposure);
      const sun=g.createRadialGradient(-r*.36,-r*.68,r*.02,0,0,r*1.03);
      sun.addColorStop(0,'#5687ff');
      sun.addColorStop(.75,'#153be8');
      sun.addColorStop(1,'#0b28c8');
      g.beginPath(); g.arc(0,0,r,0,tau); g.fillStyle=sun; g.fill();
      const strands=new Path2D();
      const cols=[];
      for(let j=0;j<=segments;j++) {
        const a=tau*j/segments,theta=a+turn;
        const ripple=mix(sin(theta*scores[index][4]),sin(theta*scores[next][4]),frac);
        const wave=mix(cos(theta*scores[index][4]),cos(theta*scores[next][4]),frac);
        cols.push([cos(a),sin(a),ripple,wave]);
      }
      for(let k=0;k<=rows;k++){
        const t=k/rows,u=(t-.5)*2;
        const depth=arc*(1.1+glow*.31+.18*ink);
        const step=.75*PI*u+turn*.45;
        const xd=cos(step)*depth,yd=sin(step)*depth;
        for(let j=0;j<=segments;j++){
          const [x,y,ripple,wave]=cols[j];
          const length=radius+(xd*ripple-yd*wave)*.92+u*32+60*(1-exposure);
          const z=xd*wave+yd*ripple*.96;
          const X=x*length,Y=y*length*cp-z*sp,Z=y*length*sp+z*cp;
          const lens=1480/(1590-Z);
          const xx=(X*cy-Y*sy)*lens, yy=(Y*cy+X*sy)*lens;
          if(!j)strands.moveTo(xx,yy);else strands.lineTo(xx,yy);
        }
      }
      g.lineJoin='round';
      g.strokeStyle='#0c35cd';
      g.lineWidth=short?2.35:1.74;
      g.globalAlpha=short ? .61 : .71;
      g.stroke(strands);
      g.save();
      g.beginPath();g.arc(0,0,r,0,tau);g.clip();
      g.strokeStyle='#eff8ff';
      g.globalAlpha=.64;
      g.stroke(strands);
      g.restore();
      g.lineWidth=short?2:1.4;
      g.strokeStyle='#2949a6';
      g.globalAlpha=.56;
      g.beginPath();g.arc(0,0,r+19,0,tau);g.stroke();
      g.rotate(-.73+turn*.88);
      for(const s of [-1,1]){
        const h=(r+19)*s;
        g.beginPath();
        g.arc(h,0,9,0,tau);g.fillStyle='#1634dd';g.fill();
        g.beginPath();g.arc(h,0,19,0,tau);g.stroke();
      }
      g.restore();
    }
    function animation(now){
      frame=0;
      if(!visible||document.hidden||plate.offsetWidth===0)return;
      const dt=clamp(now-(stamp||now-16),1,60);
      const quiet=reduced.matches;
      if(!quiet&&stamp&&now-stamp<1000/72){request();return;}
      const exposure=quiet?1:ease((now-start)/980);
      const ink=quiet?0:sin(PI*ease((now-tick)/945));
      const damp=quiet?1:1-Math.exp(-dt/192);
      const fluid=quiet?1:1-Math.exp(-dt/235);
      progress=mix(progress,target,damp);
      turn=mix(turn,(scroll*.86+target*.77)+(1-exposure)*1.62,fluid);
      px=mix(px,dx,damp);py=mix(py,dy,damp);glow=mix(glow,+lit,damp);
      stamp=now;
      draw(exposure,ink);
      const delta=Math.abs(progress-target)+Math.abs(px-dx)+Math.abs(py-dy)+Math.abs(glow-(+lit))+Math.abs(turn-(scroll*.86+target*.77));
      if(!quiet && (delta>.003||exposure<1||now-tick<945))request();
      else stamp=0;
    }
    function request(){
      if(!visible||frame||document.hidden)return;
      frame=requestAnimationFrame(animation);
    }
    function readPosition(){
      if(!visible)return;
      // Reuse the reading gauge measured by site.js. Never force layout
      // while rotating a large print on a high-refresh display.
      const val=clamp(Number(history.style.getPropertyValue('--elapsed'))||0);
      const j=jobs.findIndex(item=>item.classList.contains('reading'));
      const i=hovered>=0?hovered:j>=0?j:val>.98?jobs.length-1:0;
      if(i!==target||val!==scroll){
        if(i!==target)tick=performance.now();
        target=i;scroll=val;
        request();
      }
    }
    function reset(){
      dx=dy=0;
      lit=false;
      request();
    }
    function move(e){
      if(!visible||reduced.matches||!e.isPrimary)return;
      const rect=plate.getBoundingClientRect();
      dx=clamp((e.clientX-rect.left)/rect.width)*2-1;
      dy=clamp((e.clientY-rect.top)/rect.height)*2-1;
      lit=true;
      request();
    }
    plate.addEventListener('pointermove',move,{passive:true});
    plate.addEventListener('pointerdown',move,{passive:true});
    plate.addEventListener('pointerleave',reset);
    plate.addEventListener('pointercancel',reset);
    plate.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')reset()});
    jobs.forEach((job,i)=>{
      const inspect=()=>{hovered=i;readPosition()};
      const leave=()=>{hovered=-1;readPosition()};
      job.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&fine.matches)inspect()});
      job.addEventListener('pointerleave',leave);
      job.addEventListener('focusin',inspect);
      job.addEventListener('focusout',leave);
    });
    function resetSize(){resizePending=true;request();}
    new ResizeObserver(resetSize).observe(plate);
    function launch(delay=0){
      start=performance.now()+delay;
      request();
    }
    new IntersectionObserver(items=>{
      visible=items.at(-1).isIntersecting;
      if(!visible){
        cancelAnimationFrame(frame);frame=stamp=0;hovered=-1;reset();return;
      }
      readPosition();if(performance.now()-start>1700)launch();
      request();
    },{threshold:.035}).observe(plate);
    document.addEventListener('visibilitychange',request);
    reduced.addEventListener('change',reset);
    new MutationObserver(readPosition).observe(history,{attributes:true,attributeFilter:['style']});
    document.addEventListener('folio:land',e=>{if(e.detail.id==='profile')launch(e.detail.delay||0)});
  }
  mountPrint();

  // Give each corner of the spread its own entrance. If a long chapter cut
  // is still covering the page, align the first mark with the moment it lifts.
  const running=new Map();
  function expose(el,keys,duration,delay,easing='cubic-bezier(.19,1,.22,1)'){
    if(!el?.animate||reduced.matches||document.hidden)return;
    running.get(el)?.cancel();
    const a=el.animate(keys,{duration,delay,easing,fill:'backwards'});
    running.set(el,a);
    const remove=()=>{if(running.get(el)===a)running.delete(el)};
    a.onfinish=remove;a.oncancel=remove;
  }
  reduced.addEventListener('change',()=>{
    if(reduced.matches)for(const anim of running.values())anim.cancel();
  });
  function enter(el,section,play,fraction=.26){
    let near=false,deadline=0;
    new IntersectionObserver(items=>{
      const entry=items.at(-1);
      if(!entry.isIntersecting){near=false;return;}
      if(near || entry.intersectionRatio<fraction)return;
      near=true;
      play(Math.max(deadline-performance.now(),0));
    },{threshold:[0,fraction]}).observe(el);
    document.addEventListener('folio:land',event=>{
      if(event.detail.id!==section.id)return;
      deadline=performance.now()+(event.detail.delay||0);
      if(near)play(event.detail.delay||0);
    });
  }
  for(const section of [profile,contact]){
    const h=$('h2.display',section);
    if(!h)continue;
    const pieces=[];
    const raw=h.firstChild;
    if(raw?.nodeType!==3)continue;
    h.setAttribute('aria-label',h.textContent.trim());
    for(const ch of raw.textContent){
      const glyph=document.createElement('i');
      glyph.textContent=ch;glyph.className='lead-type';
      glyph.setAttribute('aria-hidden','true');
      pieces.push(glyph);
      h.insertBefore(glyph,raw);
    }
    raw.remove();
    const dot=$('span',h);
    enter(h,section,delay=>{
      const last=section===contact;
      pieces.forEach((glyph,i)=>{
        const step=last?(pieces.length-1-i):i;
        const keys=[
          {transform:'perspective(460px) translate3d(0,54%,0) rotateX(-69deg)',opacity:0,color:last?'#668aff':'#1647ed'},
          {transform:'perspective(460px) translate3d(0,-3%,0) rotateX(1deg)',opacity:1,color:last?'#a9c5ff':'#224fee',offset:.57},
          {transform:'perspective(460px) translate3d(0,0,0) rotateX(0deg)',opacity:1,color:last?'#f6f6f1':'#131418'}
        ];
        expose(glyph,keys,855,delay+step*73+(last?83:20),'cubic-bezier(.16,.79,.32,1)');
      });
      if(dot)expose(dot,[{opacity:0,transform:'scale(2.6)'},{opacity:1,transform:'none'}],635,delay+30);
    });
  }
  const marker=document.createElement('b');
  marker.className='reading-needle';
  marker.setAttribute('aria-hidden','true');
  history.append(marker);
  const mark=active=>{
    if(reduced.matches)return;
    const target=active?.querySelector('.job-label');
    if(target)expose(target,[
      {opacity:.5,transform:'translate3d(5px,0,0)'},
      {opacity:1,transform:'translate3d(0,0,0)'}
    ],475,20);
  };
  new MutationObserver(entries=>{
    for(const {target} of entries)if(target.classList.contains('reading'))mark(target);
  }).observe(history,{subtree:true,attributes:true,attributeFilter:['class']});
  // A stepped developing edge. Keep the face on one uninterrupted register
  // and let narrow strips towards the sides print a fraction later.
  function register(a,b,c,d,e){
    return 'polygon(0 0,100% 0,100% '+e+'%,84% '+e+'%,84% '+d+'%,73% '+d+'%,73% '+c+'%,30% '+c+'%,30% '+b+'%,13% '+b+'%,13% '+a+'%,0 '+a+'%)';
  }
  enter(plate,profile,delay=>{
    expose(plate,[
      {clipPath:register(0,0,0,0,0)},
      {clipPath:register(4,12,58,21,0),offset:.23},
      {clipPath:register(40,72,90,81,59),offset:.47},
      {clipPath:register(100,100,100,100,100)}
    ],925,delay,'cubic-bezier(.22,.69,.29,1)');
    expose($('figcaption',figure),[
      {opacity:0,transform:'translateY(-13px)'},
      {opacity:1,transform:'none'}
    ],615,delay+305);
  },.15);

  function spark(){
    const art=$('.touch-art',contact),wire=art&&$('svg',art);
    if(!wire)return;
    const node=(tag,attrs)=>{
      const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
      Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,value));
      return el;
    };
    const rays=node('g',{class:'tendon-etch'});
    const lines=[];
    for(let i=-5;i<=5;i++){
      const u=i/5;
      // One continuous pulse. Use the measured joints on the sculpture so
      // that each glint appears when its path actually passes that joint.
      const d='M142 549 Q242 '+(495+u*56)+' 382 459 '+
        'C523 '+(406-u*45)+' 612 '+(479+u*30)+' 747 414 '+
        'C873 '+(335+u*44)+' 995 '+(373+u*31)+' 1112 286 '+
        'Q1303 '+(137-u*113)+' 1560 '+(97+u*68);
      const line=node('path',{d,pathLength:1,stroke:i===0?'#f6ffff':i%2?'#4b77ff':'#7edaff',
        'stroke-width':i===0?3.1:1.45,'stroke-linecap':'round','stroke-dasharray':'.185 1.25'});
      rays.append(line);lines.push(line);
    }
    // A second family of paths fans out above the marble. Its wider spacing
    // reads at phone scale while the main paths stay on the knuckles.
    const plume=[];
    for(let i=0;i<13;i++){
      const a=i/12, wave=sin(a*PI*1.45);
      const d='M142 549 C'+(300+105*wave)+' '+(341-a*189)+' '+(486+a*156)+' '+(177-a*127)+' 747 414 '+
        'C905 '+(530-a*103)+' '+(1024-wave*114)+' '+(315-a*143)+' 1112 286 Q1278 '+(194+a*84)+' 1548 '+(94+a*69);
      const path=node('path',{d,pathLength:1,'stroke-width':i%3?1.3:1.7,stroke:i%3?'#4276ff':'#96b5ff','stroke-dasharray':'.51 1.52'});
      plume.push(path);rays.append(path);
    }
    const points=[[142,549],[382,459],[747,414],[1112,286]];
    const rings=points.map(([cx,cy],i)=>{
      const ring=node('circle',{cx,cy,r:[64,32,49,66][i],'stroke-width':2,stroke:'#b3d8ff'});
      rays.append(ring);return ring;
    });
    wire.append(rays);
    function light(back,delay){
      if(reduced.matches)return;
      const pace=back?1030:1210;
      lines.forEach((el,i)=>{
        const shine=i===5?1:.78;
        const keys=[
          {strokeDashoffset:back?'.185':'-1',opacity:0},
          {opacity:shine,offset:.17},
          {opacity:shine,offset:.76},
          {strokeDashoffset:back?'-1':'.185',opacity:0}
        ];
        expose(el,keys,pace,delay+Math.abs(i-5)*37,'cubic-bezier(.34,.03,.3,1)');
      });
      plume.forEach((el,i)=>{
        const intensity=i%3 ? .5 : .79;
        expose(el,[
          {strokeDashoffset:back?'.51':'-1',opacity:0},
          {opacity:intensity,offset:.375},
          {opacity:intensity,offset:.67},
          {strokeDashoffset:back?'-1':'.51',opacity:0}
        ],pace*1.14,delay+i*13,'cubic-bezier(.45,.04,.31,1)');
      });
      rings.forEach((el,i)=>{
        const pos=[0,.2,.43,.69][i];
        expose(el,[
          {transform:'scale(.25)',opacity:0},
          {transform:'scale(.72)',opacity:.9,offset:.22},
          {transform:'scale(2.36)',opacity:0}
        ],720,delay+pace*(back?pos*.55:.6-pos*.55),'ease-out');
      });

    }
    enter(art,contact,delay=>{
      light(false,delay);
      expose($('img',art),[
        {transform:'translate3d(11%,0,0)',opacity:.25,clipPath:'polygon(77% 0,100% 0,100% 100%,57% 100%)'},
        {transform:'none',opacity:1,clipPath:'polygon(0% 0,100% 0,100% 100%,-20% 100%)'}
      ],1000,delay,'cubic-bezier(.23,.73,.21,1)');
    });
    $$('.contact-links button use',contact).forEach(use=>{
      new MutationObserver(()=>{
        if(use.getAttribute('href')==='#i-check')light(true,545);
      }).observe(use,{attributes:true,attributeFilter:['href']});
    });
  }
  spark();

})();
