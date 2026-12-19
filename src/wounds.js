import {Vector3} from 'three'
import {wallDist} from './game.js'
import {deathAge} from './death-fx.js'

const {sin,cos,min,max,abs,hypot}=Math
const hip=new Vector3(),right=new Vector3(),up=new Vector3(),front=new Vector3()
const origin=new Vector3(),normal=new Vector3()
const floor=.077

// Rebuild the jacket frame from the same four particles used for skinning.
// The fatal trace's lateral offset stays in this frame through a turn or roll.
export function woundPoint(p,site,point,axis){
  if(p.rideWound){
    point.copy(p.rideWound)
    axis.set(sin(p.fall),.16,cos(p.fall))
    return true
  }
  const rig=p.rag
  if(!rig)return false
  const [a,b,c,d]=rig.nodes
  hip.lerpVectors(a.p,c.p,.5)
  up.lerpVectors(b.p,d.p,.5).sub(hip)
  right.subVectors(d.p,b.p).normalize()
  front.crossVectors(right,up).normalize()
  if(site?.socket){
    point.copy(site.socket)
    if(site.part==='arm')axis.copy(right).multiplyScalar(site.side)
    else axis.copy(up).normalize().multiplyScalar(site.part==='head'?1:-1)
  }else if(site?.joint!=null){
    const n=rig.nodes[site.joint]
    if(!n||n.detached)return false
    axis.set(sin(site.yaw),.26,cos(site.yaw)).normalize()
    point.copy(n.p).addScaledVector(axis,n.radius*.82)
  }else{
    const yaw=p.fall-p.yaw,side=sin(yaw),face=cos(yaw),bias=(p.exitBias??0)*.78
    point.copy(hip).addScaledVector(up,.68+.17*p.seed)
      .addScaledVector(right,bias*face).addScaledVector(front,-bias*side)
    axis.copy(right).multiplyScalar(side).addScaledVector(front,face).normalize()
    // Once the exit is underneath the body, the entry is the exposed side.
    if(axis.y<-.56&&point.y<.38)axis.negate()
    point.addScaledVector(axis,rig.scale*(.155-.29*abs(bias)))
  }
  point.y=max(floor+.022,point.y)
  return true
}

// One decaying pulse train per actor, even on a multi-part finish. Only
// airborne drops use this pool. Landed drops join the usual floor decals.
export class WoundFX{
  constructor(){
    this.pool=[]
    this.reset()
  }
  reset(){
    this.states=new WeakMap()
    this.count=0
  }
  pulse(p,site,fx,map,low){
    if(!woundPoint(p,site,origin,normal))return
    const r=fx.random,s=p.impactScale,progress=deathAge(p)/p.bleedTime
    const pressure=(1-.74*progress)*(.86+.28*r())
    const weight=.78+.57*s
    // Vary the arc as the local normal changes. Near vertical, let the
    // droplets fall to one side instead of vanishing inside the silhouette.
    const yaw=(hypot(normal.x,normal.z)<.23?p.fall+1.3*(p.seed<.5?-1:1):
      Math.atan2(normal.x,normal.z))+(r()-.5)*.36
    const speed=weight*(1.04+2.42*pressure)*(1-.21*abs(normal.y))
    const lift=.58+pressure*(1.48+.84*normal.y)
    const n=Math.ceil((low?3:5)+pressure*(low?3:5)*weight)
    const cap=low?84:240
    for(let i=0;i<n&&this.count<cap;i++){
      const core=i<n*.62
      const a=yaw+(r()-.5)*(core?.109:.84),dx=sin(a),dz=cos(a)
      const f=core?1-1.37*i/n+.04*r():.26+.73*r()
      const drop=this.pool[this.count]??={}
      this.count++
      drop.x=origin.x;drop.y=origin.y;drop.z=origin.z
      drop.dx=dx;drop.dz=dz;drop.speed=speed*f
      drop.vy=lift*f+(r()-.5)*(core?.25:1.32)
      drop.reach=wallDist(map,drop.x,drop.z,dx,dz,3.6)
      drop.radius=(core?.021+.016*r():.009+.012*r())*(.63+.41*pressure)*weight
      drop.tint=core?(i%2?0xa1081b:0xc20e23):0x82051a
      drop.yaw=a
    }
  }
  draw(g,dt,fx){
    const low=fx.view.limited||fx.view.quality<2
    for(const p of g.foes){
      if(!p.dead||!p.bleedTime||deathAge(p)<0||deathAge(p)>=p.bleedTime||abs(p.z-g.hero.z)>17||
         p.rideWound&&p.rideWound.z>14)continue
      let state=this.states.get(p)
      if(!state){
        state={next:.045,index:0}
        this.states.set(p,state)
      }
      if(deathAge(p)<state.next)continue
      // A follow-up can move the next pulse to a different joint, but
      // never restarts the original timer or creates an extra emitter.
      const site=p.lastWound??(p.cuts?.length?p.cuts[state.index%p.cuts.length]:null)
      this.pulse(p,site,fx,g.map,low)
      p.lastWound=null
      state.index++
      state.next=deathAge(p)+.13+.15*deathAge(p)/p.bleedTime+fx.random()*.089
    }
    if(!this.count)return
    const m=fx.view.cam.matrixWorld.elements
    for(let i=this.count-1;i>=0;i--){
      const q=this.pool[i],travel=min(q.reach,q.speed*dt)
      q.x+=q.dx*travel;q.z+=q.dz*travel;q.reach-=travel
      if(q.reach<=0)q.speed=0
      q.y+=dt*(q.vy-6.5*dt)
      q.vy-=13*dt
      const w=q.radius
      if(q.y<=floor){
        const size=w*(1.23+.43*fx.random())
        fx.mark(q.x,q.z,size,size*(1+.25*q.speed),q.yaw,0x710519,.91,.09,13)
        this.pool[i]=this.pool[--this.count];this.pool[this.count]=q
        continue
      }
      // Project velocity into the camera plane. The streak gets shorter
      // at the apex and turns as the droplet falls toward the floor.
      const vx=q.dx*q.speed,vz=q.dz*q.speed
      const x=m[0]*vx+m[1]*q.vy+m[2]*vz,y=m[4]*vx+m[5]*q.vy+m[6]*vz
      const length=w+min(.136,hypot(x,y)*.034)
      fx.dark.add(q.x,q.y,q.z,w,length,Math.atan2(x,y),q.tint,.98,11,1)
    }
  }
}
