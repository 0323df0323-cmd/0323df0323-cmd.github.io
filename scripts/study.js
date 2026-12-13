'use strict';

(() => {
  const { $, $$, two, clamp, cue, reduced, restart } = Site;
  const cuts = [
    {
      file:'wing', base:524, length:29, key:17,
      title:'看翼尖，还是看轨迹？',
      alt:'白鸽向左飞去，展开的一连串翅膀留下波浪形轨迹',
      note:'先盯住鸽子的头，它几乎沿直线向左。再看上下翻动的翅膀，残影画出一条波浪线。两条线一对照，振翅的节奏就能在一帧里读出来。',
      pair:{
        tag:'动势', title:'一条直线，一道波。',
        points:[[8,'翼尖下探'],[23,'翼尖上扬']],
        note:'半秒里，标记鸽头的方框从画面偏右移到左边，高度几乎没变。翼尖却已经越过这条水平线。把视线从头移向翼尖，就能看见两种运动。'
      }
    },
    {
      file:'arcade', base:956, length:64, key:55,
      title:'目光如何落到人身上？',
      alt:'建筑间的一线蓝天切换至长街上的逆光人影',
      note:'前一镜，斜切的屋檐把视线引向天空。切到长街，左右两侧被压暗，只留中间一条亮缝。人物面向远处，轮廓恰好落在最亮的位置。',
      pair:{
        tag:'构图', title:'让天光把视线引向人物。',
        points:[[29,'天空沿对角线展开'],[30,'街巷将天光收窄']],
        note:'上一帧，楼顶把天空切成长斜带。下一帧，两侧建筑把亮部挤到画面中央，斜线交汇的地方出现了人。转了一个视角，目光还是跟着光走。'
      }
    },
    {
      file:'encounter', base:1240, length:68, key:56,
      title:'没碰到，才有了下一镜。',
      alt:'两根伸向彼此的手指切换为圆窗前相对而立的两个人',
      note:'两只手从左右伸来，指尖之间还留着一道缝。下一镜，两个人站在窗前，依然隔着一段距离。镜头换了，等待对方靠近的感觉留了下来。',
      pair:{
        tag:'转场', title:'从指尖的缝，到两人之间。',
        points:[[32,'指尖停在接触之前'],[33,'人影分立在圆窗下']],
        note:'两根手指从两侧探进来，中间只差一点。切到远景，两个身影仍然分居左右。试着把分界线停在正中，看看这两处空白是怎样连起来的。'
      }
    }
  ];
  // Measured x coordinates of the original tracking mark, including duplicate exposures.
  const flightX = [1087,1087,1055,1023,990,958,926,926,894,862,829,797,765,765,733,701,669,637,604,604,572,540,508,475,443,443,411,379,347];
  const viewer=$('#viewer'), video=$('#frame-video'), run=$('#play'), screen=$('.screen-play');
  const stepBack=$('#prev-frame'),stepNext=$('#next-frame'),scrub=$('#scrub'), clock=$('.timecode');
  const frameLabel=$('.reset-frame .mono'), ink=$('#analysis-ink'), guides=$('#guides');
  const rate=$('#rate'),expand=$('#expand'), message=$('.video-message'), note=$('.study-note');
  const buttons=$$('[data-shot]');
  const tabs=$('.shot-list');
  const indexPrint=indexPrintsForShots(buttons,cuts);
  const lane=document.createElement('i');
  lane.className='shot-line';
  lane.setAttribute('aria-hidden','true');
  tabs.append(lane);
  const frameCount=document.createElement('span');
  frameCount.className='source-frame mono';
  frameCount.setAttribute('aria-hidden','true');
  clock.after(frameCount);
  const rail=frameRail(scrub.parentElement);
  const speeds=[.5,1,.25];
  let speed=0,index=0,frame=cuts[0].key,playing=false,loopHandle=0;
  let ready=false, wanted=frame, arrived=false, userAction=false, intro=false, inView=false;
  let controlsVisible=true;
  const cut=()=>cuts[index];
  const tc=n => two(Math.floor(n/1800))+':'+two(Math.floor(n/30)%60)+':'+two(n%30);
  const hidePreview=attachFramePreview(scrub,$('.frame-preview'),cut,tc);
  let sheetsOnly = !video.requestVideoFrameCallback || !video.canPlayType('video/mp4');
  const sheets = new FrameSheets($('.exact-frame'),n=>draw(n),onEnd,()=>{
    stop();
    sheets.reset();
    draw(cut().key,true);
    message.hidden=false;
  });
  const tag=(x,y,width,label)=>'<g class="annotation" transform="translate('+x+' '+y+')"><g><rect class="tag-box" x="0" y="-34" width="'+width+'" height="44"/><text class="tag" x="13" y="-4">'+label+'</text></g></g>';
  const line=path=>'<path class="ink-line" d="'+path+'"/>';
  const dash=path=>'<path class="ink-dash" d="'+path+'"/>';
  const point=(x,y,r=6)=>'<circle class="ink-dot" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  function marks(n) {
    if (index===0) {
      const x=flightX[n];
      const y=338;
      return line('M'+x+' '+y+'H187l17-11m-17 11 17 11')+
        dash('M'+x+' 247v180M'+x+' 338H1190')+point(x,y)+
        tag(128,274,187,'01  头部路径')+
        line('M'+(x-19)+' 315v46m0-46h10m-10 46h10M'+(x+19)+' 315v46m0-46h-10m10 46h-10')+
        (n>9 ? line('M905 534l-66 67H686') + point(905,534) + tag(510,611,177,'02  振翅曲线') : '');
    }
    if (index===1) {
      if(n<30) return line('M95 145l1110 501M390 12l990 453')+dash('M220 37l1120 509')+tag(103,554,161,'01  斜线')+line('M265 536h108l93-226')+point(466,310);
      const x=Math.round(779-(n-30)*.7);
      return line('M279 0 674 409M1389 0 875 427')+
        dash('M'+x+' 27V638M'+(x-110)+' 108v481M'+(x+110)+' 108v481')+
        point(x,458)+line('M'+x+' 458l-100-100H402')+tag(220,369,183,'02  逆光轮廓');
    }
    if (n<33) {
      if (n<10) return dash('M768 60v526');
      return line('M722 399v-48m0 22 78-13m0-24v53M761 367v111l128 54')+
        point(722,373)+point(800,360)+tag(889,548,181,'01  指尖间距');
    }
    const left=Math.round(552+(n-33)*.25),right=Math.round(998-(n-33)*.63);
    return line('M'+left+' 341v-74m0 21H'+right+'m0-21v74')+
      dash('M'+left+' 359v212M'+right+' 328v245')+point(left,288)+point(right,288)+tag(677,237,181,'02  人物间距');
  }
  function draw(n,force=false) {
    n=clamp(Math.round(n),0,cut().length-1);
    if(frame===n && !force) return;
    frame=n;
    indexPrint(index,n);
    const code=tc(cut().base+n);
    scrub.value=n;
    scrub.setAttribute('aria-valuetext','第 '+(n+1)+' 帧，共 '+cut().length+' 帧');
    clock.textContent=code;
    frameCount.textContent='F '+two(n+1)+' / '+two(cut().length);
    clock.title='原片时码（分、秒、帧）';
    viewer.style.setProperty('--pos',(n/(cut().length-1)*100)+'%');
    // Redrawing the moving guides must not restart the entrance stroke on
    // every frame. Preserve the full path while scrubbing or playing.
    if(playing||viewer.classList.contains('brushing')||viewer.classList.contains('jogging')){
      ink.classList.remove('is-drawn');
    }
    ink.innerHTML=marks(n);
    stepBack.disabled=n===0 && !playing;
    stepNext.disabled=n===cut().length-1 && !playing;
  }
  function setPlaying(on) {
    playing=on;
    viewer.classList.toggle('playing',on);
    $('use',run).setAttribute('href',on?'#i-pause':'#i-play');
    for(const el of [run,screen]) el.setAttribute('aria-label',on?'暂停片段':'播放片段');
    stepBack.disabled=frame===0&&!on;
    stepNext.disabled=frame===cut().length-1&&!on;
    if (!on && loopHandle) {
      if(video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(loopHandle);
      else cancelAnimationFrame(loopHandle);
      loopHandle=0;
    }
  }
  function tick(time,meta) {
    if (!playing) return;
    if (meta) draw(Math.round(meta.mediaTime*30));
    else draw(Math.floor(video.currentTime*30+1e-4));
    if(video.requestVideoFrameCallback) loopHandle=video.requestVideoFrameCallback(tick);
    else loopHandle=requestAnimationFrame(tick);
  }
  function setupSource() {
    rail(cut());
    const path=Site.asset('assets/reel/'+cut().file+'.mp4');
    video.poster=Site.asset('assets/reel/'+cut().file+'.webp');
    video.setAttribute('aria-label',cut().alt);
    if (sheetsOnly) {
      sheets.show(cut(),wanted);
      return;
    }
    if(video.getAttribute('src')===path) return;
    ready=false;
    message.hidden=true;
    video.src=path;
    video.preload='auto';
    video.load();
    video.playbackRate=speeds[speed];
  }
  function seek(n) {
    wanted=clamp(Math.round(n),0,cut().length-1);
    if(sheetsOnly) {
      sheets.show(cut(),wanted);
      return;
    }
    draw(wanted);
    if (!video.hasAttribute('src')) setupSource();
    if (ready && video.readyState>=1) video.currentTime=(wanted+.18)/30;
  }
  video.addEventListener('loadedmetadata',()=>{
    ready=true; video.playbackRate=speeds[speed];
    seek(wanted);
  });
  function useSheets() {
    if (sheetsOnly) return;
    const resume=playing;
    const preview=intro;
    stop();
    sheetsOnly=true;
    ready=false;
    video.removeAttribute('src');
    video.load();
    wanted=frame;
    setupSource();
    if (resume) play(preview);
  }
  video.addEventListener('error',()=>{ if (video.getAttribute('src')) useSheets(); });
  function stop() {
    if(playing) wanted=frame;
    video.pause();
    sheets.pause();
    setPlaying(false);
    intro=false;
  }
  function manual() {
    userAction=true;intro=false;
  }
  async function play(preview=false) {
    wanted=frame;
    setupSource();
    if(preview || frame===cut().length-1) seek(0);
    intro=preview;
    if (sheetsOnly) {
      setPlaying(true);
      sheets.play(cut(),wanted,speeds[speed],preview);
      return;
    }
    video.loop=!preview;
    video.playbackRate=speeds[speed];
    try {
      await video.play();
      if(video.paused) return;
      if(!playing) {
        setPlaying(true);
        tick();
      }
    } catch(e) {
      if (e.name==='AbortError') return;
      setPlaying(false);
      if(preview) seek(cut().key);
      else if(e.name==='NotAllowedError') Site.notify('请点击画面播放');
    }
  }
  function onEnd() {
    const wasIntro=intro;
    stop();
    if(wasIntro) { seek(cut().key);restart(ink,'is-drawn'); }
    else seek(cut().length-1);
  }
  video.addEventListener('ended',onEnd);
  function togglePlay() {
    manual();
    if (!video.paused || playing) stop();
    else play();
    cue('play',index);
  }
  function step(by) {
    manual();
    const from=playing ? frame : wanted;
    stop();seek(from+by);cue('step',index);
  }
  function snap() {
    manual();stop();seek(cut().key);
    if (!controlsVisible) showGuides();
    restart(ink,'is-drawn');
    cue('select',index);
  }
  function showGuides() {
    controlsVisible=!controlsVisible;
    guides.setAttribute('aria-pressed',String(controlsVisible));
    viewer.classList.toggle('ink-on',controlsVisible);
    if(controlsVisible) restart(ink,'is-drawn');
  }
  function alignTab() {
    const b=buttons[index];
    lane.style.width=b.offsetWidth+'px';
    lane.style.transform='translateX('+b.offsetLeft+'px)';
  }
  if('ResizeObserver' in window) new ResizeObserver(alignTab).observe(tabs);
  else window.addEventListener('resize',alignTab);
  document.fonts?.ready.then(alignTab);

  // Preserve the exact paused exposure. Shuttle the adjacent prints across
  // the gate and resolve to the incoming key frame without seeking mid-roll.
  let gate,gateTimer,landingTimer,settledTimer,previewAfter=0;
  const stills=cuts.map(shot=>{
    const img=new Image(1536,656);
    img.alt='';
    img.decoding='async';
    return {img,shot};
  });
  function warmPrints(){
    for(const {img,shot} of stills) {
      if(!img.hasAttribute('src'))img.src=Site.asset('assets/reel/'+shot.file+'.webp');
    }
  }
  function clearGate() {
    clearTimeout(gateTimer);
    gate?.remove();
    gate=null;
  }
  function cutTo(i) {
    clearGate();
    viewer.classList.remove('cut-lines');
    if(i===index || reduced.matches || !viewer.animate)return;
    warmPrints();
    const stage=screen.parentElement;
    const still=document.createElement('canvas');
    still.width=1536;still.height=656;
    const ctx=still.getContext('2d',{alpha:false});
    let source=stills[index].img;
    if(!sheets.canvas.hidden || video.readyState>=2) {
      try {
        ctx.drawImage(sheets.canvas.hidden?video:sheets.canvas,0,0,still.width,still.height);
        source=still;
      } catch { /* Use the local poster until the decoder has a frame. */ }
    }
    const layer=gate=document.createElement('div');
    layer.setAttribute('aria-hidden','true');
    layer.className='shot-gate splice';
    const reel=document.createElement('div');
    reel.className='splice-reel';
    const hair=document.createElement('i');
    hair.className='splice-cross';
    layer.append(reel,hair);
    const steps=i-index;
    for(let slot=Math.min(0,steps)-1;slot<=Math.max(0,steps)+1;slot++) {
      const n=(index+slot+cuts.length)%cuts.length;
      const print=document.createElement('div');
      print.className='splice-print';
      print.style.setProperty('--slot',slot);
      const label=document.createElement('small');
      label.textContent=two(n+1)+'   /   '+tc(cuts[n].base+(slot===0?frame:cuts[n].key));
      print.append(slot===0?source:stills[n].img.cloneNode(),label);
      if(slot===0 && controlsVisible) {
        const previous=ink.cloneNode(true);
        previous.removeAttribute('id');
        previous.classList.remove('is-drawn');
        print.append(previous);
      }
      reel.append(print);
    }
    stage.append(layer);
    const single=Math.abs(steps)===1;
    const swing=single ? .62 : .52;
    const timing={duration:single?540:588,easing:'linear',fill:'both'};
    const position=(offset,t,scale,easing)=>({
      offset,transform:'translate3d('+(-104*steps*t*scale)+'%,0,0) scale('+scale+')',easing
    });
    reel.animate([
      position(0,0,1,'cubic-bezier(.32,0,.56,1)'),
      position(.29,.073,swing+.036,'cubic-bezier(.43,.1,.67,.94)'),
      position(.72,.936,swing,'cubic-bezier(.25,.71,.13,1)'),
      position(1,1,1,'linear')
    ],timing);
    hair.animate([{opacity:0},{opacity:1,offset:.28},{opacity:1,offset:.67},{opacity:0}],timing);
    const finish=layer.animate([{opacity:1},{opacity:1,offset:.865},{opacity:0}],timing);
    finish.onfinish=()=>{if(layer===gate)clearGate();};
    gateTimer=setTimeout(clearGate,timing.duration+18);
    viewer.classList.add('cut-lines');
    clearTimeout(settledTimer);
    settledTimer=setTimeout(()=>viewer.classList.remove('cut-lines'),1260);
    restart(viewer,'changing-shot');
  }
  const interruptCut=()=>{
    clearGate();
    viewer.classList.remove('cut-lines');
  };
  viewer.addEventListener('pointerdown',interruptCut,{passive:true});
  viewer.addEventListener('keydown',interruptCut);
  reduced.addEventListener('change',interruptCut);
  document.addEventListener('folio:land',event=>{
    clearTimeout(landingTimer);
    if(event.detail?.id!=='study'||reduced.matches)return;
    // Let the incoming chapter finish opening before its first exposure.
    previewAfter=performance.now()+(event.detail.delay||0)+540;
    landingTimer=setTimeout(()=>{
      if(!inView||document.hidden||document.querySelector('dialog[open]')||reduced.matches)return;
      restart(viewer,'changing-shot');
      viewer.classList.remove('cut-lines');
      if(controlsVisible&&!playing)restart(ink,'is-drawn');
    },event.detail.delay||0);
  });
  function choose(i,init=false) {
    if(!init) manual();
    stop();
    hidePreview();
    if (!init) cutTo(i);
    if(i!==index) sheets.reset();
    message.hidden=true;
    index=i;
    const shot=cut();
    buttons.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===i)));
    alignTab();
    $('.note-number',note).textContent='Note / '+two(i+1);
    const title=$('h3',note);
    const [first,second]=shot.title.split('，');
    title.textContent=second?first+'，':first;
    if(second) {
      const phrase=document.createElement('span');
      phrase.textContent=second;
      title.append(phrase);
    }
    $('p',note).textContent=shot.note;
    frameLabel.textContent=tc(shot.base+shot.key);
    $('.reset-frame').setAttribute('aria-label','定位关键帧 '+frameLabel.textContent);
    $('.scrub-ticks').innerHTML=Array.from({length:shot.length},(_,n)=>
      '<i'+(n===shot.key?' class="key-tick"':'')+'></i>').join('');
    viewer.style.setProperty('--base',(shot.key/(shot.length-1)*100)+'%');
    scrub.max=shot.length-1;
    wanted=shot.key;
    draw(wanted,true);
    if(!init) {
      restart(note); restart(ink,'is-drawn');cue('select',i);
      setupSource();seek(wanted);
      if (innerWidth>innerHeight && innerHeight<=600) {
        const rect=viewer.getBoundingClientRect();
        const top=$('.site-nav').getBoundingClientRect().bottom+8;
        const distance=Math.min(rect.bottom-innerHeight+8,rect.top-top);
        if (distance>1) scrollBy({top:distance,behavior:reduced.matches?'instant':'smooth'});
      }
    }
  }
  const compare=prepareComparison({timecode:tc, marks, prepareReturn:n=>{
    manual();stop();seek(n);
  }, jump:()=>{
    restart(ink,'is-drawn');cue('step',index);
    const rect=viewer.getBoundingClientRect();
    if (rect.top<60 || rect.bottom>innerHeight) viewer.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  }});
  $('.open-compare').addEventListener('click',()=>{
    manual();stop();hidePreview();interruptCut();compare(cut(),index);
  });
  viewer.classList.add('ink-on');
  choose(0,true);
  run.addEventListener('click',togglePlay);
  // A tap toggles playback. A horizontal drag jogs relative to the starting
  // frame. Preserve vertical scrolling and never intercept the play button.
  let jog=null,skipTap=false;
  const shuttle=document.createElement('span');
  shuttle.setAttribute('aria-hidden','true');
  shuttle.className='shuttle-time mono';
  screen.parentElement.append(shuttle);
  const ruler=document.createElement('i');
  ruler.className='shuttle-ruler';
  ruler.setAttribute('aria-hidden','true');
  scrub.parentElement.prepend(ruler);
  let hoverFrame=0, hoverTarget, quiet;
  function moveReticle(e) {
    if(e.pointerType!=='mouse' || !Site.fine.matches || reduced.matches)return;
    hoverTarget=e;
    if(hoverFrame)return;
    hoverFrame=requestAnimationFrame(()=>{
      hoverFrame=0;
      const bounds=screen.getBoundingClientRect();
      const x=clamp(hoverTarget.clientX-bounds.left,33,bounds.width-33);
      const y=clamp(hoverTarget.clientY-bounds.top,33,bounds.height-33);
      screen.style.setProperty('--film-x',x+'px');
      screen.style.setProperty('--film-y',y+'px');
      screen.classList.add('aimed');
      clearTimeout(quiet);
      quiet=setTimeout(()=>screen.classList.remove('aimed'),1280);
    });
  }
  screen.addEventListener('pointermove',moveReticle,{passive:true});
  screen.addEventListener('pointerenter',moveReticle,{passive:true});
  screen.addEventListener('pointerleave',()=>{
    clearTimeout(quiet);
    screen.classList.remove('aimed');
    cancelAnimationFrame(hoverFrame);
    hoverFrame=0;
  });
  screen.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    skipTap=false;
    jog={id:e.pointerId,x:e.clientX,y:e.clientY,started:false};
  });
  screen.addEventListener('pointermove',e=>{
    if (!jog || jog.id!==e.pointerId) return;
    const dx=e.clientX-jog.x,dy=e.clientY-jog.y;
    if (!jog.started) {
      if (Math.max(Math.abs(dx),Math.abs(dy))<7) return;
      if (Math.abs(dx)<Math.abs(dy)*1.24) { jog=null;skipTap=true;return; }
      screen.setPointerCapture(e.pointerId);
      jog.started=true;
      jog.origin=playing?frame:wanted;
      jog.unit=Math.max(5,screen.clientWidth/(cut().length-1));
      viewer.style.setProperty('--start-jog',jog.origin*100/(cut().length-1)+'%');
      skipTap=true;
      manual();stop();
      viewer.classList.add('jogging');
    }
    const next=clamp(jog.origin+Math.round(dx/jog.unit),0,cut().length-1);
    if(next!==wanted) seek(next);
    const difference=next-jog.origin;
    const sign=difference<0?'-':difference>0?'+':' ';
    shuttle.textContent=tc(cut().base+next)+'    /    '+sign+two(Math.abs(difference))+' F';
  });
  function finishJog(e) {
    if (e.type==='lostpointercapture' && e.target!==screen)return;
    if (!jog || (e.pointerId!==undefined && e.pointerId!==jog.id)) return;
    // A touch tap immediately after a pan can lack a compatibility click.
    // Consume it here and ignore the synthetic click on browsers that send both.
    if (e.type==='pointerup'&&e.pointerType==='touch'&&!jog.started&&
        Math.hypot(e.clientX-jog.x,e.clientY-jog.y)<9) {
      skipTap=true;
      togglePlay();
    }
    viewer.classList.remove('jogging');
    jog=null;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']) screen.addEventListener(event,finishJog);
  screen.addEventListener('pointerleave',e=>{if (!jog?.started) finishJog(e);});
  window.addEventListener('blur',finishJog);
  screen.addEventListener('click',e=>{if(!skipTap || !e.detail) togglePlay();skipTap=false;});
  stepBack.addEventListener('click',()=>step(-1));
  stepNext.addEventListener('click',()=>step(1));
  scrub.addEventListener('pointerdown',()=>{manual();stop();viewer.classList.add('brushing');});
  for (const name of ['pointerup','pointercancel','blur','change']) {
    scrub.addEventListener(name,()=>viewer.classList.remove('brushing'));
  }
  scrub.addEventListener('input',()=>{manual();stop();seek(Number(scrub.value));});
  guides.addEventListener('click',()=>{manual();showGuides();cue('select',index);});
  rate.addEventListener('click',()=>{
    manual(); speed=(speed+1)%speeds.length;
    if(sheetsOnly) sheets.rate(speeds[speed]);
    video.playbackRate=speeds[speed];
    rate.textContent=speeds[speed]+'×';
    rate.setAttribute('aria-label',rate.textContent+' 播放速度，点击切换');
    cue('step',speed);
  });
  $('.reset-frame').addEventListener('click',snap);
  buttons.forEach((button,i)=>{
    button.addEventListener('click',()=>choose(i));
    button.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const last=buttons.length-1;
      const n=e.key==='Home'?0:e.key==='End'?last:clamp(i+(e.key==='ArrowLeft'?-1:1),0,last);
      if(n!==i) {
        buttons[n].focus({preventScroll:true});
        choose(n);
      }
    });
  });
  const isLarge=()=>document.fullscreenElement===viewer || viewer.classList.contains('large');
  function expanded() {
    const on=isLarge();
    $('use',expand).setAttribute('href',on?'#i-return':'#i-frame');
    const action=on?'退出放大':'放大画面';
    expand.setAttribute('aria-label',action);
    expand.title=action;
    document.dispatchEvent(new Event('folio:overlay'));
  }
  function fallback(on) {
    viewer.classList.toggle('large',on);
    for(const el of $$('.site-nav,main > section:not(#study),#study .section-top,.study-heading,.study-note,.study-credit,.skip')) el.inert=on;
    expanded();
    expand.focus({preventScroll:true});
  }
  expand.addEventListener('click',async()=>{
    manual();
    if (document.fullscreenElement) {await document.exitFullscreen();return;}
    if (viewer.classList.contains('large')) {fallback(false);return;}
    if (document.fullscreenEnabled && viewer.requestFullscreen) {
      try {await viewer.requestFullscreen(); return;} catch {}
    }
    fallback(true);
  });
  document.addEventListener('fullscreenchange',e=>{if(e.target===viewer)expanded()});
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented) return;
    if (e.key==='Escape' && viewer.classList.contains('large')) {fallback(false);return;}
    if (!isLarge() && !inView && !viewer.contains(e.target)) return;
    if (e.ctrlKey || e.altKey || e.metaKey || $('dialog[open]') || Site.root.classList.contains('menu-open')) return;
    if(e.key==='ArrowLeft' || e.key==='ArrowRight') {
      if(!viewer.contains(e.target) && e.target!==document.body && !$('.study').contains(e.target)) return;
      e.preventDefault();step(e.key==='ArrowLeft'?-1:1);
    } else if (e.code==='Space' && (e.target===scrub || e.target===document.body && isLarge())) {
      e.preventDefault();togglePlay();
    }
  });
  if('IntersectionObserver' in window) {
    const preloader=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting)) return;
      preloader.disconnect();setupSource();
      if(!navigator.connection?.saveData)warmPrints();
    },{rootMargin:'42% 0px'});
    preloader.observe(viewer);
    const visibility=new IntersectionObserver(entries=>{
      const entry=entries.at(-1);
      inView=entry.isIntersecting && entry.intersectionRatio>=.48;
      if(!inView) {
        if(!isLarge() && playing) stop();
        return;
      }
      if(arrived) return;
      arrived=true;
      const revealClip=()=>{
        if(!inView||userAction||reduced.matches||navigator.connection?.saveData||document.hidden||$('dialog[open]'))return;
        const delay=previewAfter-performance.now();
        if(delay>0){setTimeout(revealClip,Math.ceil(delay));return;}
        play(true);
      };
      setTimeout(revealClip,420);
    },{threshold:[0,.48]});
    visibility.observe(viewer);
  } else setupSource();
  document.addEventListener('visibilitychange',()=>{if(document.hidden && playing) stop();});
  document.addEventListener('folio:overlay',()=>{if($('dialog[open]') && playing) stop();});
  reduced.addEventListener('change',()=>{if(intro && reduced.matches) snap();});
})();
