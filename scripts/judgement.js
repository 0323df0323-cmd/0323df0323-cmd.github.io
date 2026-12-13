'use strict';

// Both takes are stacked inside one stream. A single decoder and one drawing
// operation per pane keep the comparison in sync, including on mobile.
function cameraTrial(container) {
  const { $, $$, icon, cue, clamp, reduced, restart }=Site;
  const file=name=>Site.asset('assets/camera/'+name);
  const letters=['A','B'];
  const fps=24, length=96, key=31;
  let steady=Math.random()<.5 ? 0 : 1;
  container.innerHTML=`
    <div class="figure-top">
      <h3>哪一段更符合要求？</h3>
      <span class="trial-tag mono">A / B &nbsp; · &nbsp; 04 s</span>
    </div>
    <p class="trial-prompt">“沿回廊平稳推进，蓝环始终居中。”</p>
    <div class="trial-pair">
      ${letters.map(label=>`
        <div class="trial-monitor" role="img" aria-label="镜头 ${label}，从石柱之间向蓝环推进">
          <canvas width="1152" height="576" aria-hidden="true"></canvas>
          <img src="${file('start.webp')}" width="1152" height="576" alt="">
          <span class="trial-name">${label}</span>
          <span class="trial-cross"></span>
        </div>`).join('')}
    </div>
    <div class="turn-controls trial-transport">
      <button type="button" class="trial-play">${icon('play')}${icon('pause')}</button>
      <div class="trial-time" aria-hidden="true"><div></div></div>
      <span class="trial-counter mono" aria-hidden="true">00 / 04</span>
      <button type="button" class="trial-reset" title="重新播放两个镜头" aria-label="重新播放两个镜头">${icon('replay')}</button>
    </div>
    <div class="trial-question">
      <div class="trial-choices" role="group" aria-label="选择哪个镜头更符合要求">
        <button type="button">A 更符合</button>
        <button type="button">相近</button>
        <button type="button">B 更符合</button>
      </div>
      <button type="button" class="trial-skip">看判断依据${icon('arrow')}</button>
    </div>
    <div class="trial-result" hidden>
      <div class="trial-reason" tabindex="-1" aria-live="polite"></div>
      <div class="trial-review">
        <button type="button" class="trial-freeze">定格第 32 帧${icon('stack')}</button>
        <button type="button" class="trial-again">重新盲评${icon('replay')}</button>
      </div>
    </div>
    <p class="turn-source">本站三维模拟 · 两个镜头共用同一首帧。</p>`;
  const monitors=$$('.trial-monitor',container);
  const canvases=$$('canvas',container);
  const ctx=canvases.map(c=>c.getContext('2d',{alpha:false}));
  const stills=$$('img',container);
  const pair=$('.trial-pair',container);
  const question=$('.trial-question',container);
  const counter=$('.trial-counter',container);
  const line=$('.trial-time div',container);
  const result=$('.trial-result',container);
  const reason=$('.trial-reason',container);
  const play=$('.trial-play',container);
  const freeze=$('.trial-freeze',container);
  const cache=new Map();
  const video=document.createElement('video');
  video.playsInline=true;
  video.muted=true;
  video.defaultMuted=true;
  video.disableRemotePlayback=true;
  video.preload='auto';
  let fallback=!video.canPlayType('video/mp4; codecs="avc1.640028"');
  let disposed=false, observed=false, attempted=false, active=false;
  let opened=false, decision=false, comparing=false, displayed=false;
  let started=0, frame=0, raf=0, version=0;
  function flags() {
    const name=active?'暂停两个镜头':frame===length-1?'再看一遍':'播放两个镜头';
    play.title=name;
    play.setAttribute('aria-label',name);
    play.classList.toggle('playing',active);
    play.setAttribute('aria-busy',String(active&&!displayed));
    freeze.disabled=comparing;
    pair.classList.toggle('trial-focus',comparing);
  }
  function track(n) {
    frame=n;
    const seconds=n===length-1 && !active ? 4 : Math.floor(n/fps);
    line.style.transform='scaleX('+(n/(length-1)).toFixed(5)+')';
    counter.textContent=Site.two(seconds)+' / 04';
  }
  function mark() {
    monitors.forEach((m,i)=>m.classList.toggle('drift',i!==steady));
  }
  // A tap near the bottom of the phone should bring both takes and the
  // accompanying explanation into view, without moving a reader on autoplay.
  function align() {
    const scroll=container.closest('.detail-scroll');
    const view=scroll.getBoundingClientRect();
    const top=pair.getBoundingClientRect().top;
    const limit=decision ? reason : $('.trial-choices',container);
    const bottom=limit.getBoundingClientRect().bottom;
    if (top>=view.top+5 && bottom<=view.bottom-8) return;
    const inset=clamp((view.height-(bottom-top))/2,8,54);
    scroll.scrollBy({top:top-view.top-inset,behavior:reduced.matches?'instant':'smooth'});
  }
  function reveal() {
    comparing=false;
    stills.forEach(image=>image.hidden=true);
    if(!displayed) {
      displayed=true;
      flags();
    }
  }
  function draw(source,x,y,size,n) {
    if (disposed || comparing || !active) return;
    const height=size/2;
    for (let i=0;i<2;i++) {
      ctx[i].drawImage(source,x,y+(i===steady?0:height),size,height,0,0,1152,576);
    }
    reveal();
    track(n);
  }
  function halt() {
    active=false;
    cancelAnimationFrame(raf);
    raf=0;
    ++version;
    if (!video.paused) video.pause();
    flags();
  }
  function end() {
    halt();
    track(length-1);
    flags();
  }
  function showStill(review) {
    halt();
    comparing=review;
    displayed=false;
    mark();
    stills.forEach(image=>{
      image.src=file(review?'compare.webp':'start.webp');
      image.hidden=false;
    });
    track(review?key:0);
    flags();
  }
  function tile(page) {
    if (cache.has(page)) return cache.get(page);
    const image=new Image();
    const cell={ready:false,image};
    image.onload=()=>{cell.ready=true;};
    image.onerror=()=>{
      if(disposed) return;
      if(active) showStill(false);
      $('.turn-source',container).textContent='暂时无法播放，可查看首帧和判断依据。两段镜头均为本站模拟。';
    };
    image.src=file('pair-'+page+'.webp');
    cache.set(page,cell);
    if(cache.size>3)cache.delete(cache.keys().next().value);
    return cell;
  }
  function sheets(time) {
    if(disposed || !active || !fallback) return;
    const n=Math.max(0,Math.floor((time-started)*.012));
    if(n>=48){end();return;}
    const page=Math.floor(n/8);
    const cell=tile(page);
    if(!cell.ready) {
      started=time-n*1000/12;
    } else if (!displayed || frame!==n*2) {
      draw(cell.image,n%2*576,Math.floor((n%8)/2)*576,576,n*2);
      if (page<5) tile(page+1);
    }
    raf=requestAnimationFrame(sheets);
  }
  function runSheets(from) {
    started=performance.now()-from*1000/fps;
    raf=requestAnimationFrame(sheets);
  }
  function useSheets() {
    if(disposed || fallback) return;
    fallback=true;
    cancelAnimationFrame(raf);
    video.pause();
    if(active)runSheets(frame);
  }
  function movie() {
    if (disposed || !active || fallback) return;
    const n=clamp(Math.floor(video.currentTime*fps),0,length-1);
    if(video.readyState>=2 && (!displayed || frame!==n)) draw(video,0,0,video.videoWidth,n);
    if(video.ended){end();return;}
    raf=requestAnimationFrame(movie);
  }
  video.addEventListener('error',useSheets);
  function load() {
    if(opened) return;
    opened=true;
    const still=new Image();
    still.src=file('compare.webp');
    if(fallback) tile(0);
    else video.src=file('takes.mp4');
  }
  async function begin(reset=false) {
    load();
    if(reset || frame===length-1 || comparing) showStill(false);
    if(active) return;
    active=true;
    attempted=true;
    flags();
    const attempt=++version;
    if(fallback) { runSheets(frame); return; }
    if(frame===0) {
      try {video.currentTime=0;} catch {}
    }
    try {
      await video.play();
      if(attempt!==version || disposed || !active || fallback)return;
      movie();
    } catch {
      if(attempt===version && active) useSheets();
    }
  }
  function evaluate(answer,button) {
    const preferred=letters[steady], other=letters[1-steady];
    const choice=['你选了 A','你认为两段相近','你选了 B','镜头复核'][answer];
    const keyboard=button.matches(':focus-visible');
    attempted=true;
    decision=true;
    showStill(true);
    question.hidden=true;
    result.hidden=false;
    reason.innerHTML=`
      <p><span>${choice}</span>按这条运镜要求，<strong>${preferred} 更符合。</strong></p>
      <p>看第 32 帧的十字线。${preferred} 的环心仍在正中，${other} 的环心已移向左下，廊柱也跟着倾斜。再看一遍，${other} 随后还会向另一侧偏移。</p>`;
    restart(result);
    if(keyboard) reason.focus({preventScroll:true});
    align();
    cue('open',steady+1);
  }
  play.addEventListener('click',()=>{
    if(active) halt();else {align();begin();}
    cue('step');
  });
  $('.trial-reset',container).addEventListener('click',()=>{align();begin(true);cue('step');});
  $$('.trial-choices button,.trial-skip',container).forEach((btn,i)=>{
    btn.addEventListener('click',()=>evaluate(i,btn));
  });
  $('.trial-again',container).addEventListener('click',e=>{
    const keyboard=e.currentTarget.matches(':focus-visible');
    decision=false;
    steady=Math.random()<.5 ? 0 : 1;
    result.hidden=true;
    question.hidden=false;
    showStill(false);
    align();
    if(!reduced.matches) begin();
    if(keyboard)play.focus({preventScroll:true});
    cue('close');
  });
  freeze.addEventListener('click',()=>{
    showStill(true);
    align();
    cue('step');
  });
  const observer=new IntersectionObserver(entries=>{
    const entry=entries.at(-1);
    if(disposed) return;
    if(!entry.isIntersecting) {
      if(active) {
        // A review/replay can scroll back to the monitors inside a single
        // notification batch. Confirm the new bounds before pausing.
        const a=pair.getBoundingClientRect(), b=container.closest('.detail-scroll').getBoundingClientRect();
        if(a.bottom<=b.top || a.top>=b.bottom) halt();
      }
      return;
    }
    if(!observed){
      observed=true;
      if(!navigator.connection?.saveData) load();
    }
    if(entry.intersectionRatio>.56 && !decision && !attempted && !document.hidden && !reduced.matches && !navigator.connection?.saveData) begin();
  },{threshold:[0,.57]});
  function visibility() { if(document.hidden) halt(); }
  function motion() { if(reduced.matches) halt(); }
  observer.observe(pair);
  document.addEventListener('visibilitychange',visibility);
  reduced.addEventListener('change',motion);
  flags();
  return ()=>{
    disposed=true;
    halt();
    observer.disconnect();
    document.removeEventListener('visibilitychange',visibility);
    reduced.removeEventListener('change',motion);
    video.removeAttribute('src');
    video.load();
    cache.clear();
  };
}
