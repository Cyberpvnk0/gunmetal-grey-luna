import {random} from './build.js'
import {endingDuration} from './ending-script.js'

// The same four-note call returns in a different key and meter for each
// outcome. The answers fall in the spaces between the spoken lines.
const arrangements={
 record:  {key:46,beat:.93,roots:[0,-5,-9,-7,0,-5],steps:[0,7,14,15,12]},
 witness: {key:50,beat:.86,roots:[0,-3,-5,-7,0,5],steps:[0,7,14,16,12]},
 crossing:{key:48,beat:1.1,roots:[0,-5,-2,0,-5],steps:[0,7,14,17,12]},
 tape:    {key:53,beat:.67,roots:[0,-5,-2,-7,0,-5,-7,0],steps:[0,7,14,16,19]}
}
export function endingScore(sound,id){
 if(!sound?.ctx||!sound.storyMusic)return {frame(){},pause(){},dispose(){}}
 const c=sound.ctx,live=new Set(),bus=c.createGain(),foley=c.createGain()
 sound.film('pause')
 bus.connect(sound.storyMusic);foley.connect(sound.sfx)
 const {key,beat,roots,steps}=arrangements[id]
 const hz=note=>440*2**((note+key-69)/12)
 const rng=random(333)
 const schedule=[]
 function note(t,f,volume,attack,duration,pan=0,target=bus,wave='sine'){
   schedule.push({t,start(){
     const when=c.currentTime
     const osc=c.createOscillator(),stage=c.createGain(),side=c.createStereoPanner()
     osc.type=wave;osc.frequency.value=f
     stage.gain.setValueAtTime(.0001,when)
     stage.gain.linearRampToValueAtTime(volume,when+attack)
     stage.gain.exponentialRampToValueAtTime(.0001,when+duration)
     side.pan.value=pan
     osc.connect(stage);stage.connect(side);side.connect(target)
     live.add(osc)
     osc.onended=()=>live.delete(osc)
     osc.start(when);osc.stop(when+duration+.02)
   }})
 }
 // Slow, detuned bowed harmonics and a distant electric piano.
 for(const [j,n] of roots.entries()){
   const begin=j*beat*8
   for(const [i,delta] of [-12,0,7,14].entries()){
     const f=hz(n+delta)
     note(begin,f,.154-i*.023,.85,beat*15,-.4)
     note(begin,f*1.003,.127-i*.018,1.21,beat*15,.4)
   }
   for(const [i,d] of steps.entries()){
     const start=begin+[0,1.5,2,4,6.5][i]*beat
     const f=hz(n+d+12)
     note(start,f,.11,.022,2.97,.16)
     note(start,f*2.004,.035,.008,1.34,.23)
     note(start+.33,f,.037,.152,2.22,-.41)
   }
 }
 if(id==='crossing'){
   for(const t of [1.2,28.1])for(const f of [85,127.53,170,211.9])note(t,f,.064,.61,4.89,-.23,foley,'triangle')
 }else if(id==='witness'){
   for(const t of [1.73,1.94,33.36])for(const f of [1021,1772,2291])note(t,f,.024,.007,.64,.17,foley)
 }else if(id==='record'){
   for(let t=.25;t<34;t+=1.8){
     note(t,87,.087,.011,.233,-.24,foley)
     note(t+.002,1180,.017,.002,.097,-.24,foley)
   }
 }else{
   for(let t=.37;t<36;t+=beat*2)note(t,110+12*rng(),.079,.017,.371,-.13,foley)
 }
 schedule.sort((a,b)=>a.t-b.t)
 let cursor=0,muted=false,level=0
 function set(gain){
   bus.gain.setTargetAtTime(gain,c.currentTime,.028)
   foley.gain.setTargetAtTime(gain*.74,c.currentTime,.028)
 }
 return {
   frame(t){
     level=Math.min(1,(endingDuration-t)/2.53)
     set(muted?0:level)
     while(cursor<schedule.length&&t>=schedule[cursor].t)schedule[cursor++].start()
   },
   pause(flag){muted=flag;set(flag?0:level)},
   dispose(){
     sound.film(null)
     set(0)
     for(const node of live)node.stop(c.currentTime+.15)
     setTimeout(()=>{bus.disconnect();foley.disconnect()},181)
   }
 }
}
