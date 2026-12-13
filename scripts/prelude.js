'use strict';

// A strip of chronophotography. The bill draws a straight datum while the
// primaries, hinged at the shoulder and wrist, inscribe a second curved trace.
(() => {
  const {root, $, reduced, clamp, two, asset}=Site;
  const cover=$('#prelude');
  if(!cover)return;
  const home=()=>!location.hash||location.hash==='#home';
  if(!root.classList.contains('first-light')||!home()||reduced.matches){
    root.classList.remove('first-light');
    cover.remove();
    return;
  }
  const canvas=$('canvas',cover), type=$('.prelude-type',cover);
  const number=$('.prelude-number',cover), value=$('b',number);
  const clock=$('.prelude-time span',cover), skip=$('.skip-prelude',cover);
  const g=canvas.getContext('2d');
  let width,height,mid,ratio,unit,margin,gap,numberWidth,drop,raf=0;
  let previous=-1,ready=0,elapsed=0,opening=-1,lastFrame=-1,atHundred=-1;
  let done=false,released=false,dirty=true;
  const PI=Math.PI,TAU=2*PI,{sin,cos}=Math;
  const ease=v=>clamp(v)**2*(3-2*clamp(v));
  const mix=(a,b,u)=>a+(b-a)*u;
  const cancel=new AbortController(), signal=cancel.signal;
  function release(play){
    if(released)return;
    released=true;
    root.classList.remove('first-light');
    document.dispatchEvent(new CustomEvent('folio:opening',{detail:{play}}));
  }
  function close(){
    if(done)return;
    done=true;
    cancelAnimationFrame(raf);
    cancel.abort();
    release(false);
    root.classList.remove('opening-seam');
    cover.remove();
    canvas.width=canvas.height=1;
  }
  const on=(target,name,fn)=>target.addEventListener(name,fn,{passive:true,signal});
  on(document,'folio:opening',()=>{if(!released){released=true;close()}});
  for(const evt of ['pagehide','beforeprint','hashchange','popstate','wheel','touchmove'])on(window,evt,close);
  on(window,'scroll',()=>{if(Math.abs(scrollY)>10)close()});
  on(window,'keydown',e=>{
    if(['Tab','Escape',' ','Enter','PageDown','ArrowDown','End','Home'].includes(e.key))close();
  });
  on(window,'resize',()=>{dirty=true});
  on(document,'visibilitychange',()=>{if(document.hidden)close()});
  on(reduced,'change',close);
  on(cover,'click',close);
  on(document,'folio:land',close);
  if(!g||document.hidden||Math.abs(scrollY)>10){close();return}
  cover.hidden=false;
  // Reading the initial size once keeps the percentage monotonic on rotation.
  const runTime=1770+210*ease((cover.clientWidth-480)/550);

  // Time is the opening's playback progress, not a network byte count.
  // Reserve the final beat for real first-screen work. Never depend on all
  // the movies, illustrations and interactions further down the page.
  const film=[];
  function prepared(){
    const dove=$('.hero .dove');
    function decode(img){
      return img?.decode ? img.decode() : Promise.resolve();
    }
    const sheets=[];
    if(!navigator.connection?.saveData){
      for(let n=0;n<5;n++){
        const img=new Image();img.decoding='async';
        img.src=asset('assets/reel/frames/wing-'+two(n)+'.webp');
        film.push(img);
        sheets.push(decode(img));
      }
    }
    const fonts=document.fonts;
    const stages=[
      decode(dove),
      fonts?.load('500 64px Song','林令军'),
      fonts?.load('italic 86px Instrument','0123456789'),
      fonts?.load('12px DM','0123456789'),
      Promise.allSettled(sheets)
    ];
    for(const task of stages){
      const mark=()=>{ready+=1/stages.length;dirty=true};
      Promise.resolve(task).then(mark,mark);
    }
  }

  let paper,glow;
  function measure(){
    width=cover.clientWidth;height=cover.clientHeight;mid=height/2;
    if(!width||!height){close();return}
    ratio=Math.max(1,Math.min(devicePixelRatio||1,2,2510/Math.max(width,height)));
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    g.setTransform(canvas.width/width,0,0,canvas.height/height,0,mid*canvas.height/height);
    unit=Math.min(height*.222,width*(width<650?.236:.146));
    margin=Math.max(15,Math.min(82,.043*width));
    gap=Math.max(9,Math.min(24,.015*width));
    const size=parseFloat(getComputedStyle(number).fontSize);
    g.font='italic '+size+'px Instrument, Georgia, serif';
    numberWidth=Math.max(...['100','88','90','99'].map(s=>g.measureText(s).width))+size*.34;
    drop=Math.max(0,Math.min(unit*(width<650?1:.69),height*.367-size*1.02));
    paper=g.createRadialGradient(.52*width,0,0,.52*width,0,Math.max(width,height)*.61);
    paper.addColorStop(0,'#0b101c');paper.addColorStop(.58,'#080b12');paper.addColorStop(1,'#050609');
    glow=g.createLinearGradient(0,-9,0,9);
    glow.addColorStop(0,'rgba(28,69,255,0)');glow.addColorStop(.5,'rgba(45,92,255,.59)');
    glow.addColorStop(1,'rgba(28,69,255,0)');
    dirty=false;
  }
  function polygon(fill,pts){
    g.fillStyle=fill;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);
    g.closePath();g.fill();
  }
  // Orthographic projection of a folding wing. Primaries extend later
  // than the wrist, and close into the downstroke at different speeds.
  function wing(phase,rear,outline){
    const lag=rear?.14:0;
    const beat=sin(phase-lag);
    const tip=sin(phase-.39-lag);
    const lift=.38+.96*beat;
    const angle=.38+.99*tip;
    const side=rear?-1:1;
    const z=side*cos(lift);
    const y=-sin(lift)*.67;
    const shoulder=[-.45,-.04];
    const wrist=[-.48-.18*z-.055*cos(phase),y-.03+z*.145];
    const knuckle=[-.34-.12*z,y*.58-.045+z*.07];
    const tail=[-.865,.028];
    const tips=[];
    for(let i=0;i<12;i++){
      const u=i/11;
      const bend=angle-.42*u+.18*sin(phase-.64)*u;
      const len=.79-.33*u;
      const reach=.25+.44*sin(u*1.7)+.065*cos(phase-.76);
      const ex=wrist[0]-reach-side*.17*cos(bend)+u*.035;
      const ey=wrist[1]*(1-.85*u*u)-len*sin(bend)*(1-.67*u)+side*len*cos(bend)*.2+u*.03;
      tips.push([ex,ey]);
    }
    g.beginPath();g.moveTo(...shoulder);g.lineTo(...knuckle);g.lineTo(...wrist);
    for(const pt of tips)g.lineTo(...pt);
    g.lineTo(...tail);g.closePath();
    if(outline){
      const veil=g.createLinearGradient(...shoulder,...tips[0]);
      veil.addColorStop(0,'#2455f6');veil.addColorStop(.71,rear?'#335bff':'#9ab9ff');veil.addColorStop(1,rear?'#6b91ff':'#f9fbff');
      g.fillStyle=veil;g.fill();g.stroke();
      if(!rear){
        g.beginPath();
        for(const q of tips){g.moveTo(...shoulder);g.lineTo(...q)}
        g.stroke();
      }
      return;
    }
    g.fillStyle=rear?'#162ec9':'#7790db';g.fill();
    const silver=['#ffffff','#d2dfff','#ecf2ff','#6f89df','#a9c4ff','#405dbf'];
    const cobalt=['#648bff','#1843e9','#244ffe','#0c2386','#1e3ae0','#122884'];
    const pal=rear?cobalt:silver;
    const base=[-.65,wrist[1]*.45];
    for(let k=10;k>=0;k--){
      const end=tips[k],next=tips[k+1];
      const split=[mix(end[0],next[0],.63)+.054,mix(end[1],next[1],.65)*.925];
      const stem=[mix(wrist[0],tail[0],k/12),mix(wrist[1],tail[1],k/12)];
      const spine=[mix(stem[0],end[0],.6),mix(stem[1],end[1],.57)];
      polygon(pal[Math.min(5,Math.floor(k/2))],[stem,end,split,next,base]);
      polygon(pal[Math.min(5,Math.floor(k/2)+1)],[stem,spine,split,next,base]);
    }
    polygon(pal[1],[tail,shoulder,knuckle,wrist,base]);
    polygon(pal[0],[shoulder,knuckle,wrist]);
    polygon(pal[2],[shoulder,wrist,base]);
    polygon(pal[3],[tail,shoulder,base]);
    polygon(pal[0],[wrist,tips[0],tips[1],base]);
    polygon(pal[2],[wrist,tips[1],tips[3],base]);
    polygon(pal[4],[tail,base,tips[9],tips[11]]);
    // Facets meet along scored, reflective folds.
    const glaze=g.createLinearGradient(...shoulder,...tips[0]);
    glaze.addColorStop(0,'rgba(9,26,119,.24)');
    glaze.addColorStop(.43,'rgba(244,252,255,.19)');
    glaze.addColorStop(.73,'rgba(66,120,255,.12)');
    glaze.addColorStop(1,'rgba(255,255,255,.6)');
    polygon(glaze,[shoulder,knuckle,wrist,...tips,tail]);
    if(!rear){
      g.beginPath();g.moveTo(...knuckle);g.lineTo(...wrist);g.lineTo(...tips[0]);
      for(let n=1;n<12;n+=2){g.moveTo(...base);g.lineTo(...tips[n])}
      g.strokeStyle='#f1f6ffb3';g.lineWidth=.87/unit;g.stroke();
    }
  }
  function bird(x,phase,scale,opacity,ghost=false){
    g.save();
    g.translate(x,0);g.scale(scale,scale);
    g.globalAlpha=opacity;
    if(ghost){
      g.lineWidth=.76/scale;g.strokeStyle='#b8d3ff';
      wing(phase,true,true);wing(phase,false,true);
      polygon('#7fa0ff',[[0,0],[-.44,-.12],[-1.26,.22+sin(phase)*.1],[-.5,.12]]);
      g.restore();return;
    }
    const flick=sin(phase-.9)*.093;
    wing(phase,true,false);
    polygon('#2a4afe',[[-.52,.03],[-1.25,.16+flick],[-.99,-.05+flick]]);
    polygon('#afc7ff',[[-.60,.01],[-1.29,.25+flick],[-1.13,.095+flick]]);
    polygon('#e9f1ff',[[-.56,.00],[-1.16,.154+flick],[-1.17,.062+flick]]);
    polygon('#4776ea',[[-.36,-.111],[-.83,.012],[-1.12,.31+flick],[-.72,.144]]);
    polygon('#eef5ff',[[-.12,-.024],[-.325,-.115],[-.64,-.09],[-.94,.096+flick*.17],[-.6,.117],[-.315,.118]]);
    polygon('#8caff6',[[-.28,.045],[-.57,-.066],[-.86,.028],[-.53,.143],[-.34,.116]]);
    polygon('#f4f7ff',[[-.05,-.016],[-.133,-.082],[-.21,-.077],[-.33,-.015],[-.514,-.062],[-.343,.11],[-.218,.086]]);
    polygon('#99b4f5',[[-.06,-.014],[-.21,-.067],[-.33,-.015],[-.218,.086]]);
    polygon('#fff',[[-.044,-.019],[-.138,-.086],[-.22,-.073],[-.327,-.006],[-.194,.021]]);
    polygon('#daebff',[[0,0],[-.086,-.05],[-.127,.016]]);
    polygon('#8399d7',[[0,0],[-.088,-.007],[-.125,.018]]);
    if(!ghost){
      g.fillStyle='#061b47';g.beginPath();g.arc(-.144,-.041,.011,0,TAU);g.fill();
    }
    wing(phase,false,false);
    g.restore();
  }
  const phaseAt=p=>TAU*(p*2.33-.18);
  function streams(p,x,t,tail){
    const reach=Math.min(width*.8,unit*5.5);
    const start=x-reach;
    const tint=g.createLinearGradient(start,0,x,0);
    tint.addColorStop(0,'rgba(24,65,245,0)');
    tint.addColorStop(.36,'rgba(26,64,249,.38)');
    tint.addColorStop(.72,'rgba(36,92,255,.95)');
    tint.addColorStop(.93,'rgba(170,207,255,.96)');
    tint.addColorStop(1,'#fafaff');
    // The inner edge follows the line. The outer edge records each stroke
    // a little later, so the strands physically cross between beats.
    const rows=width<650?32:52;
    const cols=width<650?41:62;
    const field=[];
    for(let k=0;k<=cols;k++){
      const d=k/cols, trail=phaseAt(p-d*reach/width);
      field.push([x-d*reach,trail,Math.pow(sin(d*PI),.84),.88+.13*cos(t*.003-d*6.2)]);
    }
    g.save();
    g.strokeStyle=tint;
    const paths=[new Path2D(),new Path2D(),new Path2D(),new Path2D()];
    for(let j=0;j<rows;j++){
      const v=j/(rows-1), turn=v*1.72+sin(v*3.4+t*.002)*.23;
      const spread=.38+.88*v;
      const path=paths[j%10===0?3:Math.min(2,Math.floor(v*3))];
      for(let k=0;k<=cols;k++){
        const [X,trail,weight,bow]=field[k];
        const profile= -.28-.76*sin(trail+turn)-.19*sin(trail*1.7+v*2);
        const Y=weight*unit*(spread*profile*bow-.24*sin(turn));
        if(k)path.lineTo(X,Y);else path.moveTo(X,Y);
      }
    }
    for(let layer=0;layer<4;layer++){
      g.globalAlpha=[.22,.29,.42,.78][layer]*tail;
      g.lineWidth=layer===3?1.1:.72;
      g.stroke(paths[layer]);
    }
    g.lineWidth=.85;
    g.globalAlpha=.62*tail;
    g.setLineDash([1,5]);
    for(const s of [-1,1]){
      g.beginPath();g.moveTo(x,0);
      for(const [X,trail,weight] of field)g.lineTo(X,weight*unit*(.31*s-.8*sin(trail+.5*s)-.49));
      g.stroke();
    }
    g.restore();
  }
  function halo(x,y,r,amount){
    g.save();
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,'#bacdff');light.addColorStop(.06,'#477eff');
    light.addColorStop(.24,'#1436b3');light.addColorStop(1,'rgba(0,14,84,0)');
    g.fillStyle=light;g.globalAlpha=amount;
    g.fillRect(x-r,y-r,r*2,r*2);g.restore();
  }
  function gauge(x,fade){
    g.save();
    const steps=width<650?50:100;
    const band=Math.max(1,1/ratio);
    g.fillStyle='#879fdc93';g.fillRect(0,-band/2,width,band);
    for(let i=1;i<steps;i++){
      const pos=width*i/steps;
      const recent=1-clamp((x-pos)/(.24*width));
      const height=i%10===0?11:i%5===0?6:2;
      g.fillStyle=pos<=x?'#a1beff':'#858ba8';
      g.globalAlpha=pos<=x?.48+recent*.4:.35;
      g.fillRect(Math.floor(pos),5,1,height*(pos<=x?1+recent:1));
    }
    g.globalAlpha=1;
    const line=g.createLinearGradient(0,0,Math.max(x,1),0);
    line.addColorStop(0,'#5087ff');line.addColorStop(.69,'#8caeff');line.addColorStop(.98,'#fff');line.addColorStop(1,'#fff');
    g.fillStyle=glow;g.fillRect(0,-9,x,18);
    g.fillStyle=line;
    const thickness=Math.max(1.65,Math.min(3.1,height*.00275));
    g.fillRect(0,-thickness/2,x,thickness);
    g.fillStyle='#c1e3ff';g.globalAlpha=.7;g.fillRect(0,-.46,x,.92);
    g.restore();
    const r=unit*.43;
    halo(x,0,r,.88*fade);halo(x,0,r*2.6,.19*fade);
    g.save();g.translate(x,0);g.globalAlpha=fade;
    g.fillStyle='#fff';
    const l=Math.max(3.4,Math.min(width/235,8));
    polygon('#fff',[[0,-4.2*l],[.42*l,-.38*l],[4.8*l,0],[.42*l,.38*l],[0,4.2*l],[-.41*l,.4*l],[-l*6,0],[-.48*l,-.46*l]]);
    g.restore();
  }
  function iris(t){
    // Open the same straight line as a pair of opposed curved shutters.
    // The brighter leading edge stays just ahead of the exposed image.
    const u=clamp(t),open=ease(u);
    function slit(amount,paint,blend){
      const off=mid*(1.33*Math.pow(amount,1.65));
      const arc=mid*(1.27*sin(amount*PI*.85));
      const knee=width*(.37+.21*cos(amount*PI));
      g.globalCompositeOperation=blend;
      g.fillStyle=paint;g.beginPath();
      g.moveTo(-1,-off);
      g.bezierCurveTo(knee,-off-arc*.27,width*.76,-off-arc*1.45,width+1,-off-arc*.4);
      g.lineTo(width+1,off);
      g.bezierCurveTo(width-knee,off+arc*.27,width*.24,off+arc*1.45,-1,off+arc*.4);
      g.fill();
    }
    g.save();
    slit(ease(u+.061),'#143edc','source-over');
    slit(ease(u+.014),'#96bcff','source-over');
    slit(open,'#000','destination-out');
    g.restore();
  }
  function paint(t,p,finish){
    const x=p*width;
    const releaseTime=atHundred===-1?0:t-atHundred;
    const fade=1-ease((releaseTime-40)/260);
    const phase=phaseAt(p)+releaseTime*.004;
    const slide=ease(releaseTime/320);
    const pointer=x+slide*unit*1.74;
    if(released){g.fillStyle=paper;g.fillRect(0,-mid,width,height)}
    else g.clearRect(0,-mid,width,height);
    // Registration marks, visible only close to the emulsion.
    g.fillStyle='#c1d6ff';
    for(let n=1;n<105;n++){
      const a=((.618033989*n+.000004*t)%1)*width;
      const b=((((n+3)*n*.27912)%1)-.5)*height;
      g.globalAlpha=(.064+.042*sin(t*.002+n*21))*fade;
      g.fillRect(a-2,b,5,.8);g.fillRect(a,b-2,.8,5);
    }
    g.globalAlpha=1;
    if(fade>0){
      streams(p,pointer,t,fade);
      for(let i=7;i>=1;i--){
        const prev=p-i*(width<650?.069:.047);
        if(prev<0)continue;
        bird(prev*width+slide*unit*1.38,phaseAt(prev)+releaseTime*.004,unit,.37*(1-i/8)**1.5*fade,true);
      }
    }
    if(finish===0)gauge(x,fade);
    if(slide<1)bird(pointer,phase,unit,1-ease((releaseTime-90)/245));
    // A specular sweep runs back along the completed rule just before it
    // becomes the two edges of the first image.
    if(releaseTime>0&&releaseTime<180){
      const q=ease(releaseTime/180), k=width*(1-q);
      const pulse=sin(q*PI);
      const shine=g.createLinearGradient(k-width*.22,0,k+width*.31,0);
      shine.addColorStop(0,'rgba(67,127,255,0)');
      shine.addColorStop(.415,'#ffffff');
      shine.addColorStop(1,'rgba(67,127,255,0)');
      g.save();g.fillStyle=shine;g.globalAlpha=pulse;
      g.fillRect(0,-1.45,width,2.9);g.restore();
      halo(k,0,.56*unit,pulse*.82);
    }
    const hide=ease((releaseTime-79)/147);
    if(finish>0)iris(finish);
    type.style.opacity=skip.style.opacity=String(1-hide);
    const count=Math.min(100,Math.floor(p*100+1e-5));
    if(count!==previous){
      previous=count;
      value.textContent=two(count);
    }
    const rightEdge=width-margin-numberWidth;
    const radius=width*.07;
    const bend=clamp((x+gap-rightEdge+radius)/(radius*2));
    const pos=Math.max(margin,Math.min(x+gap,rightEdge)-radius*Math.min(bend,1-bend)**2);
    const y=drop*ease((p-.63)/.201)*(1-.31*ease((p-.9)/.1));
    number.style.transform='translate3d('+pos.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
    clock.textContent='00:'+two(Math.floor(t/1000))+':'+two(Math.floor(t*.03)%30);
  }

  function run(){
    if(done)return;
    try{
      if(!home()||scrollY>10||document.hidden||reduced.matches){close();return}
      if(dirty)measure();
      if(done)return;
      // On a cold GPU the first rAF timestamp can precede the first actual
      // picture by a long way. Do not spend half the flight on a blank screen.
      const now=performance.now();
      if(lastFrame>=0)elapsed+=clamp(now-lastFrame,0,elapsed<60?42:105);
      lastFrame=now;
      const u=clamp(elapsed/runTime);
      const limit=elapsed>runTime+580?1:.88+.12*ready;
      const p=Math.min(limit,u-.024*sin(u*TAU*3));
      if(p>=.999999 && atHundred<0)atHundred=elapsed;
      const since=atHundred<0?0:elapsed-atHundred;
      if(since>=156&&opening<0){
        opening=elapsed;cover.classList.add('unsealing');
        root.classList.add('opening-seam');
        release(true);
      }
      const finish=opening<0?0:(elapsed-opening)/550;
      if(finish>=1){close();return}
      paint(elapsed,p,finish);
      raf=requestAnimationFrame(run);
    }catch(error){close();console.error(error)}
  }
  try{
    prepared();measure();
    if(!done){
      paint(0,0,0);
      const begin=()=>{if(!done)raf=requestAnimationFrame(run)};
      if(document.readyState==='loading')on(document,'DOMContentLoaded',begin);
      else begin();
    }
  }catch(error){close();console.error(error)}
})();
