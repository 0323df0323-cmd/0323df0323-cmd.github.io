/* wing.js · portfolio motion layer */

'use strict';

// A travelling silk wave. Build its backbone in the photograph's 1536:1024
// space; rotate the weft in depth, project it, then expose individual fibres.
// The photograph itself never bends.
function weaveWind(stage) {
  const {clamp,reduced,$}=Site;
  const surface=document.createElement('canvas');
  surface.className='wind';
  surface.setAttribute('aria-hidden','true');
  const c=surface.getContext('2d');
  $('.flight-stage',stage).before(surface);
  const {sin,cos,pow,abs}=Math;
  const tau=2*Math.PI;
  let w=0,h=0,dpr=1;
  const N=119;
  const X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N);
  const SX=new Float32Array(N),SY=new Float32Array(N),SZ=new Float32Array(N);
  const lane=new Float32Array(N);
  let wake=0, last=-1, phase=0, inside=false;
  const point={x:0,y:0,energy:0};
  function resize(width,height,ratio){
    w=width;h=height;dpr=Math.min(ratio,1.42,2270/width);
    surface.width=reduced.matches?1:Math.round(width*dpr);
    surface.height=reduced.matches?1:Math.round(height*dpr);
  }
  function polish(station,t) {
    // Long key, narrow edge lights. A cool grazing light moves down the silk.
    const a=.13*sin(8*station+t*.8)+.22*sin(phase*.87+station*2.3);
    const v=.5+.5*cos(19*station-1.7*phase+t*.17);
    return clamp(.19+pow(v,4)*.62+a);
  }
  function draw({time,dt,u,scale,left,top,px,py,probe,progress,entrance}) {
    if(!c||!w||reduced.matches)return;
    if(u>.999&&progress>.56){
      if(inside)c.clearRect(0,0,w,h);
      inside=false;return;
    }
    const s=scale;
    const delta=clamp(dt/1000,0,.065);
    const impulse=last<0?0:clamp(abs(u-last)*13);
    wake+=(impulse-wake)*(1-Math.exp(-delta*(impulse>wake?19:3.1)));
    last=u;
    phase+=delta*(.57+.82*point.energy+.74*wake);
    const energy=probe?1:0;
    point.energy+=(energy-point.energy)*(1-Math.exp(-delta*(probe?7:4)));
    if(probe){
      const k=1-Math.exp(-delta*7);
      point.x+=((probe.x-left)/s-point.x)*k;
      point.y+=((probe.y-top)/s-point.y)*k;
    }
    c.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,w,h);
    inside=true;
    c.translate(left,top);c.scale(s,s);
    const mobile=w<780;
    const theta=phase;
    const start=-90, range=Math.max(1880,(w-left)/s+365);
    const reveal=1-entrance;
    for(let i=0;i<N;i++){
      const t=i/(N-1), x=start+t*range,a=(x-850)/175;
      const v=point.x-x;
      const near=point.energy*32500/(32500+v*v);
      const twist=1.08*a+sin(.77*a+theta*1.17)*1.48-.77*theta-1.6*wake+near*1.4;
      const drift=sin(theta*1.12-.7*a)*57+sin(.87*theta+1.23*a)*29;
      const base=664-(x-850)*.264+75*sin(a*.96+.55*theta)+drift;
      const height=clamp((x-135)*.0011)*.62+.54;
      const shaping=1+.58*near+.38*wake;
      const extent=(135+50*sin(1.1*a-theta*.8)+35*cos(a*.53+theta*.94))*height*shaping;
      const depth=160*sin(.78*a+theta*.68)-77*near;
      const lift=clamp((point.y-base)*.4,-137,125)*near;
      X[i]=x+py*depth*.27+52*sin(twist*.57);
      Y[i]=base+lift-85*py*height+31*px*a*.23+235*reveal*cos(.7*a)+progress*65;
      Z[i]=depth;
      SX[i]=extent*.58*sin(.66*a+theta*.92);
      SY[i]=extent*(cos(twist)*.83-.19);
      SZ[i]=extent*1.31*sin(twist);
      lane[i]=16*cos(1.64*a-theta*2.22);
    }
    const dye=c.createLinearGradient(60,0,Math.min(1570,(w-left)/s),0);
    const daylight=clamp((u-.13)*1.8);
    for(let k=0;k<=14;k++){
      const v=k/14;
      const bright=polish(v,theta);
      const alpha=clamp((v-.01)*3.5)*(.6+.4*bright);
      dye.addColorStop(v,'rgba('+Math.floor(7+28*bright)+','+Math.floor(29+63*bright)+','+Math.floor(163+92*bright)+','+alpha.toFixed(3)+')');
    }
    const num=mobile?48:80;
    function fibre(r,stroke,alpha,width,art) {
      c.beginPath();
      c.globalAlpha=clamp(alpha);
      c.strokeStyle=stroke;
      c.lineWidth=width;
      const offset=art?.5+r*.45:0;
      const rr=r*r;
      for(let k=0;k<N;++k){
        const bend=lane[k]*(.77-rr)+offset*48;
        const factor=1/(1-(Z[k]+SZ[k]*r)*.00046);
        const x=810+(X[k]+SX[k]*r-810)*factor;
        const y=590+(Y[k]+SY[k]*r+bend-590)*factor;
        if(k===0)c.moveTo(x,y);
        else c.lineTo(x,y);
      }
      c.stroke();
    }
    c.lineJoin='round';
    const fade=clamp(entrance*1.4)*clamp(1-progress*1.16);
    const light=(1-.86*daylight)*fade;
    c.globalCompositeOperation='lighter';
    if(light>.008) {
      for(let i=0;i<=num;++i){
        const r=2*i/num-1;
        const silhouette=clamp(8*(1-abs(r)));
        const specular=pow(.5+.5*sin(r*7+1.19*theta),3);
        fibre(r,dye,(.055+.137*specular)*silhouette*light,540/num,false);
      }
      for(let i=0;i<33;i++){
        const v=i/33;
        const r=-1+2*v+.015*sin(i*11.41+theta);
        const edge=i%7===0;
        const gleam=pow(.5+.5*sin(i*.82+theta*1.95),3);
        fibre(r,edge?'#88c6ff':'#2773ff',(.087+.34*gleam)*light,edge?1.42:.91,false);
      }
    }
    c.globalCompositeOperation='source-over';
    for(let q=0;q<9;q++){
      const r=-1.47+q*.346+.14*cos(q*3+theta*1.25);
      const opacity=q%4===0?.48:.21;
      fibre(r,daylight>.6?'#164bff':'#4d86ff',opacity*fade*(1-daylight*.35),1.22,true);
    }
    // The dissolving edge of the wave ends before the name on narrow covers.
    c.globalCompositeOperation='destination-in';
    const fadeEdge=c.createLinearGradient(0,0,0,1150);
    fadeEdge.addColorStop(0,'#0000');fadeEdge.addColorStop(.16,'#000');fadeEdge.addColorStop(mobile?.68:.75,'#000');
    fadeEdge.addColorStop(mobile?.89:1,'#0000');
    c.globalAlpha=1;
    c.fillStyle=fadeEdge;c.fillRect(-800,-1800,6300,4100);
    const leftEdge=c.createLinearGradient(mobile?70:112,0,mobile?480:540,0);
    leftEdge.addColorStop(0,'#0000');leftEdge.addColorStop(1,'#000');c.fillStyle=leftEdge;
    c.fillRect(-800,-1800,6300,4100);
    c.globalCompositeOperation='source-over';c.setTransform(dpr,0,0,dpr,0,0);
  }
  return {draw,resize};
}

