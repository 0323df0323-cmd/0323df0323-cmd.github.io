'use strict';

// A miniature folded bird, seen from varying angles. The two wing joints
// follow different parts of the stroke. All distances use the photo's units.
function createPaperFlight(stage,random) {
  const {clamp,reduced}=Site;
  const paper=document.createElement('canvas');
  paper.className='fold-field';
  paper.setAttribute('aria-hidden','true');
  stage.append(paper);
  const c=paper.getContext('2d',{alpha:true});
  const tau=Math.PI*2;
  const {cos,sin}=Math;
  const ink=['#062385','#0834ea','#517bf6','#214dfe','#0827b7'];
  const silver=['#7791bf','#e0eaff','#ffffff','#b7cafa','#849ccd'];
  const wings=[
    [582,178],[607,147],[660,104],[721,68],[786,43],[854,31],[921,26],[985,34],
    [1046,49],[1104,80],[1150,102],[1191,138],[1236,189],[1263,245],[1297,312],[1315,376]
  ];
  const origins=[];
  for(const [i,[x,y]] of wings.entries()) {
    for(const t of [.54+random()*.26, .9+random()*.11]) {
      origins.push({x:535+(x-535)*t+40*sin(t*Math.PI),y:556+(y-556)*t, rank:i, last:-2000});
    }
  }
  for(const [x,y] of [[394,666],[501,695],[553,567],[648,604],[673,731],[759,824],[856,840],[1004,904]]) {
    origins.push({x,y,rank:0,last:-2000});
  }
  let w=0,h=0,dpr=1,flock=[],lastEdge,lastPoint,initial=true,dirty=false,bar=0;
  let probeTime=0;
  function resize(width,height,ratio){
    w=width;h=height;dpr=ratio;
    bar=document.querySelector('.site-nav').offsetHeight;
    if(!c)return;
    // Allocate only while this kind of motion is enabled.
    paper.width=reduced.matches?1:Math.round(w*dpr);
    paper.height=reduced.matches?1:Math.round(h*dpr);
    c.setTransform(dpr,0,0,dpr,0,0);
    flock.length=0;dirty=false;lastEdge=lastPoint=null;
  }
  function release(t,o,kind) {
    const near=kind===2;
    const intro=kind===1;
    const z=random(), top=o.y<260;
    const i=o.rank;
    const sweeping=i>7;
    const scale=(near?10+z*13:10+z*z*39)*(w<640?1.32:1);
    const dx=(sweeping?1:-1)*(near?105+random()*132:146+random()*430);
    const dy=near?-154:top?(-40-random()*245):(-178-random()*457);
    flock.push({
      t:t+(intro?250+i*19+random()*140:0),
      duration:near?840+random()*160:(intro?1240:1030)+random()*521,
      x:o.x,y:o.y,dx,dy,kind,
      bend:(random()-.68)*(near?116:370), bow:(random()-.55)*(near?54:194),
      scale,depth:1+z*.54,bank:random()*.96+.32,phase:tau*random(),
      turns:2.4+random()*1.4,fade:.66+z*.34,
      light:!near&&random()<.38
    });
    if(flock.length>57)flock.shift();
  }
  function foldedBird(x,y,angle,size,phase,roll,pal) {
    const sb=sin(roll),cb=cos(roll);
    c.translate(x,y);
    c.rotate(angle);
    function project(axial,lateral,up) {
      const depth=lateral*sb+up*cb;
      const k=size/(1-depth*.24);
      return [axial*k,(lateral*cb-up*sb)*k];
    }
    function face(color,a,b,d,e) {
      c.fillStyle=pal[color];
      c.beginPath();c.moveTo(a[0],a[1]);
      c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);
      if(e)c.lineTo(e[0],e[1]);
      c.closePath();c.fill();
    }
    const stroke=sin(phase)*.87+.28;
    const flex=sin(phase-.91)*1.02+.08;
    const chest=project(.16,0,.06),rump=project(-.28,0,.03);
    const spine=project(-.06,0,.09);
    const wing=side=>{
      const wristY=side*.48*cos(stroke),wristZ=.48*sin(stroke);
      const elbow=project(-.3,wristY*.8,wristZ*.82-.04);
      const wrist=project(.12,wristY,wristZ);
      const tip=project(-.42-.18*cos(phase),wristY+side*.57*cos(flex),wristZ+.57*sin(flex));
      face(side===-1?3:1,chest,wrist,elbow,rump);
      face(side===-1?1:2,spine,wrist,tip);
      face(side===-1?4:3,elbow,spine,tip);
    };
    wing(-1);
    face(3,rump,project(-.68,-.14,.06),project(-.6,0,.1),spine);
    face(2,rump,project(-.66,.16,.06),project(-.6,0,.1),spine);
    const nose=project(.46,0,.04),chin=project(.22,0,-.037);
    face(1,nose,project(.23,0,.135),spine,rump);
    face(4,rump,spine,nose,chin);
    wing(1);
  }
  function update(time,u,ox,oy,s,lens,scroll,edge,slope){
    if(!c||!s||reduced.matches){initial=false;return;}
    const local=(edge-ox-slope*oy)/s;
    if(initial) {
      initial=false;
      if(scroll<.04&&u===0&&(!location.hash||location.hash==='#home')){
        for(let i=0;i<30;i+=2)release(time,origins[i],1);
      }
    }
    if(lastEdge!=null && Math.abs(local-lastEdge)>.01 && scroll<.64){
      for(const o of origins){
        const mark=o.x+slope*o.y;
        if((local<mark)!==(lastEdge<mark) && time-o.last>320){
          o.last=time;
          release(time,o,0);
        }
      }
    }
    lastEdge=local;
    if(lens){
      const x=(lens.x-ox)/s,y=(lens.y-oy)/s;
      if(lastPoint && time-probeTime>96 && Math.hypot(x-lastPoint.x,y-lastPoint.y)>82){
        release(time,{x,y,rank:x<764?1:9},2);
        probeTime=time;lastPoint={x,y};
      }
      if(!lastPoint)lastPoint={x,y};
    } else lastPoint=null;
    if(dirty)c.clearRect(0,0,w,h);
    dirty=false;
    if(!flock.length)return;
    for(let i=flock.length-1;i>=0;--i){
      const f=flock[i], a=(time-f.t)/f.duration;
      if(a>=1){flock.splice(i,1);continue;}
      if(a<0)continue;
      const tr=a*(1.19-.19*a);
      const wave=tr*(1-tr);
      const x=ox+s*(f.x+f.dx*tr+f.bow*wave);
      const y=oy+s*(f.y+f.dy*tr+f.bend*wave);
      const available=clamp((y-scroll*h-bar*.8)/Math.max(43,s*90))*
        (w>760?clamp((x/w-.34)*13):clamp((oy+s*1070-y)/56));
      const alpha=available*clamp(a*9)*clamp((1-a)*2.8)*f.fade;
      if(alpha<.015||x<-50||x>w+50||y<0||y>h+50)continue;
      const phi=Math.atan2(f.dy+f.bend*(1-2*tr),f.dx+f.bow*(1-2*tr));
      const phase=f.phase+tau*f.turns*(a-.18*a*a);
      const roll=f.bank+.48*sin(tau*a+f.phase);
      const size=s*f.scale*clamp(.24+tr*4)*f.depth/(1.12-.42*tr);
      const blue=x+slope*y>edge;
      const palette=blue?ink:silver;
      dirty=true;
      c.save();
      if(f.light) {
        // A fine piece of the actual trajectory, not a stationary decoration.
        c.beginPath();c.moveTo(x,y);
        for(let j=1;j<=6;j++){
          const t=Math.max(0,tr-.043*j),v=t*(1-t);
          c.lineTo(ox+s*(f.x+f.dx*t+f.bow*v),oy+s*(f.y+f.dy*t+f.bend*v));
        }
        c.lineWidth=.72;c.strokeStyle=blue?'#1448ff':'#b6ccff';
        c.globalAlpha=alpha*.42;c.stroke();
      }
      c.globalAlpha=alpha;
      foldedBird(x,y,phi,size,phase,roll,palette);
      c.restore();
    }
  }
  return {resize,update,get busy(){return !!flock.length}};
}
