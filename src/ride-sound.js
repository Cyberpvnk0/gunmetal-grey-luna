import {random} from './build.js'
const {sin,exp,min,max,PI}=Math
// A periodic four-stroke pulse and filtered air stream. Use the game's dry
// bus so pausing, Focus and the effects slider affect the chase naturally.
export function engine(sound){
 const ctx=sound.ctx
 const rng=random(97433)
 function print(seconds,shape){
   const b=ctx.createBuffer(1,Math.round(ctx.sampleRate*seconds),ctx.sampleRate)
   const a=b.getChannelData(0)
   let rumble=0,wind=0
   for(let i=0;i<a.length;i++){
     const n=rng()*2-1
     rumble+=.019*(n-rumble);wind+=.21*(n-wind)
     a[i]=shape(i/ctx.sampleRate,rumble,wind,n)
   }
   return b
 }
 const motor=print(3,(t,l,m)=>{
   const omega=2*PI*t,q=omega*63+.11*sin(omega*3)
   return .18*sin(q)+.104*sin(2*q+.31)+.066*sin(4*q+.14)+.029*sin(6*q)+
      .023*sin(omega*315)+.032*sin(omega*261)+.047*m+.3*l
 })
 const crash=print(1.33,(t,l,m,n)=>{
   const thud=sin(PI*2*(32*t+3.2*(1-exp(-t*37))))
   const r=thud*.76*exp(-t*7)+l*3.1*exp(-t*3.4)+m*.87*exp(-t*6)+n*.4*exp(-t*18)
   const glass=sin((4370-670*t)*t)*n*.223*exp(-t*3.7)*sin(28*t)**8
   return Math.tanh(r+glass)*min(1,t*510)*min(1,1.33-t)
 })
 const wipe=print(.54,(t,l,m,n)=>
   (sin(t*(4260-1250*t))*.28+m*.56+l+n*.039)*sin(t/.54*PI)*(.61+.26*sin(126*t)))
 const rush=print(2,(_,l,m)=>l*.5+m*.109)
 const loops=[]
 function loop(clip){
   const source=ctx.createBufferSource(),gain=ctx.createGain()
   source.buffer=clip;source.loop=true
   gain.gain.value=0;source.connect(gain);gain.connect(sound.dry)
   source.start()
   loops.push({source,gain})
   return {rate:source.playbackRate,gain:gain.gain}
 }
 const bike=loop(motor),passing=loop(motor),air=loop(rush)
 return {
   play(g,dt){
     const h=g.hero,slow=g.slow?.76:1,now=ctx.currentTime
     const scale=dt>0&&!g.finish?1:0
     const rpm=1.07-h.vz*.026+sin(g.time*1.37)*.04+((g.time*.29)%1)*.102
     bike.rate.setTargetAtTime(rpm*slow,now,.092)
     bike.gain.setTargetAtTime(scale*(h.dead?.02:.181),now,.074)
     const p=g.foes.find(p=>p.rideActive&&!p.dead&&Math.hypot(p.z-h.z,p.x-h.x)<4)
     passing.rate.setTargetAtTime((p?.rideCar?.67:.922)*slow,now,.16)
     passing.gain.setTargetAtTime(p?scale*.104:0,now,.132)
     air.gain.setTargetAtTime(scale*.4*slow,now,.122)
     for(const e of g.events){
       const pan=max(-1,min(1,(e.x-h.x)/9))
       if(e.type==='wreck')sound.play(crash,e.car?.74:.49,(e.car?.85:1.14)*slow,pan,0,sound.dry,.62)
       if(e.type==='ram')sound.play(crash,.33,1.68*slow,pan,0,sound.dry,.27)
       if(e.type==='overrun')sound.play(crash,.225,2.06*slow,pan,0,sound.dry,.08)
       if(e.type==='swerve')sound.play(wipe,.32,1.11*slow,pan,0,sound.dry,.083)
     }
   },
   stop(){
     for(const {source,gain} of loops){
       gain.gain.setTargetAtTime(0,ctx.currentTime,.013)
       source.stop(ctx.currentTime+.091)
       source.onended=()=>{source.disconnect();gain.disconnect()}
     }
   }
 }
}
