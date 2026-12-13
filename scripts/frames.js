'use strict';

// Some video backends advance by a frame when seeking, even while paused.
// Each small sheet holds six original frames. Only decode the current region.
class FrameSheets {
  constructor(canvas, present, end, fail) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha:false });
    this.present = present;
    this.end = end;
    this.fail = fail;
    this.cache = new Map();
    this.request = 0;
    this.raf = 0;
    this.onTick = time => this.tick(time);
  }
  tile(shot, page) {
    const url = Site.asset('assets/reel/frames/' + shot.file + '-' + Site.two(page) + '.webp');
    if (this.cache.has(url)) {
      const tile = this.cache.get(url);
      // LRU order keeps live decoded memory bounded to a few neighboring sheets.
      this.cache.delete(url);
      this.cache.set(url,tile);
      return tile;
    }
    const image = new Image();
    const tile = { image, ready:false };
    image.decoding='async';
    tile.promise = new Promise(resolve=>{
      image.onload=()=>{ tile.ready=true; resolve(true); };
      image.onerror=()=>{ this.cache.delete(url); resolve(false); };
    });
    image.src=url;
    this.cache.set(url,tile);
    if (this.cache.size > 4) this.cache.delete(this.cache.keys().next().value);
    return tile;
  }
  show(shot,n) {
    const request = ++this.request;
    const page = Math.floor(n/6);
    const tile = this.tile(shot,page);
    const paint = ok => {
      if (request!==this.request) return;
      if (!ok || !this.ctx) {
        this.pause();
        this.fail();
        return;
      }
      const {canvas,ctx} = this;
      const w = canvas.width, h = canvas.height;
      ctx.drawImage(tile.image,(n%3)*w,(Math.floor(n/3)%2)*h,w,h,0,0,w,h);
      canvas.hidden=false;
      canvas.dataset.frame=String(n);
      canvas.dataset.shot=shot.file;
      this.present(n);
    };
    if (tile.ready) paint(true);
    else tile.promise.then(paint);
  }
  reset() {
    this.pause();
    ++this.request;
    this.canvas.hidden=true;
    this.cache.clear();
  }
  pause() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  rate(speed) {
    const now=performance.now();
    if (this.raf) this.offset += (now-this.start)*this.speed*.03;
    this.start=now;
    this.speed=speed;
  }
  play(shot,first,speed,once) {
    this.pause();
    this.shot=shot;
    this.once=once;
    this.start=performance.now();
    this.offset=first;
    this.speed=speed;
    this.last=-1;
    this.tick(this.start);
  }
  tick(time) {
    const {shot}=this;
    const raw=Math.floor(this.offset+Math.max(0,time-this.start)*.03*this.speed);
    if (this.once && raw>=shot.length) {
      this.pause();
      this.end();
      return;
    }
    const n=raw%shot.length;
    if (n!==this.last) {
      this.last=n;
      this.show(shot,n);
      const page=Math.floor(n/6)+1;
      if (page*6<shot.length) this.tile(shot,page);
      else if (!this.once) this.tile(shot,0);
    }
    this.raf=requestAnimationFrame(this.onTick);
  }
}

// The filmstrip and the hover proof share a 9 × 8 contact sheet.
// Sample each shot separately so a cut lands on its exact frame boundary.
function frameRail(scrubber) {
  const canvas=document.createElement('canvas');
  canvas.className='film-rail';
  canvas.setAttribute('aria-hidden','true');
  scrubber.prepend(canvas);
  const ctx=canvas.getContext('2d');
  const image=new Image();
  image.decoding='async';
  let shot,loaded=false;
  function print() {
    if (!loaded || !ctx || !shot) return;
    const scale=Math.min(2,devicePixelRatio||1);
    const width=Math.round(canvas.clientWidth*scale),height=Math.round(canvas.clientHeight*scale);
    if (!width || !height) return;
    canvas.width=width;
    canvas.height=height;
    ctx.imageSmoothingQuality='high';
    const fw=image.naturalWidth/9, fh=image.naturalHeight/8;
    const gap=Math.max(1,Math.round(scale*1.7));
    const count=shot.length;
    function segment(first,end,x1,x2) {
      const cells=Site.clamp(Math.round((x2-x1)*fh/(height*fw)),1,end-first);
      for(let j=0;j<cells;j++) {
        // Pick the source frame nearest to the time at the centre of this cell.
        const left=Math.round(x1+(x2-x1)*j/cells);
        const right=Math.round(x1+(x2-x1)*(j+1)/cells);
        const n=Site.clamp(Math.round((left+right)*.5/width*(count-1)),first,end-1);
        const target=right-left-(right===width?0:gap);
        const fit=Math.max(target/fw,height/fh);
        const sw=target/fit, sh=height/fit;
        ctx.drawImage(image,n%9*fw+(fw-sw)/2,Math.floor(n/9)*fh+(fh-sh)/2,sw,sh,left,0,target,height);
      }
    }
    const [[a],[b]]=shot.pair.points;
    if (b-a===1) {
      const cut=Math.round(width*(b-.5)/(count-1));
      segment(0,b,0,cut);
      segment(b,count,cut,width);
      ctx.fillStyle='#ecf2ff';
      ctx.fillRect(cut-gap,0,Math.max(1,scale),height);
    } else segment(0,count,0,width);
    canvas.classList.add('loaded');
  }
  image.onload=()=>{loaded=true;print();};
  if ('ResizeObserver' in window) new ResizeObserver(print).observe(canvas);
  else window.addEventListener('resize',print,{passive:true});
  return next=>{
    if (next===shot) return;
    shot=next;
    loaded=false;
    image.src=Site.asset('assets/reel/frames/'+shot.file+'-strip.webp');
  };
}

