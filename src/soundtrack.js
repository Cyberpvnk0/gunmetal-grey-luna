// Cue points in the original recordings. Keep a short pickup before the
// first sustained beat and exit before the long tails or false endings.
export const tracks=[
  {name:'Midnight Manhattan',start:12,   end:144.6, trim:1},
  {name:'Hellava Night',     start:26,   end:164,   trim:.97},
  {name:'Bullet Proof',      start:26.2, end:141,   trim:.98},
  {name:'Emergency Lights',  start:12.1, end:198.8, trim:1.05},
  {name:'RUN',               start:20.2, end:210.5, trim:1.05},
  {name:'Dodge This',        start:20,   end:191,   trim:1.16},
  {name:'RIP',               start:23.4, end:248,   trim:1.08},
  {name:'BULLET HELL',       start:23,   end:212,   trim:1.18}
]
const key='nightdebt.music.v1',fade=2.6
// Standalone cues leave the numbered playlist where the player left it.
const score={
  film:{src:'./score/crossing.mp3',trim:1},
  base:{src:'./score/spin-cycle.mp3',trim:1,loop:true},
  afterhours:{src:'./score/afterhours.mp3',trim:1,loop:true}
}
function read(){
  try{
    const p=JSON.parse(localStorage.getItem(key)),t=tracks[p?.index]
    if(Number.isInteger(p?.index)&&t&&Number.isFinite(p.time)&&p.time>=t.start&&p.time<t.end)return p
  }catch{}
  return null
}

// Stream the current recording and cue just one successor near the seam.
// The media clock continues at normal speed during Focus and frame drops.
class Deck{
  constructor(ctx,bus,index,time){
    this.index=index
    this.track=score[index]??tracks[index]
    this.audio=new Audio()
    this.gain=ctx.createGain()
    this.gain.gain.value=0
    this.gain.connect(bus)
    this.source=ctx.createMediaElementSource(this.audio)
    this.source.connect(this.gain)
    this.audio.preload='auto'
    this.audio.loop=!!this.track.loop
    this.audio.src=this.track.src??'./music/0'+(index+1)+'.mp3'
    if(!this.track.src)this.audio.currentTime=time??this.track.start
  }
  play(){
    if(!this.audio.paused||this.blocked||this.audio.error||this.audio.ended)return
    this.audio.play().catch(e=>{
      if(e.name==='NotAllowedError')this.blocked=true
    })
  }
  level(value,lag=.035){
    if(this.value===value)return
    this.value=value
    this.gain.gain.setTargetAtTime(value*this.track.trim,this.gain.context.currentTime,lag)
  }
  retire(lag=.035){
    this.level(0,lag)
    setTimeout(()=>{
      this.audio.pause()
      this.audio.removeAttribute('src')
      this.audio.load()
      this.source.disconnect()
      this.gain.disconnect()
    },lag*5000)
  }
}

export class Soundtrack{
  constructor(ctx,bus,scoreBus){
    this.ctx=ctx;this.bus=bus;this.scoreBus=scoreBus
    this.saved=read()
    this.mode='pause'
    this.lastSave=0
    this.tick=()=>this.mix()
    ctx.addEventListener('statechange',this.tick)
    window.addEventListener('pagehide',()=>this.save())
  }
  unlock(){
    for(const d of [this.current,this.next,this.cue])if(d)d.blocked=false
    this.mix()
  }
  alignFilm(t){
    // The shot clock can fall behind during shader compilation or resume.
    // Keep the chase cue on its cut without moving the mission playlist.
    if(this.mode!=='film')return
    const a=this.cue.audio
    if(a.readyState>=3&&!a.seeking&&Math.abs(a.currentTime-t)>.38)a.currentTime=t
  }
  save(){
    if(this.mode!=='game'||!this.current)return
    // If leaving in the second half of a dissolve, keep the louder track.
    const a=this.current,b=this.next
    const d=b&&b.value>a.value?b:a
    const time=d.audio.currentTime
    if(time<d.track.start||time>=d.track.end)return
    this.saved={index:d.index,time}
    this.lastSave=this.ctx.currentTime
    try{localStorage.setItem(key,JSON.stringify(this.saved))}catch{}
  }
  set(mode){
    if(mode===this.mode)return
    this.save()
    clearTimeout(this.stop)
    clearInterval(this.timer)
    this.mode=mode
    if(mode!=='pause'&&this.cue&&this.cue.index!==mode){
      if(this.cue.index==='base')this.washTime=this.cue.audio.currentTime
      this.cue.retire(.13)
      this.cue=null
    }
    if(mode==='pause'||score[mode]){
      // Keep both sides of an in-progress dissolve intact through base visits.
      // The music bus fades while the two media clocks coast to a stop.
      this.stop=setTimeout(()=>{
        this.current?.audio.pause()
        this.next?.audio.pause()
        if(mode==='pause')this.cue?.audio.pause()
      },150)
      if(score[mode]){
        if(!this.cue){
          this.cue=new Deck(this.ctx,this.scoreBus,mode)
          if(mode==='base'&&this.washTime)this.cue.audio.currentTime=this.washTime
        }
        this.cue.level(1,.21)
        this.mix()
      }else this.cue?.level(0)
      return
    }
    const handoff=this.sourceMode==='menu'&&mode==='game'&&!this.saved
    if(this.sourceMode!==mode&&!handoff){
      this.current?.retire()
      this.next?.retire()
      this.next=null
      const p=mode==='game'?this.saved:null
      this.current=new Deck(this.ctx,this.bus,p?.index??0,p?.time)
    }
    this.sourceMode=mode
    this.mix()
    this.timer=setInterval(this.tick,55)
  }
  mix(){
    if(this.mode==='pause'||this.ctx.state!=='running')return
    if(this.cue){this.cue.play();return}
    const a=this.current
    const left=a.track.end-a.audio.currentTime
    const index=this.mode==='menu'?0:(a.index+1)%tracks.length
    if(this.next&&this.next.index!==index){
      this.next.retire()
      this.next=null
    }
    if(left<12&&!this.next)this.next=new Deck(this.ctx,this.bus,index)
    a.play()
    if(left<=fade){
      const b=this.next
      b.play()
      // Don't fade the outgoing audio away while the incoming one buffers.
      if(b.audio.readyState>=3&&!b.audio.paused&&!b.audio.seeking){
        const theta=Math.min(1,1-left/fade)*Math.PI*.5
        a.level(Math.cos(theta))
        b.level(Math.sin(theta))
        if(left<=0){
          a.retire()
          this.current=b
          this.next=null
          this.save()
        }
      }
    }else a.level(1)
    if(this.mode==='game'&&this.ctx.currentTime-this.lastSave>2)this.save()
  }
}