// The first 29 source photographs from the supplied PV form a one-shot
// travelling exposure. The path leads the eye to the optical sight. Use the
// same six-frame sheets as Frame Notes, and release them after the cut.
function contactExposure(hero) {
  const { $, two, reduced, asset, clamp }=Site;
  const holder=$('.flight-stage',hero);
  let tile, raf=0, kill=0, finish=0, timer=0;
  const stop=()=>{
    clearTimeout(kill);clearTimeout(finish);clearTimeout(timer);
    cancelAnimationFrame(raf);raf=0;
    hero.classList.remove('has-negative','develop-negative');
    tile?.remove();tile=null;
  };
  function play(wait=0) {
    stop();
    if(reduced.matches || document.hidden || navigator.connection?.saveData)return;
    let began=false;
    const frames=Array.from({length:5},(_,i)=>{
      const img=new Image();
      img.decoding='async';
      img.src=asset('assets/reel/frames/wing-'+two(i)+'.webp');
      return img;
    });
    tile=document.createElement('canvas');
    const ctx=tile.getContext('2d',{alpha:false});
    if(!ctx)return;
    tile.className='folio-negative';
    tile.setAttribute('aria-hidden','true');
    Object.assign(tile.style,{width:'calc(var(--art-width) * 1.48)',height:'auto',aspectRatio:'1152 / 492',
      left:'var(--art-center)',top:'var(--art-baseline)',translate:'-51% -39%'});
    tile.width=1152;tile.height=492;
    let start,shown=-1,last=-1;
    const tick=ts=>{
      if(!tile||scrollY>12||document.hidden||reduced.matches||hero.classList.contains('splitting'))return stop();
      start??=ts;
      const t=ts-start;
      const frame=Math.min(28,Math.floor(t*.03));
      const img=frames[Math.floor(frame/6)];
      if(img.complete && img.naturalWidth && frame!==shown) {
        const sw=img.naturalWidth/3, sh=img.naturalHeight/2;
        ctx.drawImage(img,frame%3*sw,Math.floor(frame/3)%2*sh,sw,sh,0,0,1152,492);
        shown=frame;
        if(!began){
          began=true;
          hero.classList.add('has-negative');
          $('.dove',holder).before(tile);
        }
      }
      if(t>785&&last<=785&&began){
        hero.classList.remove('has-negative');
        hero.classList.add('develop-negative');
      }
      last=t;
      tile.style.opacity=String(clamp((1430-t)/546));
      if(t<1440)raf=requestAnimationFrame(tick);
      else{
        tile.remove();tile=null;raf=0;
        finish=setTimeout(stop,420);
      }
    };
    timer=setTimeout(()=>{
      const first=frames[0];
      const begin=()=>{if(tile&&tile.getContext('2d')===ctx)raf=requestAnimationFrame(tick)};
      if(first.complete&&first.naturalWidth)begin();
      else first.decode().then(begin,()=>{});
      kill=setTimeout(()=>{if(!began&&tile?.getContext('2d')===ctx)stop()},310);
    },wait);
  }
  // Never delay a real interaction while a film is developing.
  hero.addEventListener('pointerdown',stop,{capture:true,passive:true});
  hero.addEventListener('focusin',stop);
  reduced.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  document.addEventListener('folio:land',stop);
  return {play,stop};
}

