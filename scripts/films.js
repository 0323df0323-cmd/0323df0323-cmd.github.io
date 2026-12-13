'use strict';

// Editorial order is also the default rail order. The full MP4 is requested
// only on a play gesture. A 6 by 4 proof sheet supplies all timeline hovers.
const filmCuts=[
  ['references','HappyWan','多参考生成 · 产品发布片','最多支持 70 个参考素材，含 50 张图、10 条视频和 10 条音频。',26.47,'#97dfff'],
  ['metamorph','蝶变','视觉设计','一只蓝蝶拆成色块、金属与光，再拼回翅膀。',30.18,'#ff665a'],
  ['mecha','机甲','科幻短片','从水面的红色浮标潜入海底，再跟随机甲破浪而出。',30.04,'#7ddce0'],
  ['auto','汽车','赛道影像','仪表、踏板与弯道交替入画，速度藏在每一次切镜里。',24.04,'#ff8c65'],
  ['art','艺术史','一分钟短片','从岩壁上的手印到数字艺术，用一双眼睛串起美术史。',60,'#ffd397'],
  ['fashion','变装','竖屏短片 · 无声','从蓝莓到橙子，服装跟着水果的色彩一起变化。',13.04,'#ffc766'],
  ['cocoon','蝶变 · 光茧','概念短片','金线织成的茧在水墨山间裂开，露出一双蓝色的翅膀。',24,'#83dcfa'],
  ['race','赛车','夜景追逐','后视镜里的车灯逐渐逼近，两辆车并肩冲过终点。',25.04,'#ff9d5e'],
  ['test','道具接力','多主体测试','人物与场景不断切换，跟着桌上的道具找衔接。',45.04,'#ffe27a'],
  ['atlas','蝴蝶 · 图鉴','连续场景','一只紫蝶飞出图鉴，穿过宴会厅、厨房和甲板。',45.04,'#e5a3ff'],
  ['forest','蝴蝶 · 穿行','连续场景','沿着蝶翼穿过长廊与书房，追到海上的风暴。',45.04,'#bdf8bf'],
  ['parrot','出笼','动物叙事','笼子里的小鸟、沙发上的猫，还有一扇通向窗外的门。',39.04,'#abdafa'],
  ['tower','钟楼下','西部短片','从仰拍的钟楼切到街巷，跟着两位骑手进入小镇。',26.04,'#ffda9e'],
  ['logo','HappyWan','品牌标识','真实的蝶翼逐渐简化，落成白色的品牌标识。',4.04,'#daabff']
].map(([id,name,genre,copy,seconds,color],i)=>({
  id,name,genre,copy,seconds,color,short:i===13?'品牌标识':i===0?'多参考生成':name,
  base:'assets/films/'+id
}));

