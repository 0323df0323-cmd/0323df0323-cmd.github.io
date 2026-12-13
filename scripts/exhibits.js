'use strict';
// Original illustrations are distinguished from team metrics and client samples.
function drawExhibit(container,id) {
  const { $, $$, cue, restart } = Site;
  const displays = {
    standards, selection, caption, portrait,
    benchmark: () => turntable(container),
    blind: () => cameraTrial(container)
  };

  function standards() {
    // Six separate contours of Noto Serif SC, weight 465 (see tools/proof-glyph.py).
    const basic='M144 779Q210 745 250 708.5Q290 672 309 637Q328 602 330 574Q332 546 322.5 528.5Q313 511 295.5 509Q278 507 257 524Q251 564 231 609Q211 654 184.5 697Q158 740 131 772ZM39 453H808L862 520Q862 520 871.5 512.5Q881 505 897 493Q913 481 929.5 467Q946 453 960 440Q957 425 933 425H47ZM459 840 572 829Q571 819 562.5 811.5Q554 804 535 801V443H459ZM558 443H635Q635 434 635 425.5Q635 417 635 411V43Q635 29 642.5 24Q650 19 678 19H774Q807 19 830.5 19.5Q854 20 865 21Q875 22 879 25.5Q883 29 886 37Q891 47 896.5 72Q902 97 909 130.5Q916 164 922 201H936L939 30Q957 24 962.5 16Q968 8 968 -4Q968 -21 953 -31.5Q938 -42 895.5 -47Q853 -52 771 -52H663Q621 -52 598 -45Q575 -38 566.5 -21.5Q558 -5 558 25ZM341 444H428Q421 342 399.5 259.5Q378 177 334.5 113.5Q291 50 218.5 2Q146 -46 37 -80L32 -66Q122 -24 180.5 27Q239 78 272.5 139.5Q306 201 321.5 276.5Q337 352 341 444Z';
    const slash='M784 786 896 733Q892 725 882 720.5Q872 716 855 719Q809 657 754.5 599.5Q700 542 648 501L635 512Q658 544 684 589Q710 634 736.5 685Q763 736 784 786Z';
    const plate=([scale,name],i)=>{
      const origin='translate(500 525) scale('+scale+' -'+scale+') translate(-500 -380)';
      return `
        <div class="type-still">
          <small>0${i+1}<span>${name}</span></small>
          <svg viewBox="0 0 1000 1000" aria-hidden="true" fill="none">
            <g stroke="currentColor" class="type-grid">
              <path d="M500 86V967M59 525H941M72 97L928 953M72 953L928 97" stroke-dasharray="7 13"/>
              <path d="M72 141V97H116M884 97H928V141M928 909V953H884M116 953H72V909" stroke-width="5"/>
              <g transform="${origin}">
                <rect x="12" y="-108" width="976" height="976" stroke-dasharray="8 11"/>
                <path d="M0 453H1000M0 0H1000" opacity=".55"/>
              </g>
            </g>
            <g class="type-ink" transform="${origin}">
              <path fill="currentColor" d="${basic}"/>
              <path class="type-slash" d="${slash}"/>
              ${i===1?`
                <path class="missing-stroke" d="${slash}"/>
                <g class="focus-stroke">
                  <circle cx="758" cy="659" r="240" />
                  <path d="M758 884V943M982 659H1042M758 375V434M474 659H534" />
                </g>`:''}
            </g>
          </svg>
        </div>`;
    };
    container.innerHTML=`
      <div class="figure-top">
        <h3>“光”字少了哪一笔？</h3>
        <div role="group" class="figure-options" aria-label="对照修正前后字形">
          <button type="button" aria-pressed="true">问题帧</button>
          <button type="button" aria-pressed="false">同题复测</button>
        </div>
      </div>
      <div class="lettering" role="img" aria-label="三个逐渐放大的光字，原样例中间一帧缺少右上短撇，复测示意中该笔画恢复">
        ${[[.5,'起幅'],[.664,'中间帧'],[.84,'落幅']].map(plate).join('')}
      </div>
      <div class="type-notes">
        <p class="type-record" aria-live="polite"></p>
        <p class="type-credit">本站字形示意 · 非项目样本</p>
      </div>`;
    const options=$$('.figure-options button',container);
    const record=$('.type-record',container);
    function show(i) {
      options.forEach((option,j)=>option.setAttribute('aria-pressed',String(i===j)));
      container.classList.toggle('corrected',!!i);
      record.textContent=i?
        '保持文字和放大方式一致，再看中间帧。右上的短撇重新出现。完整复测还要逐帧检查，确认这笔在整段里都稳定。':
        '放大过程中，右上方的短撇在中间帧消失，落幅时又恢复了。如果只看首尾，这处字形错误就会漏掉。';
    }
    options.forEach((b,i)=>b.addEventListener('click',()=>{
      if(b.getAttribute('aria-pressed')==='true') return;
      show(i);
      restart(record);
      cue('select',i);
    }));
    show(0);
  }

  // Counts are independent margins. Changing a dimension completely rebuilds
  // the plot, so positions cannot imply an unverified record-level join.
  function selection() {
    const all=565, high=441, best=238;
    const groups=[
      {
        key:'质量等级',
        note:'优质和极优质合计 441 条，占通过记录的 78.1%。',
        rows:[['极优质',best],['优质',high-best],['好',all-high]]
      },
      {
        key:'素材来源',
        note:'411 条电影高光片段来自 34 部影视作品，另有 154 条高美感视频。',
        rows:[['电影高光片段',411],['合成视频',112],['实拍视频',32],['AI 生成视频',10]]
      },
      {
        key:'单片分级',
        film:'《银翼杀手2049》',
        note:'《银翼杀手2049》有 39 条通过记录。同一部作品的片段，分布在三个等级。',
        rows:[['极优质',6],['优质',22],['好',11]]
      }
    ];
    container.innerHTML=`
      <div class="figure-top">
        <h3>团队通过记录分布</h3>
        <div role="group" class="figure-options" aria-label="按维度查看分布">
          ${groups.map((g,n)=>'<button type="button" aria-pressed="'+(n===0)+'">'+g.key+'</button>').join('')}
        </div>
      </div>
      <div class="count-figure">
        <div class="count-plot">
          <svg viewBox="0 0 476 238" aria-hidden="true" fill="none"></svg>
          <div class="plot-key mono"><span>1 点 = 1 条</span><span>565 / 565</span></div>
        </div>
        <div class="count-legend"></div>
      </div>
      <div class="plot-note" aria-live="polite"></div>`;
    const matrix=$('svg',container), legend=$('.count-legend',container);
    const note=$('.plot-note',container);
    const totalLabel=$('.plot-key span:last-child',container);
    const unit=$('.plot-key span:first-child',container);
    const options=$$('.figure-options button',container);
    let current=0;
    // This is a contact sheet of counts, grouped by quality. It does not
    // reconstruct the order or any of the frames of the referenced movie.
    function strip(rows) {
      const bands=[12,74,184];
      return '<text class="film-caption" x="472" y="37">BLADE RUNNER 2049</text>'+
        rows.map(([,count],band)=>{
          const cells=[],holes=[];
          for(let n=0;n<count;n++) {
            const x=2+n%11*43,y=bands[band]+Math.floor(n/11)*48;
            cells.push('<rect width="39" height="35" rx="1" x="'+x+'" y="'+(y+2)+'"/>');
            holes.push('M'+(x+3)+' '+(y+6)+'h33m-33 27h33');
          }
          return '<g class="kind-'+band+'">'+cells.join('')+'<path class="perfs" d="'+holes.join('')+'"/></g>';
        }).join('');
    }
    function plot(i) {
      current=i;
      const group=groups[i];
      const total=group.rows.reduce((sum,[,count])=>sum+count,0);
      const film=!!group.film;
      container.classList.toggle('single-film',film);
      unit.textContent=film?'1 格 = 1 条':'1 点 = 1 条';
      options.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
      let p=0;
      matrix.innerHTML=film?strip(group.rows):group.rows.map(([,count],j)=>{
        const d=[];
        for (let k=0;k<count;k++,p++) {
          d.push('M'+(7+(p%34)*14)+' '+(7+Math.floor(p/34)*14)+'h.01');
        }
        return '<path class="kind-'+j+'" d="'+d.join('')+'"/>';
      }).join('');
      legend.innerHTML=group.rows.map(([title,count],j)=>
        '<button type="button" class="kind-'+j+'" aria-pressed="false"><i></i><span>'+title+'</span><b>'+count+'</b></button>'
      ).join('');
      const paths=$$(film?'g':'path',matrix);
      const rows=$$('button',legend);
      let locked=-1;
      function highlight(n) {
        paths.forEach((path,j)=>path.classList.toggle('subdued',n!==-1&&j!==n));
        rows.forEach((row,j)=>{
          row.classList.toggle('muted',n!==-1&&j!==n);
          row.setAttribute('aria-pressed',String(locked===j));
        });
        if(n===-1) {
          note.textContent=group.note;
          totalLabel.textContent=total+' / '+total;
          return;
        }
        const [key,count]=group.rows[n];
        const scope=film?group.film+'中，“'+key+'”占该片通过记录的 ':key+'占通过记录的 ';
        note.textContent=scope+(count/total*100).toFixed(1)+'%（'+count+' ÷ '+total+'）。';
        totalLabel.textContent=count+' / '+total;
      }
      rows.forEach((b,n)=>{
        b.addEventListener('click',()=>{
          locked=locked===n?-1:n;
          highlight(locked);
          cue('step',n);
        });
        b.addEventListener('pointerenter',e=>{ if(Site.fine.matches && e.pointerType==='mouse' && locked===-1) highlight(n); });
        b.addEventListener('pointerleave',()=>highlight(locked));
        b.addEventListener('focus',()=>{if(b.matches(':focus-visible')) highlight(n);});
        b.addEventListener('blur',()=>highlight(locked));
      });
      highlight(-1);
      restart(matrix,'plotted');
    }
    options.forEach((button,i)=>button.addEventListener('click',()=>{
      if(current===i) return;
      plot(i);
      cue('select',i);
    }));
    plot(0);
  }
  function portrait() {
    const areas=[
      {
        label:'眼中高光',center:[296,264],
        see:'虹膜上能看见窗格的倒影，睫毛的轮廓清晰。',
        test:'从闭眼前看到重新睁眼，核对眼睑有没有跳动，高光有没有随遮挡消失、再出现。'
      },
      {
        label:'肤质光影',center:[504,417],
        see:'光带斜穿鼻梁。交界处亮度变化很大，眼下的细纹仍清晰可见。',
        test:'跟住同一处皮肤，看细纹是随着光线变淡，还是在光照没变时突然被抹平。'
      },
      {
        label:'发丝遮挡',center:[1174,561],
        see:'几缕发丝从暗处伸进光带，压在明亮的脸颊前。',
        test:'人物转头时，沿发丝查看它与脸颊的前后关系，区分正常遮挡和无故断裂。'
      }
    ];
    const zoom=[492,328];
    container.innerHTML=`
      <div class="figure-top">
        <h3>一帧能判断什么？</h3>
        <div role="group" class="figure-options" aria-label="切换观察部位">
          ${areas.map(({label})=>'<button type="button">'+label+'</button>').join('')}
        </div>
      </div>
      <div class="detail-lens">
        <div class="lens-photo" role="img">
          <img src="${Site.asset('assets/art/iris.webp')}" width="1536" height="1024" alt="">
          <i aria-hidden="true"></i>
          <div class="lens-map" aria-hidden="true"><span></span></div>
        </div>
        <div class="lens-notes" aria-live="polite">
          <div><h4>这一帧能看到</h4><p></p></div>
          <div><h4>回到视频再核对</h4><p></p></div>
        </div>
      </div>
      <p class="turn-source">观察方法示例 · 局部取自本页 AI 概念配图。</p>`;
    const options=$$('.figure-options button',container);
    const photo=$('.lens-photo',container);
    const notes=$('.lens-notes',container);
    const [single,sequence]=$$('p',notes);
    const map=$('.lens-map span',container);
    const crop=$('img',photo);
    const scale=1536/zoom[0];
    crop.style.width=100*scale+'%';
    map.style.width=100/scale+'%';
    map.style.height=100/scale+'%';
    function position(i) {
      const item=areas[i];
      options.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      const x=(item.center[0]-zoom[0]/2)/15.36;
      const y=(item.center[1]-zoom[1]/2)/10.24;
      photo.setAttribute('aria-label',item.label+'局部。'+item.see);
      crop.style.transform='translate3d('+(-x)+'%,'+(-y)+'%,0)';
      map.style.transform='translate3d('+(scale*x)+'%,'+(scale*y)+'%,0)';
      single.textContent=item.see;
      sequence.textContent=item.test;
    }
    options.forEach((b,i)=>b.addEventListener('click',()=>{
      if (b.getAttribute('aria-pressed')==='true') return;
      position(i);
      restart(notes);
      cue('select',i);
    }));
    position(0);
  }

  // A personal example on a frame from the supplied film, never a Vidu sample.
  function caption() {
    const parts=[
      {
        title:'主体位置', text:'左侧近景中，一名穿深色长袍的人低着头，白色羽翼垂在身后。',
        box:'M83 143H266V328H83Z', pin:[140,80], stem:'M140 80V123L160 143'
      },
      {
        title:'空间关系', text:'一排白袍人从画面中部延伸到右侧，远端的身影比近处小了一截。',
        box:'M506 194L890 241V296L506 313Z', pin:[614,107], stem:'M614 107V180L641 210'
      },
      {
        title:'光影细节', text:'右侧窗边最亮。白袍人的倒影在地面上拉长，一直延伸到画面底部。',
        box:'M324 323L819 304V397H324Z', pin:[899,344], stem:'M899 344H819'
      }
    ];
    container.innerHTML=`
      <div class="figure-top">
        <h3>同一帧，两种写法</h3>
        <div role="group" class="figure-options" aria-label="选择描述方式">
          <button type="button" aria-pressed="false">笼统印象</button>
          <button type="button" aria-pressed="true">具体描述</button>
        </div>
      </div>
      <div class="caption-stage">
        <img src="${Site.asset('assets/reel/hall.webp')}" width="1920" height="820" alt="一座高大厅堂的低角度远景，左侧是近处的深色身影，右侧白袍人和倒影依次排开">
        <div class="caption-marks">
          <svg viewBox="0 0 960 410" aria-hidden="true" fill="none">
            ${parts.map(({box,stem})=>`
              <g opacity="0">
                <path fill="#07112e" fill-opacity=".42" fill-rule="evenodd" d="M0 0H960V410H0Z ${box}"/>
                <path class="trace" pathLength="1" d="${box}"/>
                <path class="leader" d="${stem}"/>
              </g>`).join('')}
          </svg>
          ${parts.map(({title,pin},i)=>`<button type="button" tabindex="-1" style="left:${pin[0]/9.6}%;top:${pin[1]/4.1}%" aria-label="0${i+1} 标出${title}"><span>0${i+1}</span></button>`).join('')}
        </div>
      </div>
      <div class="caption-details" role="group" aria-label="点选描述查看对应区域">
        ${parts.map(({title,text},i)=>`
          <button type="button">
            <strong><span>0${i+1}</span>${title}</strong>
            <span>${text}</span>
          </button>`).join('')}
      </div>
      <div class="caption-short" hidden><p>“大殿气势恢宏，画面很有层次感。”</p><span>这句话没有说清楚，哪些细节让人看出远近。</span></div>
      <p class="caption-credit">本站标注练习 <span>00:37:15</span><i>画面选自《明日方舟》六周年庆典 PV</i></p>`;
    const options=$$('.figure-options button',container);
    const overlay=$('.caption-marks',container);
    const long=$('.caption-details',container);
    const short=$('.caption-short',container);
    const text=$$('button',long);
    const pins=$$('button',overlay);
    const strokes=$$('g',overlay);
    let active=-1;
    function select(i) {
      if (active===i) return;
      active=i;
      text.forEach((item,j)=>{
        const state=String(i===j);
        item.setAttribute('aria-pressed',state);
        pins[j].setAttribute('aria-pressed',state);
        strokes[j].classList.toggle('active',i===j);
      });
    }
    for (const set of [pins,text]) {
      set.forEach((item,i)=>{
        item.addEventListener('click',()=>{ select(i);cue('step',i); });
        item.addEventListener('pointerenter',e=>{
          if (e.pointerType==='mouse' && Site.fine.matches) select(i);
        });
        item.addEventListener('focus',()=>{if(item.matches(':focus-visible'))select(i);});
      });
    }
    options.forEach((btn,i)=>btn.addEventListener('click',()=>{
      if(btn.getAttribute('aria-pressed')==='true') return;
      options.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      overlay.hidden=long.hidden=!i;
      short.hidden=!!i;
      restart(i ? long : short);
      cue('select',i);
    }));
    select(0);
  }
  if (!displays[id]) return;
  container.hidden=false;
  container.classList.add('ex-'+id);
  return displays[id]();
}
