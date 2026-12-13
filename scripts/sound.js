'use strict';

// An opt-in score. Every note, envelope, room reflection and brush of air is
// synthesized on device. Nothing plays before the sound control is pressed.
(() => {
  const button=Site.$('.sound');
  const Audio=window.AudioContext || window.webkitAudioContext;
  if (!Audio) {button.hidden=true;return;}
  const pitch=[146.832,220,277.183,329.628,369.994,440,554.365,659.255];
  const voices=new Set();
  const bars=Site.$$('.bars i',button);
  let audio, master, dry, noise, motifTimer, stopTimer;
  let analyser, levels, ranges, meter=0;
  let enabled=false, sequence=0, lastCue=-1, lastPage=-1, generation=0;
  const frequency=midi=>440*2**((midi-69)/12);
  function reflectAudio() {
    clearTimeout(meter);
    if (!enabled || document.hidden || !analyser || Site.reduced.matches) {
      button.classList.remove('listening');
      for(const bar of bars) bar.style.removeProperty('transform');
      return;
    }
    button.classList.add('listening');
    analyser.getByteFrequencyData(levels);
    ranges.forEach(([a,b],i)=>{
      let value=0;
      for(let j=a;j<b;j++) value=Math.max(value,levels[j]);
      bars[i].style.transform='scaleY('+(.13+.87*(value/255)**1.72).toFixed(3)+')';
    });
    meter=setTimeout(reflectAudio,52);
  }
  Site.reduced.addEventListener('change',reflectAudio);
  function room() {
    if(!audio.createConvolver) return;
    const rate=audio.sampleRate;
    const impulse=audio.createBuffer(2,Math.ceil(rate*3.28),rate);
    for(let ch=0;ch<2;ch++) {
      const wave=impulse.getChannelData(ch);
      let slow=0,fast=0;
      for(let i=0;i<wave.length;i++) {
        const t=i/rate;
        const random=Math.random()*2-1;
        slow+=.11*(random-slow);
        fast+=.52*(random-fast);
        wave[i]=Math.min(1,Math.max(0,(t-.021)*20))*(fast*.35+slow)*Math.exp(-t*2.48);
      }
      for(const ms of [28,37,49,66,91,118]) {
        const start=Math.floor(rate*(ms+ch*(ms%6+2))*.001);
        wave[start]=(ms%2?-1:1)*3.6*Math.exp(-.021*ms);
      }
    }
    const hall=audio.createConvolver();
    hall.buffer=impulse;
    const wet=audio.createGain();
    wet.gain.value=.42;
    dry.connect(hall);hall.connect(wet);wet.connect(master);
  }
  function setup() {
    audio=new Audio();
    master=audio.createGain(); master.gain.value=.00001;
    dry=audio.createGain(); dry.gain.value=.74;
    const compressor=audio.createDynamicsCompressor();
    compressor.threshold.value=-19;
    compressor.knee.value=15;
    compressor.ratio.value=5;
    compressor.attack.value=.008;
    compressor.release.value=.28;
    dry.connect(master);master.connect(compressor);compressor.connect(audio.destination);
    analyser=audio.createAnalyser();
    analyser.fftSize=2048;
    analyser.minDecibels=-89;
    analyser.maxDecibels=-17;
    analyser.smoothingTimeConstant=.64;
    levels=new Uint8Array(analyser.frequencyBinCount);
    // Low notes sit at the centre of the nine-bar mark.
    const edges=[42,100,180,275,400,570,800,1200,1800,3700]
      .map(hz=>Math.round(hz*analyser.fftSize/audio.sampleRate));
    ranges=[8,6,4,2,0,1,3,5,7].map(n=>[edges[n],edges[n+1]]);
    compressor.connect(analyser);
    room();
    noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
    const values=noise.getChannelData(0);
    for(let i=0;i<values.length;i++) values[i]=Math.random()*2-1;
  }
  function route(pan) {
    const node=audio.createStereoPanner ? audio.createStereoPanner() : audio.createGain();
    if(node.pan) node.pan.value=pan;
    node.connect(dry);
    return node;
  }
  function manage(source,end) {
    voices.add(source);
    source.addEventListener('ended',()=>{ voices.delete(source);source.disconnect(); },{once:true});
    source.stop(end);
  }
  function ring(f,offset,length,level,attack=.009,pan=0) {
    const destination=route(pan);
    const t=audio.currentTime+offset;
    // Struck partials decay at different rates. A second, very slightly
    // detuned fundamental gives longer notes a soft beating quality.
    const partials=length<.4 ? [[1,1,1],[2.73,.24,.45]] :
      [[1,.81,1],[1.0024,.28,.82],[2.001,.316,.77],[3.016,.14,.43],[4.071,.085,.23],[5.43,.04,.19]];
    for(const [ratio,weight,damping] of partials) {
      const osc=audio.createOscillator(),gain=audio.createGain();
      osc.frequency.value=f*ratio;
      const value=level*weight;
      const release=t+attack+length*damping;
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(value,t+attack);
      gain.gain.exponentialRampToValueAtTime(.00001,release);
      osc.connect(gain);gain.connect(destination);
      osc.start(t);
      manage(osc,release+.055);
    }
  }
  function brush(rise) {
    const t=audio.currentTime;
    const source=audio.createBufferSource();
    source.buffer=noise;
    const filter=audio.createBiquadFilter(),gain=audio.createGain(),path=route(rise?-.29:.3);
    filter.type='bandpass'; filter.Q.value=.94;
    filter.frequency.setValueAtTime(rise?410:2400,t);
    filter.frequency.exponentialRampToValueAtTime(rise?3460:325,t+.46);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.042,t+.145);
    gain.gain.exponentialRampToValueAtTime(.00001,t+.69);
    if(path.pan)path.pan.linearRampToValueAtTime(rise?.3:-.32,t+.56);
    source.connect(filter);filter.connect(gain);gain.connect(path);
    source.start(t,Math.random()*.86);
    manage(source,t+.75);
  }
  function flutter(f,offset,level,pan) {
    const osc=audio.createOscillator(),gain=audio.createGain(),path=route(pan);
    const t=audio.currentTime+offset;
    osc.type='triangle';osc.frequency.value=f;
    gain.gain.setValueAtTime(0,t);
    for(let k=0;k<10;k++) {
      const hit=t+k*.071+.0013*k*k;
      const strength=Math.sin((k+1)/11*Math.PI)*level;
      gain.gain.linearRampToValueAtTime(strength,hit+.016);
      gain.gain.exponentialRampToValueAtTime(strength*.075,hit+.055);
    }
    gain.gain.linearRampToValueAtTime(0,t+.96);
    if(path.pan)path.pan.linearRampToValueAtTime(-pan,t+.97);
    osc.connect(gain);gain.connect(path);osc.start(t);manage(osc,t+1.04);
  }
  function bow(midi,offset,level,pan) {
    const t=audio.currentTime+offset;
    const gain=audio.createGain();
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(level,t+2.42);
    gain.gain.linearRampToValueAtTime(level*.69,t+5.7);
    gain.gain.linearRampToValueAtTime(.00001,t+10.7);
    const path=route(pan);
    gain.connect(path);
    for(const cents of [-3.1,3.1]) {
      const osc=audio.createOscillator();
      osc.type='sine';
      osc.frequency.value=frequency(midi);
      osc.detune.value=cents;
      osc.connect(gain);osc.start(t);manage(osc,t+10.78);
    }
  }
  function phrase() {
    if(!enabled || document.hidden) return;
    const pattern=[
      [38,57,61,64,69,76],[35,54,59,62,69,73],[31,50,57,59,66,74],[33,52,59,62,69,76],
      [35,54,57,62,66,78],[31,50,57,61,66,69],[38,54,57,64,69,76],[33,52,59,61,64,73]
    ];
    const n=sequence++%pattern.length;
    const chord=pattern[n];
    chord.slice(0,4).forEach((m,i)=>bow(m,i*.41,[.033,.014,.011,.009][i],[0,-.4,.42,.17][i]));
    ring(frequency(chord[4]),2.52,5.25,.037,.037,-.18);
    if(n%2===0) {
      flutter(frequency(chord[3]),4.04,.019,.59);
      ring(frequency(chord[5]),4.63,4.4,.033,.016,.35);
    } else {
      ring(frequency(chord[5]),3.69,4.4,.035,.025,.29);
      ring(frequency(chord[2]+12),5.95,4.6,.022,.02,-.32);
    }
    motifTimer=setTimeout(phrase,8200);
  }
  function silence() {
    ++generation;
    reflectAudio();
    clearTimeout(motifTimer);clearTimeout(stopTimer);
    if(!audio)return;
    const t=audio.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(.00001,t,.04);
    for(const source of voices) {
      try {source.stop(t+.26);} catch {}
    }
    stopTimer=setTimeout(()=>{
      if(!enabled || document.hidden)audio.suspend().catch(()=>{});
    },355);
  }
  async function wake() {
    const attempt=++generation;
    clearTimeout(stopTimer);clearTimeout(motifTimer);
    if(!audio) setup();
    await audio.resume();
    if(attempt!==generation || !enabled || document.hidden) return;
    const t=audio.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(.79,t,.055);
    sequence=0;
    ring(pitch[3],.03,2.9,.114,.012,-.18);
    ring(pitch[5],.165,3.15,.088,.009,.13);
    ring(pitch[6],.38,3.5,.062,.015,.32);
    phrase();
    reflectAudio();
  }
  function reflect() {
    button.setAttribute('aria-pressed',String(enabled));
    button.dataset.hover=enabled?'关闭声音':'开启声音';
    button.setAttribute('aria-label',button.dataset.hover);
  }
  button.addEventListener('click',async()=>{
    enabled=!enabled;
    reflect();
    if(!enabled) {silence();return;}
    try {await wake();}
    catch {enabled=false;reflect();Site.notify('当前浏览器无法开启音效');}
  });
  document.addEventListener('film:room',e=>{
    if(!enabled)return;
    if(e.detail.open)silence();
    else if(!document.hidden)wake().catch(()=>{enabled=false;reflect();});
  });
  document.addEventListener('visibilitychange',()=>{
    if(!enabled)return;
    if(document.hidden||document.querySelector('#film-room[open]')) silence();
    else wake().catch(()=>{enabled=false;reflect();});
  });
  document.addEventListener('folio:cue',event=>{
    if(!audio || !enabled || document.hidden || audio.state!=='running') return;
    const {name,index}=event.detail;
    const t=audio.currentTime;
    if(t-lastCue<.087 && name!=='open') return;
    lastCue=t;
    const root=pitch[index%pitch.length] || 220;
    if(name==='reveal' || name==='return') {
      const rise=name==='reveal';
      brush(rise);
      flutter(rise?554.365:277.183,.035,.032,rise?.71:-.3);
      ring(rise?659.255:329.628,.23,1.56,.062,.019,rise?.32:-.24);
    } else if(name==='cut') {
      brush(index%2===0);
      flutter(root,.18,.018,-.38);
      ring(root*.5,.29,2.1,.074,.029,-.11);
      ring(root*1.5,.57,1.68,.047,.013,.39);
      lastPage=t;
    } else if(name==='select') ring(root*2,0,.48,.051,.009,.21);
    else if(name==='step') ring(713,0,.081,.046,.003);
    else if(name==='jump' || name==='page') {
      if(t-lastPage>.59) ring(root,.02,2.1,.067,.08,-.16);
      lastPage=t;
    } else if(name==='open' || name==='close') {
      brush(name==='open');
      ring(root*(name==='open'?1:.5),.065,1.49,.078,.031);
    } else {
      ring(440,0,.77,.066);
      ring(659.25,.097,.97,.043);
    }
  });
})();