// Hover never seeks the video or decodes the high-resolution fallback tiles.
function attachFramePreview(slider, element, getShot, timecode) {
  const { $, clamp }=Site;
  const scrubber=slider.parentElement;
  const still=$('i',element), counter=$('span',element);
  const neighbors=[-1,1].map(side=>{
    const item=document.createElement('i');
    item.className='proof-wing '+(side<0?'earlier':'later');
    element.append(item);
    return item;
  });
  let dragging=false, file, last;
  function show(n) {
    const shot=getShot();
    const t=n/(shot.length-1);
    if (file!==shot.file) {
      file=shot.file;
      still.style.backgroundImage='url("'+Site.asset('assets/reel/frames/'+file+'-strip.webp')+'")';
      for(const el of neighbors)el.style.backgroundImage=still.style.backgroundImage;
      last=-1;
    }
    if (n!==last) {
      last=n;
      counter.textContent=timecode(shot.base+n);
      still.style.backgroundPosition=((n%9)/8*100)+'% '+(Math.floor(n/9)/7*100)+'%';
      const width=element.offsetWidth;
      const left=clamp(t*scrubber.clientWidth-width*.5,0,scrubber.clientWidth-width);
      neighbors.forEach((el,k)=>{
        const m=n+(k?1:-1);
        const space=k?scrubber.clientWidth-left-width:left;
        el.hidden=m<0||m>=shot.length||space<width*.73;
        if(!el.hidden)el.style.backgroundPosition=((m%9)/8*100)+'% '+(Math.floor(m/9)/7*100)+'%';
      });
      scrubber.style.setProperty('--hover-position',(t*100).toFixed(4)+'%');
    }
    element.classList.add('shown');
    scrubber.classList.add('tracing');
  }
  function move(event) {
    if (!dragging && event.pointerType!=='mouse') return;
    const rect=slider.getBoundingClientRect();
    show(Math.round(clamp((event.clientX-rect.left)/rect.width)*Number(slider.max)));
  }
  function hide() {
    dragging=false;
    element.classList.remove('shown');
    scrubber.classList.remove('tracing');
  }
  slider.addEventListener('pointerdown',e=>{dragging=true;move(e);});
  slider.addEventListener('pointermove',move,{passive:true});
  slider.addEventListener('input',()=>{if (dragging) show(+slider.value);});
  slider.addEventListener('keydown',hide);
  window.addEventListener('blur',hide);
  scrubber.addEventListener('pointerleave',()=>{if(!dragging)hide();});
  for(const type of ['pointerup','pointercancel','blur','lostpointercapture']) {
    slider.addEventListener(type,()=>{ dragging=false; hide(); });
  }
  return hide;
}

// One independent silent preview per tab. Sample the same 9x8 prints as
// the ruler, including repeated exposures. Nothing seeks the main decoder.
function indexPrintsForShots(tabs, shots) {
  const {asset, reduced}=Site;
  const thumbs=tabs.map(button=>{
    const print=document.createElement('i');
    print.className='rush-print';
    print.setAttribute('aria-hidden','true');
    button.prepend(print);
    return print;
  });
  let running=-1, raf=0, chosen=0, activeFrame=shots[0].key;
  const visible=()=>!document.hidden && !reduced.matches && !document.querySelector('dialog[open]');
  const last=[];
  function print(i,n){
    if(!thumbs[i].style.backgroundImage||last[i]===n)return;
    last[i]=n;
    thumbs[i].style.backgroundPosition=((n%9)/8*100)+'% '+(Math.floor(n/9)/7*100)+'%';
    thumbs[i].style.setProperty('--print-at', (n+1)/shots[i].length);
  }
  function rest(){
    if(running===-1)return;
    cancelAnimationFrame(raf);
    thumbs[running].classList.remove('running');
    print(running,running===chosen?activeFrame:shots[running].key);
    running=-1;
  }
  function replay(i) {
    rest();
    if(chosen===i || !visible() || !thumbs[i].offsetWidth)return;
    running=i;
    const t0=performance.now();
    thumbs[i].classList.add('running');
    function sample(now) {
      if(running!==i || !visible())return rest();
      const at=Math.max(0,Math.floor((now-t0)*.03));
      if(at>=shots[i].length)return rest();
      print(i,at);
      raf=requestAnimationFrame(sample);
    }
    raf=requestAnimationFrame(sample);
  }
  tabs.forEach((button,i)=>{
    button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')replay(i);});
    button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))replay(i);});
    button.addEventListener('pointerleave',rest);
    button.addEventListener('blur',rest);
  });
  const load=()=>{
    shots.forEach((shot,i)=>{
      thumbs[i].style.backgroundImage='url("'+asset('assets/reel/frames/'+shot.file+'-strip.webp')+'")';
      print(i,i===chosen?activeFrame:shot.key);
    });
  };
  if('IntersectionObserver' in window){
    const near=new IntersectionObserver(records=>{
      if(records.some(r=>r.isIntersecting)){near.disconnect();load();}
    },{rootMargin:'50% 0px'});
    near.observe(tabs[0].parentElement);
  } else load();
  document.addEventListener('visibilitychange',rest);
  reduced.addEventListener('change',rest);
  return (i,n)=>{
    if(i!==chosen){
      rest();print(chosen,shots[chosen].key);
      chosen=i;
    }
    activeFrame=n;print(i,n);
  };
}
