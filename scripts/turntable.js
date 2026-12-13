'use strict';

// A private studio model, built from a closed space curve. Both panes sample the
// same camera, surface and clock. Only B receives the selected defect.
function turntable(container) {
  const { $, $$, cue, icon, reduced } = Site;
  const items=[
    ['杂色','看银色表面的暗部。右侧多出跳动的彩点，位置不随物体一起移动。'],
    ['帧率异常','看轮廓的位移。左侧逐帧旋转，右侧每 6 帧才换一次画面，转动时有明显停顿。'],
    ['模糊','看边缘和表面的细纹。右侧轮廓变软，原本分开的线条连成了一片。']
  ];
  const count=240, fps=30;
  container.innerHTML=`
    <div class="figure-top">
      <h3>看得见的画面缺陷</h3>
      <div role="group" class="figure-options" aria-label="选择右侧画面缺陷">
        ${items.map(([title],i)=>'<button type="button" aria-pressed="'+(i===0)+'">'+title+'</button>').join('')}
      </div>
    </div>
    <div class="turn-pair" role="img" aria-label="同一个银色三叶结，左侧为原始渲染，右侧为缺陷模拟">
      <div class="turn-pane">
        <canvas aria-hidden="true"></canvas>
        <span><b>A</b> 原始</span><output aria-live="off"></output>
      </div>
      <div class="turn-pane copy">
        <canvas aria-hidden="true"></canvas>
        <span><b>B</b> 模拟</span><output aria-live="off"></output>
      </div>
    </div>
    <div class="turn-controls">
      <button type="button" class="turn-play">${icon('play')}${icon('pause')}</button>
      <input type="range" min="0" step="1" max="${count-1}" value="0" aria-label="选择三维模拟帧">
      <button type="button" class="turn-step" aria-label="模拟前进一帧" title="前进一帧">${icon('next')}</button>
    </div>
    <p class="turn-note" aria-live="polite"></p>
    <p class="turn-source">本站三维模拟 · 非项目样本或模型输出</p>`;
  const options=$$('.figure-options button',container);
  const [a,b]=$$('canvas',container);
  const labels=$$('output',container);
  const pair=$('.turn-pair',container);
  const play=$('.turn-play',container), slider=$('input',container);
  const note=$('.turn-note',container);
  const source=document.createElement('canvas');
  const bufferA=a.getContext('2d'), bufferB=b.getContext('2d');
  const speckle=document.createElement('canvas');
  const grain=speckle.getContext('2d');
  let mode=0, frame=0, held=-1, shown=false, playing=false, clock=0;
  let render, off=false, someMotion=false, start=0;
  function stepLabel(n) { return 'F '+String(n+1).padStart(3,'0'); }
  function draw(n,force=false) {
    // Keyboard focus can scroll the controls into view and step the frame
    // before the visibility callback creates the renderer.
    if (!render) {frame=n;return;}
    if (n===frame && !force) return;
    const heldFrame=mode===1 ? n-(n%6) : n;
    const size=a.width;
    const animate=k=>render.paint(2*Math.PI*k/count);
    function copy(ctx) {
      ctx.clearRect(0,0,size,size);
      ctx.drawImage(render.canvas,0,0);
    }
    // A scrub can jump to an arbitrary point in a held block.
    if (n!==heldFrame && heldFrame!==held) {
      animate(heldFrame);
      copy(bufferB);
    }
    animate(n);
    copy(bufferA);
    if (n===heldFrame) copy(bufferB);
    if (mode===0) {
      bufferB.globalCompositeOperation='source-atop';
      bufferB.imageSmoothingEnabled=false;
      const x=(n*11)%61, y=(n*17)%59;
      bufferB.drawImage(speckle,x,y,196,196,0,0,size,size);
      bufferB.globalCompositeOperation='source-over';
    }
    held=heldFrame;
    frame=n;
    labels[0].textContent=stepLabel(n);
    labels[1].textContent=stepLabel(heldFrame);
    slider.value=n;
    slider.style.setProperty('--turn',100*n/(count-1)+'%');
    slider.setAttribute('aria-valuetext','左侧第 '+(n+1)+' 帧，右侧第 '+(heldFrame+1)+' 帧');
  }
  function sizeModel() {
    if(!shown || off) return;
    const w=a.getBoundingClientRect().width;
    if (!w) return;
    const size=Math.min(800,Math.ceil(w*Math.min(2,devicePixelRatio||1)/2)*2);
    if (!render) {
      const pixels=grain.createImageData(256,256);
      speckle.width=speckle.height=256;
      // Seeded chroma noise makes a paused frame reproducible.
      let seed=4521;
      const random=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
      const colors=[[255,7,112],[22,255,153],[38,57,255],[255,152,2],[0,205,255]];
      for (let i=0;i<pixels.data.length;i+=4) {
        if (random()>.31) continue;
        const color=colors[Math.floor(random()*colors.length)];
        pixels.data.set([...color,52+random()*144],i);
      }
      grain.putImageData(pixels,0,0);
      render=createSculpture(source,()=>{
        if (off) return;
        render=wireSculpture();
        render.canvas.width=render.canvas.height=a.width;
        held=-1;
        draw(frame,true);
      });
    } else if (a.width===size) return;
    for (const target of [a,b,render.canvas]) target.width=target.height=size;
    held=-1;
    draw(frame,true);
  }
  function loop(time) {
    if(off || !playing || !shown || document.hidden) return;
    const n=Math.max(0,Math.floor((time-start)*fps/1000))%count;
    draw(n);
    clock=requestAnimationFrame(loop);
  }
  function sync() {
    cancelAnimationFrame(clock);
    const action=playing?'暂停':'播放';
    play.title=action;
    play.setAttribute('aria-label',action+'三维模拟');
    play.classList.toggle('playing',playing);
    if(!shown || off || document.hidden) return;
    sizeModel();
    if (playing) {
      start=performance.now()-frame*1000/fps;
      clock=requestAnimationFrame(loop);
    }
  }
  function choose(i) {
    mode=i;
    options.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===i)));
    pair.classList.toggle('soft',mode===2);
    note.textContent=items[mode][1];
    held=-1;
    draw(frame,true);
  }
  function seek(n) {
    playing=false;
    someMotion=true;
    sync();
    draw(n,true);
  }
  slider.addEventListener('input',()=>seek(slider.valueAsNumber));
  slider.addEventListener('pointerdown',()=>seek(frame));
  play.addEventListener('click',()=>{
    someMotion=true;
    playing=!playing;
    sync();
    cue('step');
  });
  $('.turn-step',container).addEventListener('click',()=>{
    seek((frame+1)%count);
    cue('step');
  });
  options.forEach((button,i)=>button.addEventListener('click',()=>{
    if(mode===i) return;
    choose(i);
    cue('select',i);
  }));
  const observer=new IntersectionObserver(entries=>{
    if (off) return;
    // On a direct project link Firefox can report hidden and visible
    // in one batch as the dialog opens. Only the final state is current.
    shown=entries.at(-1).isIntersecting;
    if (!someMotion && shown) {
      playing=!reduced.matches;
      someMotion=true;
    }
    sync();
  },{threshold:0});
  const onPref=()=>{ if(reduced.matches){playing=false;sync();} };
  const resize=new ResizeObserver(sizeModel);
  resize.observe(a);
  observer.observe(pair);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',onPref);
  choose(0);
  sync();
  return ()=>{
    off=true;
    cancelAnimationFrame(clock);
    observer.disconnect();
    resize.disconnect();
    reduced.removeEventListener('change',onPref);
    document.removeEventListener('visibilitychange',sync);
    render?.destroy?.();
  };
}

