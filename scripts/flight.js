'use strict';

(() => {
  const { $, $$, clamp, fine, reduced, watchScroll, navPlan, cue } = Site;
  const hero = $('.hero');
  const stage = $('.hero-stage');
  const photo = $('.flight-object');
  const plates = $('#flight-stage');
  const toggle = $('.blueprint-button');
  const label = $('b',toggle);
  const caption = $('small',toggle);
  const probe = $('.probe');
  const box = $('.aperture');
  const probeText = $('span',probe);
  const handle = $('.drag-mark');
  const slant = .107, startEdge = 1.125, distance = 1.21;
  const air = $('#air');
  const ctx = air.getContext('2d', { alpha:true });
  const tau = Math.PI * 2;
  const smooth = v => clamp(v) ** 2 * (3 - 2 * clamp(v));
  const fixed = x => Math.round(x * 100) * .01;

  // The paths are plotted in photographic coordinates. Each primary feather
  // has a distinct direction, camber, length and rachis (the central shaft).
  function feather(x,y,X,Y,width,bend,kind='',detail=1) {
    const dx=X-x,dy=Y-y,d=Math.hypot(dx,dy);
    const nx=-dy/d, ny=dx/d;
    const pt = (t,a=0) => fixed(x+t*dx+a*nx)+' '+fixed(y+t*dy+a*ny);
    const spine = 'M'+pt(0)+' C'+pt(.34,bend*.32)+' '+pt(.81,bend)+' '+pt(1);
    const outer = 'M'+pt(0)+' C'+pt(.35,bend*.22-width*.31)+' '+pt(.85,bend-width*.92)+' '+pt(1)+
      ' C'+pt(.94,bend*.92+width*.78)+' '+pt(.61,bend+width*.74)+' '+pt(.44,bend*.51+width*.46)+
      ' Q'+pt(.21,bend*.17+width*.36)+' '+pt(0)+'Z';
    const lines = kind.includes('splash') ? 'splash-line' : 'detail';
    return '<path class="vane '+kind+'" d="'+outer+'"/>'+(detail ? '<path class="'+lines+'" d="'+spine+'"/>' : '');
  }

  function drafting() {
    const primaries = [
      [582,178,56,70],[607,147,67,72],[660,104,75,86],[721,68,79,90],
      [786,43,76,94],[854,31,75,95],[921,26,76,96],[985,34,74,99],
      [1046,49,72,98],[1104,80,71,94],[1150,102,74,85],[1191,138,73,76],
      [1236,189,78,58],[1263,245,64,56],[1297,312,66,50],[1315,376,55,46]
    ];
    const secondaries = [
      [578,176,29,78],[613,178,35,72],[670,188,44,56],[721,210,41,53],[753,257,39,42],
      [782,308,44,35],[801,368,48,37],[807,428,44,17],[802,492,45,12],[787,548,44,-2],
      [764,591,43,-9],[741,621,38,-14],[721,654,36,-12],[692,688,41,-12],[662,710,37,-10],[639,727,34,-6]
    ];
    const tail = [[855,772,23,21],[927,788,36,17],[1003,835,37,20],[1028,865,39,25],
      [1004,912,43,18],[945,961,49,15],[877,959,43,21],[818,945,34,16],[775,919,35,28]];
    const out = [`<g class="datum">
      <path opacity=".52" d="M108 655H1452M269 699L1334 285M315 566V809M522 32V862M936 20V978M184 805H1377" stroke-dasharray="3 6"/>
      <path d="M382 122h-32v32m946-32h32v32M350 840v32h32m914 0h32v-32" stroke-width="2"/>
      <circle cx="546" cy="581" r="216"/><circle cx="546" cy="581" r="240" stroke-dasharray="2 6"/>
      <circle cx="311" cy="653" r="74"/><circle cx="934" cy="806" r="103"/>
      <path d="M532 561L638 234 914 28M531 561L1004 912M427 631L407 406H326M937 856h234l102-102"/>
      <path d="M573 159C737 -55 1109 -43 1260 214" stroke-dasharray="3 6"/>`];
    primaries.forEach(([x,y]) => out.push('<path d="M549 552L'+x+' '+y+'" opacity=".51"/>'));
    out.push('</g>');
    tail.forEach(([x,y,w,b],i) => out.push(feather(574+i*7,715+i*9,x,y,w,b, i===3 || i===4?'splash':'')));
    out.push(`<path class="hull" d="M269 699q3-16 15-26c6-36 33-48 61-44q35 15 89 2Q500 558 530 483Q635 500 693 666L640 717Q692 766 753 798Q672 838 601 799Q495 789 423 748Q345 691 301 687Z"/>
      <path class="detail" d="M280 683l29-14 23-4M274 694q17-12 37-12M288 663q74-41 161-29M342 666q58-8 87 3q73 45 167 68M397 700q120 69 216 68M503 772q38 5 51-8M548 775q26-4 37 24l-9 7-27-16m12-4 17 22q3 5 10-4"/>
      <path class="splash" d="M269 699q5-16 18-19l20-5-13 11Z"/>
      <circle cx="315" cy="655" r="14"/><circle class="foil" cx="315" cy="655" r="9"/><circle cx="312.2" cy="651" fill="#fff" stroke="none" r="2.8"/>`);
    for(let i=primaries.length-1;i>=0;i--) {
      const [x,y,w,b]=primaries[i];
      const fill = i>6&&i<12?'splash':'';
      out.push(feather(504+i*9,526+i*12,x,y,w,b,fill));
    }
    for(let i=secondaries.length-1;i>=0;i--){
      const [x,y,w,b]=secondaries[i];
      out.push(feather(504+Math.sin(i*.19)*26,505+i*7,x,y,w,b,i===1||i===2?'splash':''));
    }
    out.push(`<path class="hull" d="M433 643Q469 544 519 493T610 389Q575 471 613 473Q550 523 600 536Q544 549 575 576Q550 575 559 605Q514 590 532 625Q487 612 505 646Q475 633 480 661Z"/>`);
    for(let i=0;i<10;i++) {
      const a = -1.08+i*.18;
      out.push(feather(464+i*5,591+i*3,512+129*Math.cos(a),537+134*Math.sin(a),20,-4,i===7?'splash':'',i%3===0));
    }
    out.push(`<g class="measure">
      <path stroke-dasharray="6 4" d="M315 655L516 560 752 252 921 26M315 655l232 59 210 82 239 111"/>
      <circle cx="516" cy="560" r="45"/><circle cx="516" cy="560" r="51" stroke-dasharray="3 6"/>
      <path d="M453 560h126m-63-63v126M546 714l156-29 83-141 6-241"/>
      <circle cx="546" cy="714" r="15"/><circle cx="752" cy="252" r="22"/>
      <circle cx="757" cy="796" r="15"/><circle cx="996" cy="907" r="12"/>
      <path d="M543 714h10m-5-5v10M258 655h116m-59-59v117"/>
      <path d="M913 124q211 22 259 207m-327-82L1053 35M784 182l36 114"/>
      <path stroke-dasharray="2 4" d="M502 590Q633 83 926 48M782 776A362 362 0 0 0 1100 585"/>
    </g>`);
    for (const [x,y,k] of [[479,510,1],[753,254,2],[992,907,3],[925,74,4],[380,680,5]]) {
      out.push('<circle class="foil" cx="'+x+'" cy="'+y+'" r="10"/><text x="'+x+'" y="'+(y+3.9)+'" fill="white" stroke="none" text-anchor="middle" font-family="DM,monospace" font-size="11">'+k+'</text>');
    }
    out.push(`<g class="technical">
      <text x="346" y="107">STUDY / A</text><text x="352" y="897">DOVE · 1536 × 1024</text>
      <text x="320" y="387" text-anchor="end">A.01</text><text x="320" y="405" text-anchor="end">FOCAL POINT</text>
      <text x="1290" y="750">A.03</text><text x="1290" y="770">DIRECTION</text>
      <text x="1097" y="783">A.02</text><text x="1097" y="801">BALANCE</text>
    </g>`);
    $('#drawing').innerHTML='<g class="contours" id="flight-geometry">'+out.join('')+'</g>';
    const rays = $$('.vane + path',$('#drawing'));
    const negatives = [
      'M41 655H315Q445 621 516 560L752 252 921 26',
      'M315 655 546 714 757 796 996 907H1322',
      ...rays.filter((_,i)=>i<27).map(el=>el.getAttribute('d'))
    ];
    $('.flash-paths').innerHTML=negatives.map((d,i)=>
      '<path pathLength="1" d="'+d+'" style="--lag:'+Math.min(i*13,360)+'ms"/>'
    ).join('');
    // Batch the 240 ticks into two paths instead of 240 rotating SVG elements.
    const long=[],short=[];
    for (let i=0;i<240;i++) {
      const a=2*Math.PI*i/240;
      const tick=(r)=>Math.round((823+r*Math.sin(a))*10)/10+' '+Math.round((499-r*Math.cos(a))*10)/10;
      (i%10?short:long).push('M'+tick(396)+'L'+tick(i%10?402:415));
    }
    $('.compass-ticks').innerHTML='<path stroke-width="2.2" d="'+long.join('')+'"/><path stroke-width="1.2" d="'+short.join('')+'"/>';
  }
  drafting();
  const pinions=tracePinions(photo,hero);

  // A small perspective particle field. Each fleck has an individual orbit,
  // depth and phase; the nearby down feathers roll and drift with the air.
  function randomSequence(seed) {
    return () => { seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed / 4294967296; };
  }
  const rand = randomSequence(2603);
  const flock = createPaperFlight(stage,randomSequence(7612));
  const wind = weaveWind(stage);
  const exposure = contactExposure(hero);
  const flecks = Array.from({length:378},(_,i) => ({
    x:rand(), y:rand(), z:rand(), p:rand()*tau, length:rand(), weight:rand(), side:i%2?1:-1
  }));
  const spores = Array.from({length:13},(_,i)=>({
    x:.58+.44*rand(), y:.18+rand()*.65,z:.24+.68*rand(), roll:rand()*tau,
    phase:rand()*tau, size:i===4?24:4+rand()*13, speed:.3+rand()*.45
  }));
  let w=1,h=1,dpr=1,view, left, artW,artH,artY;
  let px=0,py=0,goalX=0,goalY=0;
  let active=true, blocked=false, started=0,elapsed=0, raf=0;
  let waiting=Site.root.classList.contains('first-light');
  let progress=0, current=-1, forced=null, animating=false, start=0,to=0,from=0;
  let duration=720;
  let darkFrom=0, onPlan=false, inspecting=null, lastPosition='';
  let holding=false, downTime=0, pointer=null;
  const isReduced = () => reduced.matches;
  function setup() {
    if(waiting)return;
    dismissProbe();
    view = stage.getBoundingClientRect();
    w = view.width; h = view.height;
    const rect = photo.getBoundingClientRect();
    artW = rect.width; artH = rect.height;
    left = photo.offsetLeft - artW/2;
    artY = photo.offsetTop - artH/2;
    dpr=Math.min(1.6,devicePixelRatio || 1, 2250/w);
    air.width=Math.max(1,Math.round(w*dpr));
    air.height=Math.max(1,Math.round(h*dpr));
    ctx?.setTransform(dpr,0,0,dpr,0,0);
    flock.resize(w,h,dpr);
    wind.resize(w,h,dpr);
    current=-1;
    drawFrame(performance.now());
    startAgain();
  }

  function dust(t, opacity) {
    if (!ctx) return;
    ctx.clearRect(0,0,w,h);
    if (opacity<.04) return;
    const nar = w < 760;
    const number = nar ? 158 : 378;
    const scale = clamp(w/1500,.61,1.7);
    ctx.fillStyle='#c8daff';
    for(let i=0;i<number;i++){
      const p=flecks[i];
      const scaleZ=.4+p.z*1.15;
      const u=(p.x+t*(.002+.0013*p.weight))%1;
      const x=u*w+(Math.sin(t*.21+p.p)*13-px*13)*scaleZ;
      const y=p.y*h+(Math.cos(t*.22*p.side+p.p)*17-py*11)*scaleZ;
      if (x<0||x>w||y<0||y>h) continue;
      const edge = clamp((x/w-.2)*3.5);
      const size=(.35+p.length*1.35)*scale*scaleZ;
      ctx.globalAlpha=opacity*(.08+.32*p.weight)*(.72+.28*Math.cos(t*.6+p.p))*(.17+.83*edge);
      if (i%46===0) {
        ctx.fillRect(x-3,y,7,.9);
        ctx.fillRect(x,y-3,.9,7);
      } else ctx.fillRect(x,y,size,size*.85);
    }
    ctx.fillStyle='#dce5f4';
    for(const s of spores) {
      const theta=t*s.speed+s.phase;
      const z=s.z+.15*Math.sin(theta);
      const focal=1/(1.3-.5*z);
      const tx=(s.x-.73)*w+28*Math.sin(theta*.65)-px*37*z;
      const ty=(s.y-.5)*artH+Math.cos(theta)*27-py*24*z;
      const x=left+artW*.61+tx*focal;
      const y=artY+artH*.5+ty*focal+progress*h*.14;
      const yaw=Math.sin(theta+s.roll);
      const a=Math.sin(theta*.5)*.63+s.roll;
      const width=scale*s.size*focal, thin=width*(.081+.21*Math.abs(yaw));
      ctx.save(); ctx.translate(x,y);ctx.rotate(a);
      ctx.globalAlpha=opacity*(.15+.37*z)*(.83+.16*yaw);
      ctx.beginPath();ctx.moveTo(-width*.63,0);
      ctx.bezierCurveTo(-width*.11,-thin*.24,width*.01,-thin,width*.66,-thin*.28);
      ctx.bezierCurveTo(width*.35,thin*.9,-width*.25,thin*.26,-width*.63,0);
      ctx.fill();ctx.restore();
    }
    ctx.globalAlpha=1;
  }
  function setScan(u, moved=false) {
    const shown=pointer?.drag ? pointer.initial : animating ? to>=.5 : u>=.5;
    if (u === current && shown===onPlan && (!moved || u===0 || u===1)) return;
    current=u;
    const edge=startEdge - u*distance;
    const atRest=u<=.0001 || u>=.9999;
    const x = atRest ? 1-u : edge;
    const tilt = atRest ? 0 : slant;
    const ax = atRest ? 1-u : (x*w - left - px*w*.0074 - tilt*w*(artY+py*w*.0061+progress*.24*artH)/h) / artW;
    const slope = tilt*w*artH / (h*artW);
    hero.style.setProperty('--scan',u.toFixed(4));
    hero.style.setProperty('--scan-edge',(x*100).toFixed(3)+'%');
    hero.style.setProperty('--slant',(tilt*100).toFixed(3)+'%');
    plates.style.setProperty('--art-edge',(ax*100).toFixed(3)+'%');
    plates.style.setProperty('--art-slant',(slope*100).toFixed(3)+'%');
    hero.classList.toggle('splitting',!atRest);
    hero.classList.toggle('ink-mode',u>.9999);
    hero.classList.toggle('diagram',u>.35);
    navPlan(u>.9999,!atRest,(x-tilt*progress)*w,tilt*w/h);
    if (shown!==onPlan) {
      onPlan=shown;
      toggle.setAttribute('aria-pressed',String(shown));
      label.textContent=shown?'返回原图':'切换蓝图';
      refreshHint();
    }
    if (u<.1) hero.classList.remove('scan-in');
    else if(u>.2 && u<.7 && !isReduced() && !pointer?.drag && (!animating || duration===720)) hero.classList.add('scan-in');
  }
  function scrollValue(){
    if (forced===true) return 1;
    if (isReduced()) return 0;
    if (forced===false) return smooth((progress-darkFrom)/.44);
    return smooth((progress-.052)/.52);
  }
  function setMode(next, speak = true, length = 720) {
    exposure.stop();
    dismissProbe();
    hero.classList.remove('arrival');
    forced=(next || progress>.052) ? next : null;
    darkFrom=progress;
    if (speak) cue(next ? 'reveal' : 'return');
    start=performance.now();
    duration=length;
    to=next?1:0;
    from=clamp(current);
    animating=!isReduced();
    if (!animating) setScan(to);
    startAgain();
  }
  function drawFrame(time) {
    const dt=Math.min(50,Math.max(0,time-(started||time)));
    started=time; elapsed+=dt;
    const damp=1-Math.exp(-dt/140);
    const moved=Math.abs(px-goalX)+Math.abs(py-goalY)>.0005;
    if (moved) {
      px+=(goalX-px)*damp;py+=(goalY-py)*damp;
      hero.style.setProperty('--motion-x',px.toFixed(4));
      hero.style.setProperty('--motion-y',py.toFixed(4));
    }
    if(pointer?.drag) {
      const u=pointer.from+(pointer.target-pointer.from)*smooth((time-pointer.since)/132);
      setScan(u,moved);
      const y=pointer.markerY;
      const x=(startEdge-u*distance-slant*y/h)*w;
      handle.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
    } else if(animating) {
      const amount=clamp((time-start)/duration);
      setScan(from+(to-from)*smooth(amount));
      if(amount>=1) animating=false;
    } else setScan(scrollValue(),moved);
    if (inspecting && !animating) paintProbe();
    if (!isReduced() && !pointer && !animating && !inspecting && progress<.04)pinions.gleam(elapsed);
    dust(elapsed/1000,1-clamp(current));
    wind.draw({time,dt,u:current,left:left+px*w*.0074,top:artY+py*w*.0061+progress*.24*artH,
       scale:artW/1536,px,py,progress,probe:inspecting,entrance:smooth(elapsed/1110)});
    flock.update(time, current, left+px*w*.0074, artY+py*w*.0061+progress*.24*artH,
      artW/1536, inspecting, progress, (startEdge-current*distance)*w, slant*w/h);
  }
  function animate(time) {
    raf=0;
    if (!active || blocked || document.hidden) return;
    if(time-started>=1000/61 || animating || flock.busy || pointer?.drag || Math.abs(px-goalX)+Math.abs(py-goalY)>.01) drawFrame(time);
    if (!isReduced() && (flock.busy || current<.997 || animating || pointer?.drag || Math.abs(px-goalX)+Math.abs(py-goalY)>.004)) {
      raf=requestAnimationFrame(animate);
    }
  }
  function startAgain() {
    if(waiting || !view || !active || blocked || document.hidden || raf) return;
    if(isReduced()) drawFrame(performance.now());
    else raf=requestAnimationFrame(animate);
  }
  function refreshHint() {
    const touch=!fine.matches && !isReduced();
    const title=pointer?.drag?'拖动对照':touch?'左右拖动白鸽':inspecting?'左右拖动对照':onPlan?'Original':'Blueprint';
    if (caption.textContent!==title) caption.textContent=title;
    caption.classList.toggle('drag-hint',!!(inspecting||pointer?.drag||touch));
  }
  function dismissProbe() {
    inspecting=null;
    plates.classList.remove('inspect');
    probe.hidden=true;
    lastPosition='';
    refreshHint();
  }
  function paintProbe() {
    const {x,y}=inspecting;
    const localX=x-left-px*w*.0074;
    const localY=y-artY-py*w*.0061-progress*.24*artH;
    const nextPos=localX.toFixed(2)+' '+localY.toFixed(2);
    if (lastPosition===nextPos) return;
    lastPosition=nextPos;
    pinions.illuminate(localX/artW*1536,localY/artH*1024);
    box.style.setProperty('--local-x',localX.toFixed(2)+'px');
    box.style.setProperty('--local-y',localY.toFixed(2)+'px');
    probe.style.transform='translate3d('+x+'px,'+y+'px,0)';
    probeText.textContent=Math.round(clamp(localX/artW)*1536)+' / '+Math.round(clamp(localY/artH)*1024);
  }
  function pointerMove(e) {
    if(!view || !fine.matches || isReduced() || !active || holding || e.pointerType==='touch') return;
    goalX=clamp((e.clientX/w-.5)*2,-1,1);
    goalY=clamp((e.clientY/h-.5)*2,-1,1);
    if((e.target===photo || e.target.closest('.flight-object')) && progress<.052 && !holding && !animating){
      const entering=!inspecting;
      inspecting={x:e.clientX-view.left,y:e.clientY+scrollY};
      if(entering)refreshHint();
      probe.hidden=false;
      plates.classList.add('inspect');
      paintProbe();
    } else if(inspecting) dismissProbe();
    startAgain();
  }
  stage.addEventListener('pointermove',pointerMove,{passive:true});
  stage.addEventListener('pointerleave',() => { goalX=0;goalY=0;dismissProbe();startAgain(); });
  toggle.addEventListener('click',()=>setMode(!onPlan));
  photo.addEventListener('pointerdown',e=>{
    if(e.button!==0 || holding || !e.isPrimary || progress>.052) return;
    if(e.pointerType==='mouse' && e.cancelable) e.preventDefault();
    downTime=performance.now();
    pointer={x:e.clientX,y:e.clientY,id:e.pointerId,initial:onPlan};
    holding=true;
    if(e.pointerType==='mouse') setMode(!onPlan);
  });
  photo.addEventListener('dragstart',e=>e.preventDefault());
  // While a pointer is held, solve the same sloped line equation as the
  // full-page exposure. Leave vertical pans and pinch zoom to the browser.
  function slide(e) {
    if(!holding || pointer?.id!==e.pointerId || !view || isReduced() || pointer.vertical) return;
    if(!pointer.drag) {
      const dx=Math.abs(e.clientX-pointer.x), dy=Math.abs(e.clientY-pointer.y);
      if(dy>10 && dy>dx) {pointer.vertical=true;return;}
      if(dx<9 || dx<dy*1.16) return;
      pointer.drag=true;
      pointer.from=current;
      pointer.since=performance.now();
      animating=false;
      hero.classList.remove('arrival','scan-in');
      dismissProbe();
      handle.hidden=false;
      plates.classList.add('sliding');
      if(photo.hasPointerCapture && !photo.hasPointerCapture(e.pointerId)) {
        try { photo.setPointerCapture(e.pointerId); } catch {}
      }
    }
    const y=clamp(e.clientY+scrollY,0,h);
    pointer.markerY=clamp(y-(e.pointerType==='mouse'?0:52),88,h-60);
    pointer.target=clamp((startEdge-(e.clientX-view.left)/w-slant*y/h)/distance);
    startAgain();
  }
  function finishSlide(target,announce) {
    handle.hidden=true;
    plates.classList.remove('sliding');
    holding=false;
    pointer=null;
    setMode(target,announce,270+300*Math.abs(Number(target)-current));
  }
  function cancelContact() {
    if(!holding) return;
    if(pointer?.drag) finishSlide(pointer.initial,false);
    else {holding=false;pointer=null;}
  }
  function release(e) {
    if(!holding || pointer?.id!==e.pointerId) return;
    if(pointer.drag) {
      const dx=e.clientX-pointer.x;
      const flick=performance.now()-pointer.since<340 && Math.abs(dx)>.15*w;
      const next=e.type==='pointercancel'?pointer.initial:flick?dx<0:pointer.target>=.5;
      finishSlide(next,next!==pointer.initial && e.pointerType!=='mouse');
      return;
    }
    holding=false;
    const moved=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>12;
    if(e.pointerType!=='mouse') {
      if(!moved && e.type==='pointerup') setMode(!onPlan);
    } else if(e.type==='pointercancel' || moved || performance.now()-downTime>600) setMode(pointer.initial);
    pointer=null;
  }
  window.addEventListener('pointermove',slide,{passive:true});
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  window.addEventListener('blur',cancelContact);
  fine.addEventListener('change',dismissProbe);
  window.addEventListener('keydown',e=>{
    if (e.key==='Escape' && pointer?.drag) {cancelContact();return;}
    if (e.key==='Escape' && onPlan && progress<.7 && !$('dialog[open]') && !Site.root.classList.contains('menu-open')) setMode(false);
  });
  watchScroll(v => {
    const before=active;
    active=v<1.03;
    if (before!==active) hero.classList.toggle('out-of-view',!active);
    progress=clamp(v);
    if (progress>.052 && holding) cancelContact();
    if (forced===false && (progress<.05 || progress>.91)) forced=null;
    if (!active) { if(inspecting)dismissProbe(); return; }
    hero.style.setProperty('--departure',isReduced()?'0':progress.toFixed(4));
    if(progress>.052 && inspecting) dismissProbe();
    if (view && !animating && !pointer?.drag) setScan(scrollValue());
    if (!before) started=0;
    startAgain();
  });
  document.addEventListener('visibilitychange',startAgain);
  document.addEventListener('folio:land',e=>{
    if(e.detail.id!=='home')return;
    forced=null;animating=false;goalX=goalY=0;
    if(progress<.05)setScan(0,true);
    startAgain();
  });
  document.addEventListener('folio:overlay', () => {
    blocked=!!$('dialog[open], .viewer.large');
    if (blocked) dismissProbe();
    startAgain();
  });
  reduced.addEventListener('change',()=>{
    cancelContact();
    goalX=goalY=px=py=0;
    hero.style.setProperty('--motion-x','0');
    hero.style.setProperty('--motion-y','0');
    hero.style.setProperty('--departure',isReduced()?'0':progress.toFixed(4));
    probe.hidden=true;animating=false;setup();startAgain();
  });
  // Start the folded flock, silk, type and first source frame on one cue.
  if(waiting)document.addEventListener('folio:opening',event=>{
    waiting=false;
    if(event.detail?.play&&!isReduced()&&scrollY<12){
      hero.classList.add('arrival');
      setTimeout(()=>hero.classList.remove('arrival'),1550);
      exposure.play();
    }
    setup();
  },{once:true});
  if ('ResizeObserver' in window) new ResizeObserver(setup).observe(stage);
  else {
    window.addEventListener('resize',setup,{passive:true});
    setup();
  }
})();
