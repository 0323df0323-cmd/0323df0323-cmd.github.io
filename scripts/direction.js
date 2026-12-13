/* direction.js · portfolio motion layer */
'use strict';

// The stills are set once in the printed programme. On a jump, the same
// artwork opens all the way to the edge of the screen, then splits again.
const ChapterCut=(()=>{
  const { $, $$, reduced, clamp, root, asset, watchScroll, recalc }=Site;
  const subjects={
    home:   ['01','Flight','林令军','reel/wing'],
    work:   ['02','Works','精选项目','films/references'],
    study:  ['03','Frames','逐帧手记','reel/encounter-b','reel/encounter-a'],
    profile:['04','Profile','个人经历','art/duet'],
    contact:['05','Contact','联系我','art/lily']
  };
  const lead='cubic-bezier(.16,.85,.21,1)';
  const sharp='cubic-bezier(.68,0,.24,1)';
  const soft='cubic-bezier(.18,.64,.21,1)';
  const stroke=(tag,dir)=>'<path d="'+tag+'" '+(dir?'stroke-dasharray="2 8"':'')+'/>';
  function engraving(id) {
    const paths=[];
    if(id==='work'||id==='home'){
      for(let k=0;k<11;++k) paths.push(stroke('M-45 '+(365-k*4)+'C356 '+(75+k*10)+' 610 '+(583-k*24)+' 1480 '+(109-k*15),k%4===0));
    }else if(id==='study'){
      for (let j=1;j<9;++j)paths.push('<circle cx="755" cy="216" r="'+(j*j*5+71)+'" stroke-dasharray="3 6"/>');
      paths.push(stroke('M755 -60V630M-50 216H1500'));
    }else if(id==='profile'){
      for(let k=0;k<12;++k)paths.push('<ellipse rx="'+(360+k*21)+'" ry="'+(144+k*13)+'" cx="721" cy="258" transform="rotate(-14 721 258)"/>');
    }else{
      for(let j=0;j<11;++j)paths.push(stroke('M-30 261 C320 '+(-410+j*52)+' 494 '+(683-j*14)+' 760 245 S1210 '+(-90+j*46)+' 1550 223',j%3===0));
    }
    return '<svg class="folio-burin" viewBox="0 0 1440 480" fill="none" stroke="currentColor" preserveAspectRatio="none">'+paths.join('')+'</svg>';
  }
  function art(id,live){
    const [n,title,cjk,bg,second]=subjects[id];
    const print=document.createElement('div');
    print.className='panorama scene-'+id+(live?' entire':'');
    print.setAttribute('aria-hidden','true');
    print.inert=true;
    const photo=(file,kind='')=>'<img src="'+asset('assets/'+file+'.webp')+'" alt="" draggable="false" decoding="async" class="folio-still '+kind+'">';
    const birds= id==='work'||id==='home';
    print.innerHTML=`
      <div class="folio-camera">
        ${photo(bg)}${second?'<div class="folio-matte">'+photo(second)+'</div>':''}
        ${id==='profile'?'<div class="folio-mask">'+photo(bg)+'</div>':''}
      </div>
      <div class="folio-shadow"></div>
      <div class="folio-engraving">${engraving(id)}</div>
      <div class="folio-title">
        <div class="folio-glyphs">${Array.from(title,(ch,k)=>'<i style="--order:'+k+'">'+ch+'</i>').join('')}</div>
      </div>
      <div class="folio-measure"><i></i><i></i><i></i><i></i></div>
      <div class="folio-imprint mono"><b>${n}</b><i></i><strong>${cjk}</strong></div>
      <div class="folio-stock"><span class="folio-fiducial"></span><i></i><span class="mono">${birds?'A':id==='study'?'B':'C'} · ${n}</span></div>`;
    return print;
  }

  const pages=[];
  for(const id of ['work','study','profile','contact']){
    const section=$('#'+id);
    const spread=document.createElement('div');
    spread.className='interleaf leaf-'+id;
    spread.setAttribute('aria-hidden','true');
    const print=art(id,false);
    spread.append(print);section.before(spread);
    pages.push({id,section,spread,print,phase:NaN});
  }
  // Keep the normal document flow, scrollbar, link positions and touch inertia.
  // No requestAnimationFrame continues after a scroll gesture has settled.
  function compose(){
    if(reduced.matches)return;
    const viewport=innerHeight;
    const positions=pages.map(({spread})=>spread.getBoundingClientRect());
    for (const [i,page] of pages.entries()){
      const box=positions[i];
      if(!box.height || box.bottom<-8 || box.top>viewport+8)continue;
      const t=clamp((viewport-box.top)/(viewport+box.height));
      if(Math.abs(page.phase-t)<.00004)continue;
      page.phase=t;
      const u=.5-t;
      const tilt=2*u;
      page.print.style.setProperty('--pace',tilt.toFixed(4));
      page.print.style.setProperty('--open',clamp(1-Math.abs(tilt)*1.29).toFixed(4));
      page.print.style.setProperty('--enter',clamp(tilt*1.62-.4).toFixed(4));
      page.print.style.setProperty('--leave',clamp(-tilt*1.6-.45).toFixed(4));
    }
  }
  watchScroll(compose);
  recalc();
  reduced.addEventListener('change',()=>{pages.forEach(p=>p.phase=NaN);recalc()});
  function play(sheet,target,back,done){
    const id=target.id,dir=back?-1:1;
    const film=art(id,true);
    const slab=document.createElement('div');
    const plate=document.createElement('div');
    const print=document.createElement('div');
    const jobs=[];
    let pending=0;
    sheet.classList.add('cinematic');
    plate.className='cut-stage';
    plate.setAttribute('aria-hidden','true');
    plate.inert=true;
    slab.className='cut-underlay';
    print.className='cut-frame';
    print.append(film);
    plate.append(slab,print);
    document.body.append(plate);
    const animate=(el,frames,duration,delay=0,easing=lead)=>{
      if(!el)return;
      const job=el.animate(frames,{duration,delay,easing,fill:'both'});
      jobs.push(job);
      return job;
    };
    const mask=(el,a,b,duration,delay,easing=sharp)=>animate(el,[{clipPath:a},{clipPath:b}],duration,delay,easing);
    const pan=(el,x,y,s,t,d=0)=>animate(el,[{transform:'translate3d('+x+'%,'+y+'%,0) scale('+s+')'},{transform:'none'}],t,d,soft);
    // Each cut has a different optical axis. The blue leader and the print
    // travel on the same path twenty milliseconds apart.
    const P=(l,r,L,R)=>'polygon(0 '+l+'%,100% '+r+'%,100% '+R+'%,0 '+L+'%)';
    const X=(l,r,L,R)=>'polygon('+l+'% 0,'+r+'% 0,'+R+'% 100%,'+L+'% 100%)';
    const disc=r=>'circle('+r+'vmax at 52% 47%)';
    const iris={
      home: [P(-1,-1,101,101), P(-16,-1,-16,-1), P(103,119,103,119)],
      work: [X(-1,101,-1,101),X(-2,-2,-15,-15),X(116,116,102,102)],
      study:[P(-1,-1,101,101),P(49,49,50,50),P(65,65,65,65)],
      profile:[X(0,100,0,100),X(50,50,50,50),X(50,50,50,50)],
      contact:[disc(84),disc(.2),disc(0)]
    };
    const [full,arrival,departure]=iris[id];
    const hide=back&&id==='work'?departure:arrival;
    const conceal=back&&id==='work'?arrival:departure;
    const hard=innerWidth<700?385:425;
    const wait=back?578:616;
    const duration=back?434:482;
    mask(slab,hide,full,hard,0);
    // One timeline per clip, including a fully open hold through the cut.
    const life=wait-18+duration;
    animate(print,[
      {clipPath:hide,offset:0},
      {clipPath:hide,offset:21/life,easing:sharp},
      {clipPath:full,offset:(hard+21)/life},
      {clipPath:full,offset:(wait-18)/life,easing:sharp},
      {clipPath:conceal,offset:1}
    ],life,0,'linear');
    animate(sheet,[{opacity:0},{opacity:.42}],hard+20,0,sharp);
    animate(sheet,[{visibility:'visible'},{visibility:'hidden'}],1,hard+20);
    mask(plate,full,conceal,duration,wait);
    const camera=$('.folio-camera',film);
    pan(camera,dir*(id==='work'?-10:5),dir*3,id==='work'?1.15:1.27,1140);
    pan($('.folio-engraving',film),-18*dir,9,1.44,1210);
    const mat=$('.folio-matte',film);
    if(mat)mask(mat,'polygon(0 0,117% 0,100% 100%,0 100%)','polygon(0 0,7% 0,-10% 100%,0 100%)',805,178);
    const negative=$('.folio-mask',film);
    if(negative)mask(negative,'inset(0 0 0 0)','inset(0 0 0 100%)',640,208);
    const letters=$$('.folio-glyphs i',film);
    letters.forEach((glyph,i)=>{
      const j=back?letters.length-1-i:i;
      animate(glyph,[
        {transform:'translate3d('+(dir*46)+'%,'+(dir*109)+'%,0) rotate('+(dir*12)+'deg)',opacity:.24},
        {transform:'translate3d(0,0,0) rotate(0)',opacity:1}
      ],485,122+j*27);
    });
    animate($('.folio-title',film),[{translate:dir*6+'% 0'},{translate:dir*-5+'% 0'}],1150,0,'linear');
    animate($('.folio-imprint',film),[{opacity:0,transform:'translateY(21px)'},{opacity:1,transform:'none'}],340,225);
    pan($('.folio-measure',film),0,0,1.38,620,103);
    pending=requestAnimationFrame(()=>{
      pending=0;
      // Each section assembles behind the moving gate. Keep transforms off
      // elements that establish a sticky or fixed containing block.
      const groups={
        work:['.cinema-head','.cinema-caption','.cinema-play','.cinema-deck'],
        study:['.section-top','.study-heading','.study-grid'],
        profile:['.section-top','.history'],
        contact:['.section-top','footer'],
        home:['.hero-copy','.hero-bottom']
      };
      groups[id].forEach((selector,i)=>{
        const el=$(selector,target);
        if(!el||el.hidden)return;
        animate(el,[{translate:'0 '+(dir*(36+17*i))+'px',opacity:.35},{translate:'0 0',opacity:1}],513,wait+29*i-85);
      });
    });
    const end=animate(plate,[{visibility:'visible'},{visibility:'hidden'}],1,wait+duration);
    end.onfinish=()=>{if(plate.isConnected)done()};
    return ()=>{
      if(pending)cancelAnimationFrame(pending);
      jobs.forEach(job=>job.cancel());plate.remove();
    };
  }
  return {play};
})();