function knotPoint(t) {
  return [
    Math.sin(t)+2*Math.sin(2*t),
    Math.cos(t)-2*Math.cos(2*t),
    -Math.sin(3*t)
  ];
}

function knotFrame(t) {
  const x=Math.cos(t)+4*Math.cos(2*t);
  const y=-Math.sin(t)+4*Math.sin(2*t);
  const z=-3*Math.cos(3*t);
  const h=Math.hypot(x,y), d=Math.hypot(x,y,z);
  return [[y/h,-x/h,0],[x*z/h/d,y*z/h/d,-h/d]];
}

function knotMatrix(angle) {
  const q=.32+.31*Math.sin(angle*2);
  const p=.21+angle;
  const r=.17+.36*Math.sin(angle);
  const a=Math.cos(p),b=Math.sin(p),c=Math.cos(q),d=Math.sin(q),e=Math.cos(r),f=Math.sin(r);
  // Column-major product of the tumble, tilt and roll rotations.
  return new Float32Array([
    e*a-f*d*b,f*a+e*d*b,-c*b,
    -f*c,e*c,d,
    e*b+f*d*a,f*b-e*d*a,c*a
  ]);
}

// A satin, fluted tube with enamel grooves. The small number of radiance
// samples used for ambient occlusion is computed once in object space.
function knotGeometry() {
  const turns=240, sides=64, tau=Math.PI*2;
  const data=new Float32Array((turns+1)*(sides+1)*9);
  const index=new Uint16Array(turns*sides*6);
  const samples=Array.from({length:36},(_,i)=>knotPoint(i/36*tau));
  let k=0, m=0;
  for (let i=0;i<=turns;i++) {
    const t=i/turns*tau;
    const [x,y,z]=knotPoint(t);
    const [a,b]=knotFrame(t);
    const twist=.95*Math.sin(3*t)+t;
    const u=Math.cos(twist), v=Math.sin(twist);
    const rx=.67, ry=.45;
    for (let j=0;j<=sides;j++) {
      const phi=j/sides*tau;
      const c=Math.cos(phi), s=Math.sin(phi);
      const r1=rx*c*u-ry*s*v, r2=rx*c*v+ry*s*u;
      const n1=c/rx*u-s/ry*v, n2=c/rx*v+s/ry*u;
      const px=x+r1*a[0]+r2*b[0], py=y+r1*a[1]+r2*b[1], pz=z+r2*b[2];
      const length=Math.hypot(n1,n2);
      const nx=(n1*a[0]+n2*b[0])/length,ny=(n1*a[1]+n2*b[1])/length,nz=n2*b[2]/length;
      let blocked=0;
      for(let l=0;l<samples.length;l++) {
        const point=samples[l];
        const dx=point[0]-px,dy=point[1]-py,dz=point[2]-pz;
        const h2=dx*dx+dy*dy+dz*dz;
        blocked+=Math.max(0,dx*nx+dy*ny+dz*nz)/(h2*h2+.2);
      }
      data[k++]=px;data[k++]=py;data[k++]=pz;
      data[k++]=nx;data[k++]=ny;data[k++]=nz;
      data[k++]=t;data[k++]=phi;data[k++]=Math.exp(-.57*blocked);
      if (i===turns || j===sides) continue;
      const h=i*(sides+1)+j;
      index[m++]=h;index[m++]=h+1;index[m++]=h+sides+1;
      index[m++]=h+1;index[m++]=h+sides+2;index[m++]=h+sides+1;
    }
  }
  // Correct the cross-section normals for the ellipse's twist. This keeps
  // grazing reflections continuous as the knot rolls under the strip lights.
  const row=9*(sides+1);
  for (let i=0;i<=turns;i++) {
    for (let j=0;j<=sides;j++) {
      const p=i*row+j*9;
      const a=((i+turns-1)%turns)*row+j*9, b=((i+1)%turns)*row+j*9;
      const c=i*row+((j+sides-1)%sides)*9, d=i*row+((j+1)%sides)*9;
      const ux=data[b]-data[a],uy=data[b+1]-data[a+1],uz=data[b+2]-data[a+2];
      const vx=data[d]-data[c],vy=data[d+1]-data[c+1],vz=data[d+2]-data[c+2];
      const x=vy*uz-vz*uy,y=vz*ux-vx*uz,z=vx*uy-vy*ux;
      const length=Math.hypot(x,y,z);
      data[p+3]=x/length;data[p+4]=y/length;data[p+5]=z/length;
    }
  }
  return {data,index};
}

