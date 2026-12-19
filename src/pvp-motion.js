import {tick,stepMotion} from '../multiplayer/match.mjs'

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const mix=(a,b,t)=>a+(b-a)*t
export const downed=p=>p.hp<=0||p.dead>0

// Practice has both adjacent simulation ticks in memory. In a room the
// server publishes every three ticks. Keep one interval plus the measured
// arrival jitter in hand and run a continuous playback clock between them.
export class MotionBuffer{
  frames=[]
  jitter=0
  constructor(practice=false){this.practice=practice}
  push(frame,now){
    const list=this.frames,last=list.at(-1)
    if(last&&frame.round===last.round&&frame.time<=last.time)return false
    if(!last||frame.round!==last.round||frame.time-last.time>.5){
      list.length=0
      this.offset=frame.time-now
      this.playhead=frame.time-3*tick
      this.lastDraw=now
      this.jitter=0
    }else if(!this.practice){
      const variation=Math.abs((now-this.arrival)-(frame.time-last.time))
      this.jitter=mix(this.jitter,Math.min(.065,variation),.14)
      this.offset+=clamp(frame.time-now-this.offset,-.04,.04)*.12
    }
    this.arrival=now
    list.push(frame)
    if(list.length>(this.practice?2:12))list.shift()
    return true
  }
  sample(now,remainder=0){
    const list=this.frames,last=list.at(-1)
    if(this.practice){
      this.a=list[0];this.b=last;this.t=clamp(remainder/tick,0,1)
      return
    }
    const dt=Math.max(0,now-this.lastDraw)
    this.lastDraw=now
    const goal=now+this.offset-3*tick-this.jitter
    // Slew rather than jumping when packets arrive in bursts. If a packet
    // is late, allow at most two ticks of coasting, then hold for the host.
    const error=goal-this.playhead-dt
    this.playhead+=dt*clamp(1+6*error,.85,1.16)
    this.playhead=clamp(this.playhead,last.time-.21,last.time+2*tick)
    let i=1
    while(i<list.length-1&&list[i].time<this.playhead)i++
    this.a=list[i-1];this.b=list[i]||last
    this.t=this.b===this.a?1:Math.max(0,(this.playhead-this.a.time)/(this.b.time-this.a.time))
  }
  place(p,dt){
    const a=this.a.players.find(s=>s.id===p.id),b=this.b.players.find(s=>s.id===p.id)
    // Never connect a corpse to a spawn point or blend a replacement bot
    // with the previous occupant of a slot.
    if(!a||!b||downed(a)||downed(b)||a.d!==p.net.d||b.d!==p.net.d)return
    const t=this.t,u=Math.min(1,t)
    let x=mix(a.x,b.x,t),z=mix(a.z,b.z,t)
    if(!this.practice){
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
      // Keep recovery from packet loss bounded, including during a slide.
      const maxStep=(a.dash||b.dash||d>1?18:9)*dt
      if(d>maxStep){
        x=p.x+dx*maxStep/d
        z=p.z+dz*maxStep/d
      }
    }
    p.x=x;p.z=z
    p.vx=mix(a.vx,b.vx,u);p.vz=mix(a.vz,b.vz,u)
    const turn=b.yaw-a.yaw
    p.yaw=a.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*u
    const dashStart=!a.dash&&b.dash ? .24 : a.dash
    const dash=mix(dashStart,b.dash,u)
    p.dash=dash?1-dash/.24:0
    p.slide=b.slide
    p.sprinting=(u<.5?a:b).sprinting
  }
}

function advance(walls,state,input,speed){
  state.yaw=input.yaw
  stepMotion(walls,state,input,speed)
}

// The local player never waits in the remote interpolation buffer. Run
// the same movement and collision step as the host, replay unacknowledged
// inputs on each snapshot, and decay only the visual correction.
export class Prediction{
  history=[]
  elapsed=0
  errorX=0
  errorZ=0
  constructor(walls,speed){
    this.walls=walls
    this.speed=speed
  }
  accept(s,reset=false){
    const old=this.state
    this.state={...s}
    if(!old||reset||downed(s)){
      this.history.length=0
      this.elapsed=this.errorX=this.errorZ=0
      this.pendingDash=false
      return
    }
    while(this.history.length&&this.history[0].seq<=(s.seq??Infinity))this.history.shift()
    for(const u of this.history)advance(this.walls,this.state,u,this.speed)
    this.errorX+=old.x-this.state.x
    this.errorZ+=old.z-this.state.z
    if(Math.hypot(this.errorX,this.errorZ)>3)this.errorX=this.errorZ=0
  }
  place(p,input,dt,local){
    if(!local){
      this.pendingDash ||= input.dash
      this.elapsed+=dt
      while(this.elapsed>=tick){
        this.elapsed-=tick
        const {x,z,yaw,seq,sprint}=input
        const u={x,z,yaw,seq,sprint,dash:this.pendingDash}
        this.pendingDash=false
        this.history.push(u)
        if(this.history.length>60)this.history.shift()
        advance(this.walls,this.state,u,this.speed)
      }
    }
    const s=local?.player||this.state
    const alpha=clamp((local?local.elapsed:this.elapsed)/tick,0,1)
    const next={x:s.x,z:s.z,vx:s.vx,vz:s.vz,dash:s.dash,slide:s.slide,wait:s.wait,
      stamina:s.stamina,sprintDelay:s.sprintDelay,sprintLocked:s.sprintLocked,lunge:s.lunge,lungeYaw:s.lungeYaw}
    advance(this.walls,next,local?local.player.input:{...input,dash:this.pendingDash},this.speed)
    // The latest command can span two or three simulation ticks. Filter
    // that small timing error gently while moving; settle more quickly
    // after stopping or a larger correction.
    const error=Math.hypot(this.errorX,this.errorZ)
    const rate=!input.x&&!input.z&&!s.dash?16:clamp(3+40*(error-.16),3,22)
    const decay=Math.exp(-dt*rate)
    p.x=mix(s.x,next.x,alpha)+(this.errorX*=decay)
    p.z=mix(s.z,next.z,alpha)+(this.errorZ*=decay)
    p.vx=mix(s.vx,next.vx,alpha);p.vz=mix(s.vz,next.vz,alpha)
    p.dash=s.dash?1-s.dash/.24:0
    p.slide=s.slide
    p.sprinting=s.sprinting
  }
}