// Roll the navigation letters on their individual baselines, keeping the
// readable label, focus order and hit area unchanged.
(()=>{
  const { $, $$, fine, reduced,clamp }=Site;
  for(const a of $$('.desktop-links a,.jump>span:last-child,.hero-actions .underlink')){
    const text=Array.from(a.childNodes).find(n=>n.nodeType===3&&n.textContent.trim());
    if(!text)continue;
    const face=document.createElement('span');
    face.className='nav-type';
    const label=text.textContent.trim();
    const link=a.closest('a');
    link.setAttribute('aria-label',label);
    face.setAttribute('aria-hidden','true');
    Array.from(label).forEach((letter,i)=>{
      const type=document.createElement('i');
      type.textContent=letter;type.dataset.letter=letter;type.style.setProperty('--n',i);face.append(type);
    });
    text.replaceWith(face);
  }
  const cta=$('.jump'), coin=$('.jump-icon',cta);
  cta.addEventListener('pointermove',e=>{
    if(!fine.matches||reduced.matches)return;
    const b=cta.getBoundingClientRect(),dx=e.clientX-b.left;
    coin.style.translate=clamp((dx-20)*.18,-8,9)+'px '+clamp((e.clientY-b.top-b.height/2)*.48,-8,8)+'px';
  });
  cta.addEventListener('pointerleave',()=>coin.style.removeProperty('translate'));
  const name=$('.hero h1'),chars=$$('span',name);
  let previous=-1;
  name.addEventListener('pointermove',e=>{
    if(reduced.matches||!fine.matches||!chars.includes(e.target))return;
    const i=chars.indexOf(e.target);
    if(previous===i)return;
    previous=i;
    const letter=chars[i];
    const color=$('.hero').classList.contains('ink-mode')?'#163dda':'#83abff';
    letter.getAnimations().forEach(a=>{if(a.id==='ink-hit')a.cancel()});
    letter.animate([{translate:'0 0'},{translate:'0 -.075em',color,offset:.29},{translate:'0 0'}],
      {id:'ink-hit',duration:630,easing:'cubic-bezier(.25,.8,.19,1)'});
  });
  name.addEventListener('pointerleave',()=>{previous=-1;});
})();