// An independent light chase is registered to the feather spines. Only
// illuminate the feathers that the pointer crosses, then return to rest.
function tracePinions(photo,hero) {
  const {$$,$,reduced,clamp}=Site;
  const rays=$$('.vane',$('#drawing')).slice(9,25).reverse();
  const veil=document.createElementNS('http://www.w3.org/2000/svg','svg');
  veil.setAttribute('viewBox','0 0 1536 1024');
  veil.setAttribute('class','negative-ink');
  const lines=rays.map(feather=>{
    const thread=feather.cloneNode();
    thread.setAttribute('pathLength','1');
    thread.removeAttribute('class');
    veil.append(thread);
    return thread;
  });
  photo.insertBefore(veil,$('.readings',photo));
  let prev=-1,last=-1;
  const stamps=Array(16).fill(-Infinity);
  function touch(index,force=false) {
    if(!lines[index]||!lines[index].animate||reduced.matches||hero.classList.contains('splitting'))return;
    const time=performance.now();
    if(!force && time-stamps[index]<340)return;
    stamps[index]=time;
    for(const job of lines[index].getAnimations())job.cancel();
    lines[index].animate([
      {strokeDashoffset:1,opacity:0},{strokeDashoffset:.58,opacity:.96,offset:.25},
      {strokeDashoffset:.14,opacity:.78,offset:.53},{strokeDashoffset:-.34,opacity:0}
    ],{duration:force?1600:1140,easing:'ease-out'});
    if(hero.classList.contains('ink-mode')){
      const fill=rays[index].classList.contains('splash')?'#fff':'#3e6bff';
      rays[index].animate([{}, {fill,offset:.22},{}],{duration:850,easing:'ease-out'});
    }
  }
  function illuminate(x,y){
    if(y>674||x<424)return;
    const theta=Math.atan2(y-595,x-515);
    const k=Math.round(clamp((theta+1.46)/1.24)*15);
    if(prev===k)return;
    touch(k);
    if(prev!==-1&&Math.abs(k-prev)>1)touch(Math.round((prev+k)/2));
    prev=k;
  }
  photo.addEventListener('pointerleave',()=>{prev=-1});
  // A slower highlight crosses the physical vanes after each exposure.
  function gleam(time){
    const t=(time-1050)%6800;
    const i=Math.floor(t/68);
    if(i===last||i<0||i>15)return;
    last=i;
    if(!hero.classList.contains('diagram') && !$('.inspect',hero))touch(i,true);
  }
  return {illuminate,gleam};
}