if(typeof module!=='undefined'&&module.exports)module.exports=filmCuts;
else (()=>{
  const { $, $$, reduced, fine, two, clamp, asset }=Site;
  const stage=$('.cinema'), bill=$('.cinema-bill'), caption=$('.cinema-caption');
  const art=$('.cinema-art'), rail=$('.cinema-roll'), launch=$('.cinema-play');
  const room=$('#film-room'), library=$('.room-library'), grid=$('.library-grid');
  const screen=$('.room-screen'), video=$('#film'), lens=$('.room-lens');
  const pause=$('.room-toggle'), center=$('.room-center'), bar=$('.room-bar');
  const audio=$('.room-audio'), expand=$('.room-expand'), seek=$('.room-seek'), range=$('input',seek);
  const proof=$('.room-proof'), clock=$('.room-time'), error=$('.room-error');
  const count=filmCuts.length;
  const time=t=>two(Math.floor(t/60))+':'+two(Math.floor(t%60));
  const length=f=>time(Math.round(f.seconds));
  const ease='cubic-bezier(.18,.8,.2,1)';
  const motion=(el,frames,duration,delay=0,easing=ease)=>{
    if(!reduced.matches&&el.animate)return el.animate(frames,{duration,delay,easing,fill:'backwards'});
  };
  const describe=(el,label)=>{el.setAttribute('aria-label',label);el.title=label;};
  const swapIcon=(button,key)=>$('use',button).setAttribute('href','#i-'+key);
  let index=0, version=0, ticket=0, libraryTop=0;
  let scrubbing=false, hoverJob=0, idle=0;
  const buttons=[];
  const filmTitle=(f)=>f.id==='references'?'HappyWan · 多参考生成':f.id==='logo'?'HappyWan · 品牌标识':f.name;
  const frame=(target,f,t)=>{
    const n=clamp(Math.floor(t*24),0,23);
    if(target.dataset.key!==f.id){
      target.dataset.key=f.id;
      target.style.backgroundImage='url("'+asset(f.base+'-strip.webp')+'")';
    }
    target.style.backgroundPosition=(n%6*20)+'% '+(Math.floor(n/6)*100/3)+'%';
  };
  function poster(f,i,compact){
    const b=document.createElement('button');
    b.type='button';b.className=compact?'cinema-shot':'library-item';
    b.style.setProperty('--ink',f.color);
    const cover=!compact&&(i===0||i===5)?'-card.webp':'-tn.webp';
    b.innerHTML='<span class="shot-window"><img loading="lazy" decoding="async" draggable="false" src="'+asset(f.base+cover)+'" alt="">'+
      '<span class="shot-frames"></span><i></i><time class="mono">'+length(f)+'</time></span>'+
      '<span class="shot-caption"><span class="mono">'+two(i+1)+'</span><b>'+(!compact&&i===0?filmTitle(f):f.short)+'</b></span>';
    b.setAttribute('aria-label',(compact?'选择':'播放')+filmTitle(f)+'，'+length(f));
    if(!compact&&f.id==='fashion'){
      const image=$('img',b),picture=document.createElement('picture'),wide=document.createElement('source');
      wide.media='(max-width:1050px)';
      wide.srcset=asset(f.base+'.webp');
      image.before(picture);
      picture.append(wide,image);
    }
    const strip=$('.shot-frames',b);
    function inspect(e){
      if(!fine.matches||reduced.matches||e.pointerType!=='mouse')return;
      const box=b.getBoundingClientRect();
      const t=clamp((e.clientX-box.left)/box.width);
      cancelAnimationFrame(hoverJob);
      hoverJob=requestAnimationFrame(()=>{
        frame(strip,f,t);
        strip.style.opacity=1;
        b.style.setProperty('--cursor',t*100+'%');
      });
    }
    b.addEventListener('pointermove',inspect);
    b.addEventListener('pointerleave',()=>{
      cancelAnimationFrame(hoverJob);
      strip.style.opacity='';b.style.removeProperty('--cursor');
    });
    b.addEventListener('click',()=>{
      if(!compact||i===index)playFilm(i);
      else select(i);
    });
    return b;
  }
  filmCuts.forEach((f,i)=>{
    const b=poster(f,i,true);buttons.push(b);rail.append(b);
  });
  function align(i,smooth=true){
    const b=buttons[i],left=b.offsetLeft,right=left+b.offsetWidth;
    let x=rail.scrollLeft;
    if(left<x-1)x=left;
    if(right>x+rail.clientWidth+1){
      const visible=Math.floor(parseFloat(getComputedStyle(stage).getPropertyValue('--tiles')));
      x=buttons[Math.max(0,i-visible+1)].offsetLeft;
    }
    if(i===0)x=0;
    rail.scrollTo({left:Math.max(0,x),behavior:!smooth||reduced.matches?'instant':'smooth'});
  }
  // The first six covers run once when in view. Their final frame matches
  // the static plate. Release the decoder when the viewer starts a film.
  let take,played=-1,delayed;
  function stopTake(){
    clearTimeout(delayed);
    if(!take)return;
    const old=take;take=null;
    old.pause();old.remove();old.removeAttribute('src');old.load();
  }
  function livePoster(){
    const scene=$('.cinema-scene',art),f=filmCuts[index];
    if(index>=6||played===version||reduced.matches||navigator.connection?.saveData||
      document.hidden||room.open||!stage.classList.contains('in-frame')||
      (scene.dataset.film||'references')!==f.id)return;
    played=version;
    const clip=take=document.createElement('video');
    clip.muted=clip.defaultMuted=clip.playsInline=clip.disablePictureInPicture=true;
    clip.tabIndex=-1;
    clip.onplaying=()=>{if(clip===take)clip.classList.add('running')};
    clip.onended=()=>{
      if(clip!==take)return;
      clip.classList.remove('running');
      delayed=setTimeout(stopTake,260);
    };
    clip.src=asset(f.base+'-motion.mp4');
    scene.append(clip);
    clip.play().catch(()=>{if(clip===take)stopTake()});
  }
  // The photograph advances behind three unequal strips of the previous
  // exposure. No stage or caption depends on an animation finishing.
  function expose(f,dir,animate){
    stopTake();
    const id=++version;
    const next=document.createElement('div'), image=new Image();
    next.className='cinema-scene';next.dataset.film=f.id;
    image.alt='';image.draggable=false;image.src=asset(f.base+'.webp');
    next.append(image);
    image.decode().catch(()=>{}).then(()=>{
      if(id!==version||!image.naturalWidth)return;
      const previous=$('.cinema-scene',art);
      art.replaceChildren(next);
      if(animate)livePoster();
      if(!previous||!animate||reduced.matches||!art.animate)return;
      motion(next,[{transform:'translateX('+(dir*4)+'%) scale(1.12)'},{transform:'none'}],1090);
      for(const [j,top,end] of [[0,0,28],[1,28,65],[2,65,100]]){
        const slice=previous.cloneNode(true);
        slice.className='cinema-cut';
        slice.style.clipPath='inset('+top+'% 0 '+(100-end)+'% 0)';
        art.append(slice);
        const effect=motion(slice,[
          {clipPath:slice.style.clipPath},
          {clipPath:'inset('+top+'% '+(dir>0?'100%':'0')+' '+(100-end)+'% '+(dir>0?'0':'100%')+')'}
        ],500,j===1?0:j===0?57:94,'cubic-bezier(.65,0,.2,1)');
        motion(slice.firstElementChild,[{transform:'none'},{transform:'translateX('+(-dir*8)+'%) scale(1.05)'}],625);
        effect.finished.then(()=>slice.remove(),()=>slice.remove());
      }
    });
  }
  function select(target,dir=Math.sign(target-index),animate=true){
    const next=(target+count)%count,changed=next!==index;
    index=next;const f=filmCuts[index];
    stage.style.setProperty('--accent',f.color);
    stage.dataset.film=f.id;
    $('.cinema-count b').textContent=two(index+1);
    $('.cinema-rule i').style.transform='translateX('+(index*100)+'%)';
    const title=$('.cinema-name');
    title.lang=f.name==='HappyWan'?'en':'zh-CN';
    title.textContent=f.name;
    $('.cinema-line').textContent=f.copy;
    $('.cinema-genre span').textContent=f.genre;
    $('time',launch).textContent=length(f);
    launch.setAttribute('aria-label','播放全片 · '+filmTitle(f));
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',i===index);
      b.tabIndex=i===index?0:-1;
    });
    align(index,animate);
    if(!changed)return;
    expose(f,dir,animate);
    if(animate&&!reduced.matches){
      [...caption.children].forEach((el,i)=>{
        el.getAnimations().forEach(a=>a.cancel());
        motion(el,[{opacity:0,clipPath:'inset(0 0 100% 0)',transform:'translateY('+dir*18+'px)'},{opacity:1,clipPath:'inset(-15% -8%)',transform:'none'}],525,54*i+50);
      });
      motion(launch,[{scale:'.93',opacity:.5},{scale:'1',opacity:1}],460,140);
    }
  }
  select(0,1,false);
  $$('.cinema-arrows button').forEach(b=>b.onclick=()=>select(index+Number(b.dataset.filmStep)));
  rail.addEventListener('keydown',e=>{
    const target={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:count-1}[e.key];
    if(target===undefined||e.ctrlKey||e.altKey||e.metaKey)return;
    e.preventDefault();select(target);buttons[index].focus({preventScroll:true});
  });
  let drag=null,ignoreUntil=0;
  bill.addEventListener('pointerdown',e=>{
    if(e.button||e.target.closest('button'))return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  bill.addEventListener('pointercancel',()=>drag=null);
  bill.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
    if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.25){
      select(index+Math.sign(dx));ignoreUntil=performance.now()+420;
    }
    drag=null;
  });
  bill.onclick=()=>{if(performance.now()>ignoreUntil)playFilm(index)};
  $('.film-index',stage).onclick=openLibrary;
  new ResizeObserver(()=>align(index,false)).observe(rail);
  new IntersectionObserver(entries=>{
    const visible=entries.at(-1).intersectionRatio>=.33;
    stage.classList.toggle('in-frame',visible);
    if(visible)livePoster();else stopTake();
  },{threshold:[0,.33]}).observe(stage);
  reduced.addEventListener('change',()=>{if(reduced.matches)stopTake()});
  document.addEventListener('folio:land',e=>{
    if(e.detail.id!=='work'||reduced.matches)return;
    const delay=e.detail.delay||0;
    buttons.slice(Math.max(0,index-5),index+6).forEach((b,i)=>{
      motion(b,[{transform:'translateY(27px)',clipPath:'inset(0 0 100% 0)'},{transform:'none',clipPath:'inset(-5px)'}],540,delay+38*i);
    });
  });

  function roomEvent(open){
    document.dispatchEvent(new Event('folio:overlay'));
    document.dispatchEvent(new CustomEvent('film:room',{detail:{open}}));
  }
  function show(){
    if(room.open)return;
    stopTake();
    room.showModal();
    roomEvent(true);
    motion(room,[{clipPath:'inset(43% 0 43% 0)'},{clipPath:'inset(0)'}],475);
  }
  function stop(){
    ++ticket;
    clearTimeout(idle);
    scrubbing=false;
    screen.classList.remove('still','immersive','waiting');
    seek.classList.remove('peek');
    video.pause();
    if(video.hasAttribute('src')){video.removeAttribute('src');video.load()}
    video.removeAttribute('poster');
  }
  function leave(){
    if(document.fullscreenElement===screen)document.exitFullscreen().catch(()=>{});
    stop();roomEvent(false);
    library.hidden=screen.hidden=true;
    align(index,false);
  }
  room.addEventListener('close',()=>{if(!room.open)leave()});
  $('.room-close',bar).onclick=()=>room.close();
  $('.film-index',bar).onclick=openLibrary;
  function openLibrary(){
    const fromPlayer=room.open&&!screen.hidden;
    stop();screen.hidden=true;library.hidden=false;
    $('.film-index',bar).hidden=true;
    $('#room-title').textContent='全部影片';
    $('.room-identity span').textContent=two(count);
    if(!grid.childElementCount){
      const featured=document.createElement('div'),archive=document.createElement('div');
      featured.className='library-featured';archive.className='library-archive';
      const heading=document.createElement('h4');heading.textContent='更多影像';
      grid.append(featured,heading,archive);
      filmCuts.forEach((f,i)=>(i<6?featured:archive).append(poster(f,i,false)));
    }
    const entries=$$('.library-item',grid);
    entries.forEach((b,i)=>b.classList.toggle('current',i===index));
    show();
    library.scrollTop=libraryTop;
    if(fromPlayer){
      const b=entries[index];
      b.focus({preventScroll:true});b.scrollIntoView({block:'nearest',behavior:'instant'});
    }else if(libraryTop===0){
      entries.forEach((b,i)=>motion(b,[{opacity:0,transform:'translateY(25px)'},{opacity:1,transform:'none'}],480,Math.min(10,i)*32));
    }
  }
  function playFilm(i){
    const fromLibrary=!library.hidden;
    const keepWide=screen.classList.contains('immersive');
    if(fromLibrary)libraryTop=library.scrollTop;
    if(i!==index)select(i,Math.sign(i-index),false);
    stop();const generation=ticket,f=filmCuts[index];
    screen.classList.toggle('immersive',keepWide);
    library.hidden=true;screen.hidden=false;error.hidden=true;
    $('.film-index',bar).hidden=false;
    $('#room-title').textContent=filmTitle(f);
    $('.room-identity span').textContent=two(index+1)+' / '+two(count);
    video.setAttribute('aria-label',filmTitle(f));
    audio.hidden=f.id==='fashion';$('.room-silent').hidden=!audio.hidden;
    room.style.setProperty('--accent',f.color);
    screen.classList.add('waiting');
    show();
    screen.focus({preventScroll:true});
    video.poster=asset(f.base+'.webp');
    video.src=asset(f.base+'.mp4');
    timeline();reflect();expanded();
    motion(lens,[{opacity:.2,clipPath:'inset(0 4%)'},{opacity:1,clipPath:'inset(0)'}],410);
    resume(generation);
  }
  function resume(generation=ticket){
    video.play().catch(()=>{
      if(ticket!==generation)return;
      screen.classList.remove('waiting');
      if(video.error)error.hidden=false;
      reflect();
    });
  }
  function toggle(){if(video.paused)resume();else video.pause()}
  function reveal(){
    clearTimeout(idle);
    screen.classList.remove('still');
    if(!video.paused)idle=setTimeout(()=>{
      if(!scrubbing&&!video.paused&&!document.activeElement.matches('.room-panel :focus-visible'))screen.classList.add('still');
    },2600);
  }
  function reflect(){
    const playing=!video.paused;
    const key=video.ended?'replay':playing?'pause':'play';
    const label=video.ended?'重新播放':playing?'暂停':'播放';
    for(const b of [pause,center]){swapIcon(b,key);describe(b,label)}
    center.hidden=playing||!error.hidden||screen.classList.contains('waiting');
    audio.classList.toggle('muted',video.muted);
    describe(audio,video.muted?'开启原声':'静音');
    if(!playing)reveal();
  }
  function duration(){return Number.isFinite(video.duration)&&video.duration>0?video.duration:filmCuts[index].seconds}
  function timeline(){
    const t=video.currentTime||0,d=duration(),p=clamp(t/d);
    if(!scrubbing)range.value=Math.round(p*1000);
    seek.style.setProperty('--t',range.value/10+'%');
    const value=time(video.ended?Math.round(d):Math.floor(t))+' / '+time(Math.round(d));
    if(clock.textContent!==value)clock.textContent=value;
    range.setAttribute('aria-valuetext',value);
  }
  function preview(p){
    frame($('div',proof),filmCuts[index],p);
    $('time',proof).textContent=time(p*duration());
    seek.classList.add('peek');
    const edge=proof.offsetWidth/2;
    proof.style.left=clamp(p*seek.clientWidth,edge,seek.clientWidth-edge)+'px';
  }
  function scrub(t){
    if(!video.readyState)return;
    video.currentTime=clamp(t,0,duration());
    timeline();
  }
  range.onpointerdown=()=>{scrubbing=true;reveal()};
  range.oninput=()=>{
    const p=Number(range.value)/1000;
    scrub(p*duration());preview(p);
  };
  range.onpointermove=e=>{
    const rect=range.getBoundingClientRect();
    if(scrubbing||fine.matches)preview(clamp((e.clientX-rect.left)/rect.width));
  };
  function clearProof(){scrubbing=false;seek.classList.remove('peek');reveal()}
  range.onpointerleave=()=>{if(!scrubbing)clearProof()};
  range.onchange=range.onpointerup=range.onpointercancel=range.onblur=clearProof;
  for(const name of ['timeupdate','loadedmetadata','durationchange','seeked','ended'])video.addEventListener(name,timeline);
  for(const name of ['pause','play','ended','volumechange'])video.addEventListener(name,reflect);
  for(const name of ['canplay','playing','pause'])video.addEventListener(name,()=>{
    if(video.readyState||video.paused){screen.classList.remove('waiting');reflect();reveal()}
  });
  video.onwaiting=()=>{if(!video.paused&&!scrubbing)screen.classList.add('waiting')};
  video.onerror=()=>{
    if(!video.hasAttribute('src')||!video.error)return;
    screen.classList.remove('waiting');error.hidden=false;reflect();
  };
  $('button',error).onclick=()=>playFilm(index);
  center.onclick=pause.onclick=video.onclick=toggle;
  audio.onclick=()=>{video.muted=!video.muted};
  $$('[data-film-step]',room).forEach(b=>b.onclick=()=>playFilm((index+Number(b.dataset.filmStep)+count)%count));
  function expanded(){
    const on=document.fullscreenElement===screen||screen.classList.contains('immersive');
    swapIcon(expand,on?'return':'frame');
    describe(expand,on?'退出全屏':'全屏');
    reveal();
  }
  expand.onclick=async()=>{
    if(document.fullscreenElement===screen){await document.exitFullscreen();return}
    if(document.fullscreenEnabled&&screen.requestFullscreen){
      try{await screen.requestFullscreen();return}catch{}
    }
    if(video.webkitEnterFullscreen){try{video.webkitEnterFullscreen();return}catch{}}
    screen.classList.toggle('immersive');expanded();
  };
  document.addEventListener('fullscreenchange',e=>{
    if(e.target!==screen)return;
    expanded();
    if(room.open&&!screen.hidden)screen.focus({preventScroll:true});
  });
  screen.addEventListener('pointermove',reveal);
  screen.addEventListener('pointerdown',reveal);
  screen.addEventListener('focusin',reveal);
  room.addEventListener('cancel',e=>{
    if(document.fullscreenElement===screen){
      e.preventDefault();document.exitFullscreen().catch(()=>{});return;
    }
    if(screen.classList.contains('immersive')){e.preventDefault();screen.classList.remove('immersive');expanded()}
  });
  room.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||screen.hidden)return;
    if(e.code==='Space'&&e.target.tagName!=='BUTTON')toggle();
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')scrub(video.currentTime+(e.key==='ArrowLeft'?-5:5));
    else if(e.code==='KeyM'&&!audio.hidden)audio.click();
    else if(e.code==='KeyF')expand.click();
    else return;
    e.preventDefault();reveal();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){video.pause();stopTake()}});
  addEventListener('pagehide',()=>{if(room.open)room.close();video.pause()});
  addEventListener('hashchange',()=>{if(room.open)room.close()});
})();