function createSculpture(canvas,onLoss) {
  const gl=canvas.getContext('webgl2',{alpha:true,depth:true,antialias:true,powerPreference:'low-power'});
  if (!gl) return wireSculpture();
  const program=gl.createProgram();
  const shader=(type,code)=>{
    const s=gl.createShader(type);
    gl.shaderSource(s,code);
    gl.compileShader(s);
    gl.attachShader(program,s);
    gl.deleteShader(s);
  };
  shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 coord;
    uniform mat3 camera;
    out vec3 vNormal;
    out vec3 point;
    out vec3 uv;
    void main(){
      point=camera*position;
      point.y+=.13;
      vNormal=camera*normal;
      uv=coord;
      gl_Position=vec4(point.xy*.254,-point.z*.183,1.-point.z*.032);
    }`);
  shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 vNormal;
    in vec3 point;
    in vec3 uv;
    out vec4 color;
    float strip(float x,float edge,float size) {
      return smoothstep(edge-size,edge,x)-smoothstep(edge,edge+size,x);
    }
    void main() {
      vec3 n=normalize(vNormal);
      vec3 eye=normalize(vec3(0.,0.,31.25)-point);
      vec3 key=normalize(vec3(-.72,.85,.76));
      // Thin parallel ridges become a good sharpness target even at rest.
      float grooves=uv.y*28.;
      float visible=1.-smoothstep(1.5,4.,fwidth(grooves));
      vec3 tangent=normalize(dFdx(point)*dFdy(uv.y)-dFdy(point)*dFdx(uv.y));
      vec3 rib=normalize(cross(n,tangent));
      n=normalize(n+rib*.054*sin(grooves)*visible);
      vec3 refl=reflect(-eye,n);
      float ndv=clamp(dot(n,eye),0.,1.);
      float fresnel=pow(1.-ndv,3.);
      float noL=clamp(dot(n,key)*.63+.43,0.,1.);
      float sky=smoothstep(-.27,.38,refl.y+.15*refl.x);
      float fill=strip(refl.x,-.63,.26)+strip(refl.x,.56,.08);
      float top=strip(refl.y,.66,.21);
      float room=.10+.23*sky+.28*fill+.35*top;
      float sheen=.59*pow(max(dot(refl,key),0.),12.)+.8*pow(max(dot(refl,key),0.),64.);
      vec3 silver=vec3(.99,.98,.947)*(noL*.39+room+sheen);
      silver+=vec3(.21,.27,.48)*max(0.,-refl.y)*.35;
      float dist=abs(sin(uv.y+.18));
      float s=fwidth(dist)*.5+.004;
      float enamel=1.-smoothstep(.089-s,.089+s,dist);
      enamel+=.9*(1.-smoothstep(.017,.017+s,abs(dist-.16)));
      vec3 blue=vec3(.075,.17,.96)*(.27+.68*noL)+vec3(.25*sheen+.11*fill);
      vec3 light=mix(silver,blue,enamel);
      light*=mix(.82,1.,smoothstep(-.95,-.67,cos(grooves))*visible+(1.-visible));
      light*=.16+.84*uv.z;
      light+=vec3(.41,.53,1.)*max(0.,-dot(n,key))*.42;
      light+=mix(vec3(.30,.48,1.),vec3(.9,.96,1.),noL)*fresnel*.82;
      light*=.93+point.z*.039;
      color=vec4(light,1.);
    }`);
  gl.linkProgram(program);
  const release=()=>{
    canvas.removeEventListener('webglcontextlost',onLoss);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    release();
    return wireSculpture();
  }
  canvas.addEventListener('webglcontextlost',onLoss,{once:true});
  gl.useProgram(program);
  const {data,index}=knotGeometry();
  const camera=gl.getUniformLocation(program,'camera');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  for(let i=0;i<3;i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,12*i);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  return {
    canvas,destroy:release,
    paint(angle) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(camera,false,knotMatrix(angle));
      gl.drawElements(gl.TRIANGLES,index.length,gl.UNSIGNED_SHORT,0);
    }
  };
}

