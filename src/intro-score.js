import {random} from './build.js'

export const reportTime=42.4

// Foley is driven from shot time instead of setTimeout. A paused reel cannot
// fire later cues or leave notes playing behind the next scene.
export function makeScore(sound){
  if(!sound?.ctx||!sound.sfx)return {frame(){},pause(){},dispose(){}}
  const ctx=sound.ctx,rng=random(91721),bus=ctx.createGain(),sources=new Set()
  bus.gain.value=.64
  bus.connect(sound.sfx)
  sound.film('pause')
  const white=ctx.createBuffer(2,ctx.sampleRate*3,ctx.sampleRate)
  for(let channel=0;channel<2;channel++){
    const data=white.getChannelData(channel)
    for(let j=0;j<data.length;j++)data[j]=rng()*2-1
  }
  function play(freq,volume,duration,kind='sine',end=freq,delay=0,pan=0,attack=.011){
    const when=ctx.currentTime+delay
    const looping=duration===Infinity
    const noisy=kind==='bandpass'||kind==='lowpass'||kind==='highpass'
    const osc=noisy?ctx.createBufferSource():ctx.createOscillator()
    let node=osc
    if(noisy){
      osc.buffer=white;osc.loop=true
      node=ctx.createBiquadFilter();node.type=kind
      node.Q.value=kind==='bandpass'?.63:.42
      osc.connect(node)
    }else osc.type=kind
    node.frequency.setValueAtTime(freq,when)
    if(!looping)node.frequency.exponentialRampToValueAtTime(end,when+duration)
    const stage=ctx.createGain()
    stage.gain.setValueAtTime(.0001,when)
    stage.gain.linearRampToValueAtTime(volume,when+attack)
    if(!looping)stage.gain.exponentialRampToValueAtTime(.0001,when+duration)
    node.connect(stage)
    if(pan){
      const p=ctx.createStereoPanner()
      p.pan.value=pan;stage.connect(p);p.connect(bus)
    }else stage.connect(bus)
    sources.add(osc)
    osc.onended=()=>sources.delete(osc)
    if(noisy&&!looping)osc.start(when,rng()*white.duration)
    else osc.start(when)
    if(!looping)osc.stop(when+duration+.05)
    return {gain:stage.gain,freq:node.frequency}
  }
  play(1850,.009,Infinity,'lowpass')
  function clack(v=.21,pan=0){
    play(1054,v,.157,'bandpass',340,0,pan,.003)
    play(125,v*.67,.116,'sine',75,0,pan,.002)
    play(4200,v*.6,.093,'bandpass',2320,.041,pan,.002)
  }
  function strike(v){
    play(93,v,1.23,'sine',37,0,0,.013)
    play(117,v*.64,.57,'lowpass',77)
    play(1830,v*.31,.39,'bandpass',290)
  }
  const cues=[]
  // The family theme returns after the silence at the study door.
  const motif=[
    [.2,196],[1.6,293.66],[3.2,370],[6.3,246.94],[8.8,196],
    [11,92.5],[15.9,98],[19,146.83],[22.2,123.47],[26,110],[27.8,98],
    [30,73.42],[34.65,98],[36,92.5],[38,73.42],
    [47,196],[48.6,293.66],[51.2,369.99],[54.36,246.94],[57,196],
    [60,146.83],[62,123.47],[65,98],[69,73.42],
    [72,55],[79,196],[82.4,146.83],[98,73.42],[102,196],[105,185],
    [109.4,146.83],[112,123.47],[115,98],[117,92.5],
    [119,73.42],[120.6,110],[122.2,146.83],[125,196],[129,185],
    [133,146.83],[137,98],[139,196],[143,92.5],[145.6,73.42],[148.2,55]
  ]
  for(const [time,note] of motif){
    cues.push([time,()=>{
      const soft=time>42&&time<119?.64:1
      play(note,.061*soft,4.1,'triangle',note*.999,0,-.16,.029)
      play(note*2,.036*soft,3.8,'sine',note*1.993,.018,.21,.012)
      play(note*.5,.08*soft,5.1,'sine',note*.498,0,0,.38)
    }])
  }
  cues.push([16.18,()=>clack(.11,-.31)],[72.4,()=>clack(.21,-.35)])
  for(let j=0;j<6;j++)cues.push([73.07+j*.515,()=>clack(.064-j*.004,-.28+j*.04)])
  cues.push([76.43,()=>play(198,.044,3.2,'sine',65)])
  // The office door stays closed. The sound cuts to a long quiet hold.
  cues.push([reportTime,()=>{
    play(3400,.71,.162,'lowpass',440,0,-.18,.001)
    play(174,.42,.44,'sine',39,0,-.18,.002)
    play(780,.49,.78,'bandpass',160,.037,.26,.009)
    play(1240,.16,1.32,'lowpass',175,.093,-.3,.032)
    play(2840,.021,3.79,'sine',2750,.16,0,.2)
  }])
  for(const t of [11,30,72,119,125,146.4])cues.push([t,()=>strike(.165)])
  for(let i=0;i<10;i++)cues.push([31+i*1.01,()=>play(i%2?830:713,.053,.08,'bandpass',590)])
  for(let i=0;i<5;i++)cues.push([97.44+i*.695,()=>clack(.046+i*.012,-.68+i*.13)])
  for(let i=0;i<3;i++)cues.push([86.3+i*2.2,()=>{
    play(431,.016,2.4,'sine',651,0,-.28,.71)
    play(647,.014,1.9,'sine',424,.89,.22,.17)
  }])
  for(let i=0;i<11;i++)cues.push([139+i*.94-i*i*.012,()=>play(84,.068+i*.009,.35,'sine',38)])
  cues.sort((a,b)=>a[0]-b[0])
  let cursor=0,closed=false
  return {
    frame(t){
      while(cursor<cues.length&&t>=cues[cursor][0]){
        const [at,fire]=cues[cursor++]
        if(t-at<.3)fire()
      }
    },
    pause(flag){
      bus.gain.setTargetAtTime(flag?0:.64,ctx.currentTime,.025)
    },
    dispose(){
      if(closed)return
      closed=true
      sound.film(null)
      bus.gain.setTargetAtTime(0,ctx.currentTime,.021)
      for(const src of sources)src.stop(ctx.currentTime+.14)
      setTimeout(()=>bus.disconnect(),172)
    }
  }
}