// A sectional drawing of the same physical curve for software-only browsers.
function wireSculpture() {
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  const rings=Array.from({length:156},(_,i)=>{
    const t=Math.PI*2*i/156;
    const [x,y,z]=knotPoint(t);
    const [a,b]=knotFrame(t);
    const coords=Array.from({length:29},(_,j)=>{
      const s=Math.PI*2*j/28, tw=.95*Math.sin(3*t)+t;
      const u=.67*Math.cos(s), v=.45*Math.sin(s);
      const h=u*Math.cos(tw)-v*Math.sin(tw), k=u*Math.sin(tw)+v*Math.cos(tw);
      return [x+h*a[0]+k*b[0],y+h*a[1]+k*b[1],z+k*b[2]];
    });
    return {coords,x,y,z,i};
  });
  return {canvas,paint(angle){
    const m=knotMatrix(angle);
    const side=canvas.width;
    ctx.setTransform(side/2,0,0,-side/2,side/2,side/2);
    ctx.clearRect(-1,-1,2,2);
    ctx.lineWidth=.0075;
    for(const r of rings) r.d=r.x*m[2]+r.y*m[5]+r.z*m[8];
    rings.sort((a,b)=>a.d-b.d);
    for(const r of rings) {
      ctx.beginPath();
      for(const [x,y,z] of r.coords) {
        const scale=.254/(1-.032*(x*m[2]+y*m[5]+z*m[8]));
        ctx.lineTo((x*m[0]+y*m[3]+z*m[6])*scale,(x*m[1]+y*m[4]+z*m[7]+.13)*scale);
      }
      ctx.closePath();
      ctx.fillStyle='#171922';
      ctx.fill();
      ctx.strokeStyle=r.i%13===0?'#4473ff':'hsl(227,22%,'+(70+r.d*9)+'%)';
      ctx.stroke();
    }
  }};
}
