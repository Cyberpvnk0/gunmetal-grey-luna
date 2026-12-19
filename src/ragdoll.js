import {responses} from './strikes.js'
import {Vector3 as V,Quaternion,Matrix4} from 'three'
import {J} from './wardrobe.js'
import {deathAge} from './death-fx.js'

// Four corners hold the torso together. The head, knees, feet, elbows and
// hands are independent masses. All positions and contacts are in world space.
const step=1/90,ground=.066
const delta=new V(),right=new V(),up=new V(),forward=new V(),anchor=new V(),v=new V()
const basis=new Matrix4(),down=new V(0,-1,0),vertical=new V(0,1,0)
const q=new Quaternion(),inverse=new Quaternion(),pelvisQ=new Quaternion()
const pelvisCenter=new V()
const lowerAxis=new V(),outerAxis=new V(),aim=new V(),hinge=new V(),elbow=new V(),wrist=new V()
const limit=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const smooth=t=>(t=limit(t,0,1),t*t*(3-2*t))
const pulse=(t,start,peak,end)=>smooth((t-start)/(peak-start))*smooth((end-t)/(end-peak))
// Let go after a short delay that depends on stance, posture and injury.
const stance=[.105,.185,.074,.121,.17,.13,.082,.238,.152,.056]
const drive=[1,.96,.78,1.12,.82,1.01,1.17,.67,.9,.72]
function guide(node,point,weight){
  // A moving target doesn't impart its full correction as kinetic energy.
  delta.subVectors(point,node.p).multiplyScalar(weight)
  node.p.add(delta)
  node.prev.addScaledVector(delta,.85)
}
function height(map,wall){
  const prop=map.props?.[wall.prop]
  if(!prop)return Infinity
  if(prop.kind==='counter')return Math.min(1.12,prop.y+.04)
  return prop.y+.06
}
function support(map,arm,scale,actor){
  const shoulder=arm.base.p,side=arm.side
  const s=Math.sin(actor.yaw),c=Math.cos(actor.yaw)
  const dx=.115*Math.sin(actor.fall),dz=.115*Math.cos(actor.fall)
  let best
  for(const w of map.walls){
    // Closest point on a reachable face. The palm stays just outside it.
    const x=limit(shoulder.x+dx,w.l,w.r),z=limit(shoulder.z+dz,w.t,w.b)
    const u=x-shoulder.x,v=z-shoulder.z,d=Math.hypot(u,v)
    if(d>.71*scale||d<.015||(c*u-s*v)*side<-.27*scale)continue
    if(u*dx+v*dz<-.043||s*u+c*v<-.27*scale&&u*dx+v*dz<.013)continue
    const top=height(map,w)
    if(top<.66)continue
    const y=Math.min(top+arm.end.radius,shoulder.y-.12*scale)
    const target=new V(x-arm.end.radius*u/d,y,z-arm.end.radius*v/d)
    const reach=Math.hypot(u,v,Math.max(0,shoulder.y-y-.22*scale))
    if(reach>.71*scale)continue
    const cost=reach+.16*arm.end.p.distanceTo(target)-.36*(u*dx+v*dz)
    if(best&&cost>=best.cost)continue
    best={cost,target,wall:w,side,limb:arm,phase:'reach',from:arm.end.p.clone()}
  }
  return best
}
function particle(position,radius,weight,velocity){
  return {p:position,prev:position.clone().addScaledVector(velocity,-step),radius,weight}
}
function project(a,b,length,stiffness,limit){
  delta.subVectors(b.p,a.p)
  const d=delta.length()
  if(d<.00001||limit&&d>=length)return
  delta.multiplyScalar((d-length)*stiffness/(d*(a.weight+b.weight)))
  a.p.addScaledVector(delta,a.weight)
  b.p.addScaledVector(delta,-b.weight)
}
// Bleed twist around the spine without slowing the actual fall. A hand
// snagging an edge should turn a shoulder, never wind up the whole torso.
function dampTwist(a,b){
  delta.subVectors(b.p,a.p)
  const width=delta.length()
  if(width<.01)return
  forward.crossVectors(delta,up).normalize()
  const angular=delta.sub(b.prev).add(a.prev).dot(forward)
  const amount=(angular-limit(angular*.82,-.026*width,.026*width))*.5
  b.prev.addScaledVector(forward,amount)
  a.prev.addScaledVector(forward,-amount)
}
// Distances alone allow either knee to orbit its ankle, including a
// bend through the other leg. Resolve the two links on each side in the
// torso frame, without feeding corrective impulses back into the spine.
function rotateSegment(node,origin,target,length,map){
  // Only change the angle. Preserve the solved span and velocity so a
  // large corrective rotation cannot launch the torso on the next tick.
  delta.subVectors(target,origin).setLength(length).add(origin).sub(node.p)
  node.p.add(delta)
  node.prev.add(delta)
  contact(node,map)
}
// When the shoulders hit a wall first, the hips have to slide out from
// underneath them. Otherwise friction can leave the spine balanced upright
// and force both thighs into a split as the feet come down.
function slip(rig){
  const [a,b,c,d]=rig.nodes,s=rig.scale
  const x=(a.p.x+c.p.x)*.5,z=(a.p.z+c.p.z)*.5
  let dx=0,dz=0,range=.81*s
  for(const w of rig.map.walls){
    const u=x-limit(x,w.l,w.r),v=z-limit(z,w.t,w.b)
    const d2=u*u+v*v
    if(d2<.0001||d2>=range*range||height(rig.map,w)<a.p.y-.14*s)continue
    range=Math.sqrt(d2)
    dx=u/range;dz=v/range
  }
  if(dx||dz){
    const w=smooth((up.y-.18)/.5)*smooth((.81-range/s)/.32)*s*step
    for(const n of rig.nodes){
      if(n.detached)continue
      const k=n===b||n===d||n===rig.nodes[4]?.26:1
      const move=w*k
      n.p.x+=dx*move;n.prev.x+=dx*move
      n.p.z+=dz*move;n.prev.z+=dz*move
    }
  }
  if(rig.clock-rig.started>.72){
    // Resolve a near-vertical balance in the current direction of lean,
    // allowing for a glancing impact to change that direction. Keep a
    // little extra time to settle if a wall delayed the initial fall.
    const drop=step*s*smooth((rig.clock-rig.started-.72)/.23)
    if(up.y>.45)rig.restAt=Math.max(rig.restAt,2.52)
    aim.set(up.x,0,up.z)
    if(aim.lengthSq()<.02)aim.copy(rig.heading)
    aim.normalize()
    for(let j=1;j<=4;j++){
      if(j===2)continue
      const node=rig.nodes[j]
      if(node.detached)continue
      const amountX=aim.x*drop*1.1,amountZ=aim.z*drop*1.1
      node.p.x+=amountX;node.prev.x+=amountX*.9
      node.p.z+=amountZ;node.prev.z+=amountZ*.9
      const amount=Math.min(drop,Math.max(0,node.p.y-node.radius-ground))
      node.p.y-=amount
      node.prev.y-=amount*.9
    }
  }
}
function constrain(limb,s,relax,map){
  const {arm,base,mid,end,side,rest}=limb
  if(!rest)return
  const a=base.p,b=elbow.copy(mid.p),c=wrist.copy(end.p)
  aim.subVectors(b,a)
  const out=aim.dot(right)*side
  const x=Math.max(0,(arm?-.02:-.024)*s-out)
  const z=Math.max(0,(arm?-.218:-.158)*s-aim.dot(forward))
  const y=Math.max(0,aim.dot(up)-(arm?.26:.18)*s)
  if(x||z||y){
    anchor.copy(b).addScaledVector(right,x*side).addScaledVector(forward,z).addScaledVector(up,-y)
    b.lerp(anchor,.19)
  }
  // Knee flexion moves the kneecap forwards or outwards relative to
  // the hip-ankle line. Keep the tibia from folding the other way.
  if(!arm){
    hinge.lerpVectors(a,c,.5).sub(b)
    const inside=Math.max(0,hinge.dot(right)*side-.023*s)
    const back=Math.max(0,hinge.dot(forward)-.021*s)
    if(back||inside){
      anchor.copy(b).addScaledVector(right,side*inside).addScaledVector(forward,back)
      b.lerp(anchor,.17)
      anchor.copy(c).addScaledVector(right,-side*inside).addScaledVector(forward,-back)
      c.lerp(anchor,.17)
    }
  }
  const cross=(arm?-.15:-.047)*s-delta.subVectors(c,a).dot(right)*side
  if(cross>0){
    anchor.copy(c).addScaledVector(right,cross*side)
    c.lerp(anchor,.19)
  }
  if(relax)settle(a,b,c,arm,side,s,rest,relax,mid.radius,end.radius)
  rotateSegment(mid,a,b,(arm?.32:.449)*s,map)
  rotateSegment(end,mid.p,c,(arm?.29:.433)*s,map)
}
function settle(a,b,c,arm,side,s,rest,relax,midRadius,endRadius){
  // Gravity settles the limbs across the floor. Let the arriving limb
  // pick its spread within a relaxed range. The limits vary by side to
  // avoid paired salutes or identical spread-eagle silhouettes.
  const restWeight=relax*smooth((ground+.41*s-a.y)/(.22*s))
  if(!restWeight)return
  const u=aim.subVectors(b,a)
  const alpha=limit(Math.atan2(u.dot(outerAxis)*side,u.dot(lowerAxis)),rest.min,rest.max)
  const w=hinge.subVectors(c,b)
  const angle=Math.atan2(w.dot(outerAxis)*side,w.dot(lowerAxis))
  const beta=arm
    ?limit(angle,Math.max(-alpha+.17,alpha-rest.bend,rest.reach),alpha+rest.bend)
    :limit(angle,Math.max(-alpha+.055,alpha-rest.bend),Math.min(alpha+.035,.39))
  anchor.copy(a).addScaledVector(outerAxis,Math.sin(alpha)*side*(arm?.32:.449)*s)
    .addScaledVector(lowerAxis,Math.cos(alpha)*(arm?.32:.449)*s)
  anchor.y=ground+midRadius
  b.lerp(anchor,.12*restWeight)
  anchor.addScaledVector(outerAxis,Math.sin(beta)*side*(arm?.29:.433)*s)
    .addScaledVector(lowerAxis,Math.cos(beta)*(arm?.29:.433)*s)
  anchor.y=ground+endRadius
  c.lerp(anchor,.12*restWeight)
}
function contact(node,map){
  const {p,prev,radius:r}=node,h=ground+r
  if(p.y<h){
    const rebound=Math.max(0,prev.y-p.y)
    p.y=h
    prev.y=h-(rebound>.014?rebound*.21:0)
    prev.x+=(p.x-prev.x)*.24
    prev.z+=(p.z-prev.z)*.24
  }
  const x=map.w*.5-r,z=map.d*.5-r
  p.x=Math.max(-x,Math.min(x,p.x));p.z=Math.max(-z,Math.min(z,p.z))
  for(const w of map.walls){
    const l=p.x-w.l+r,b=w.b+r-p.z,t=p.z-w.t+r,a=w.r+r-p.x
    if(l<=0||a<=0||b<=0||t<=0)continue
    const top=height(map,w)+r
    if(p.y>top)continue
    if(prev.y>=top-.025&&top-p.y<.12){
      p.y=top
      prev.y=top
      continue
    }
    const m=Math.min(l,a,t,b)
    if(m===l||m===a){
      p.x+=m===l?-l:a
      prev.x=p.x+(p.x-prev.x)*.13
    }else{
      p.z+=m===t?-t:b
      prev.z=p.z+(p.z-prev.z)*.13
    }
  }
}
export class Ragdoll{
  constructor(r,p,map){
    const {mesh,bones}=r
    this.map=map
    this.scale=mesh.scale.x
    this.nodes=[];this.links=[];this.limbs=[]
    this.clock=deathAge(p)
    this.center=new V()
    const s=this.scale,dx=Math.sin(p.fall),dz=Math.cos(p.fall)
    const headCut=p.cuts?.find(c=>c.part==='head')
    const headless=!!headCut
    const split=p.cuts?.some(c=>c.part==='waist')
    const buckling=p.cuts?.some(c=>c.part==='leg')
    // A short, asymmetric contraction starts only after landing. Vary its
    // timing from the actor seed so nearby falls don't move in lockstep.
    const lost=p.cuts?.length??0
    const light=1-smooth(((p.impactScale??1)-.13)/.55)
    if(!headless&&!split&&this.clock<1.3&&p.impactScale!=null&&(light>0||lost)){
      const variation=(p.seed*7.31)%1
      this.roll={
        variant:p.style%5,
        power:lost?.53+.21*light:light,
        side:p.seed<.5?-1:1,
        start:0,delay:.058+.084*variation,
        duration:1.11+.72*((p.seed*13.7)%1),
        peak:.14+.09*variation
      }
    }
    this.restAt=1.9
    const lift=p.flinchTime>0?responses[p.flinch][9]:0
    const kick=limit(p.knockback??1,1,3)-1
    const impulse=drive[p.style]*(1.08+p.speed*.264)+1.02*kick+(split?1.38:0)
    this.balance=headless||split||this.clock>=.25?0:stance[p.style]*(buckling?.38:1)
    this.grip=null
    this.heading=new V(dx,0,dz)
    this.reachForward=Math.cos(p.fall-p.yaw)>.08
    const sway=(p.seed-.5)*.41
    const add=(position,radius,weight,side,push,toss)=>{
      const offset=limit((p.exitBias||0)*6,-1,1)
      const torque=offset*(.22+.16*kick)
      push*=1+torque*side*.28
      const turn=sway*side+torque*push*.4
      toss+=Math.max(0,kick-.5)*(.17+.12*side)+torque*side*.23
      const velocity=new V(dx*push+dz*turn+.22*p.vx,toss,dz*push-dx*turn+.22*p.vz)
      const node=particle(position,s*radius,weight,velocity)
      this.nodes.push(node)
      return node
    }
    const link=(a,b,length,k=1,limit=false)=>this.links.push({a,b,length,k,limit})
    mesh.updateMatrixWorld(true)
    const pos=i=>bones[i].getWorldPosition(new V())
    for(const side of [-1,1]){
      const k=side===1?J.other:0
      add(pos(J.thigh+k),.117,.55,side*.55,impulse*(split?.84:.42+.083*kick),split?.8:buckling?-.85:-.18)
      add(pos(J.arm+k),.127,.65,side,impulse,.018+lift+kick*.29+(split?.58:0))
    }
    for(let i=0;i<4;i++)for(let j=0;j<i;j++){
      const a=this.nodes[i],b=this.nodes[j]
      link(a,b,a.p.distanceTo(b.p))
    }
    const skull=bones[J.head].localToWorld(new V(0,.133,0))
    const head=add(skull,.143,headless?18:1.2,0,impulse*1.14,.08+lift*1.25)
    head.detached=headless
    if(headCut?.whole){
      // The original head mesh follows one free sphere, including ground
      // and wall contacts. Preserve its facing at the instant of separation.
      head.rotation=bones[J.head].getWorldQuaternion(new Quaternion())
      head.prev.copy(skull)
      const speed=1.48*step/headCut.duration
      head.prev.x-=headCut.dx*speed
      head.prev.z-=headCut.dz*speed
      head.prev.y-=step*Math.sqrt(21*headCut.apex)
    }else for(const node of this.nodes.slice(0,4))link(node,head,node.p.distanceTo(head.p),.55)
    if(split){
      // Nodes 0 and 2 keep the lower corners of the jacket rigid. A second
      // pair supports the belt and legs, with no links across the seam.
      const left=add(pos(J.thigh),.129,.58,-1,-.34,-.4)
      const right=add(pos(J.thigh+J.other),.129,.58,1,-.34,-.4)
      const slide=step*(p.seed<.5?-.66:.66)
      for(const node of [left,right]){
        node.prev.x-=dz*slide
        node.prev.z+=dx*slide
      }
      this.pelvis=[left,right]
      link(left,right,left.p.distanceTo(right.p))
    }
    for(const side of [-1,1])for(const arm of [true,false]){
      const k=side===1?J.other:0,j=(arm?J.arm:J.thigh)+k
      const lower=split&&!arm
      const base=lower?this.pelvis[side===1?1:0]:this.nodes[(side===1?2:0)+(arm?1:0)]
      const loose=p.cuts?.some(c=>c.side===side&&c.part===(arm?'arm':'leg'))
      const leverage=loose?18:1
      const mid=add(pos(j+1),arm?.075:.094,leverage*1.35,side,arm?impulse*.85:lower?.68:.18,arm?-.16:-.41)
      const end=add(pos(j+2),arm?.057:.088,leverage*2,side*1.6,arm?impulse*.45:lower?.31:-.13,arm?-.32:.09)
      mid.detached=end.detached=!!loose
      link(base,mid,(arm?.32:.449)*s)
      link(mid,end,(arm?.29:.433)*s)
      // Flexion limits and separation from the opposite shoulder or hip.
      if(!loose){
        link(base,end,(arm?.235:.54)*s,.82,true)
        if(lower){
          const opposite=this.pelvis[side===1?0:1]
          link(opposite,mid,opposite.p.distanceTo(mid.p),.87)
        }else{
          link(this.nodes[(side===1?0:2)+(arm?1:0)],mid,(arm?.39:.41)*s,.66,true)
          if(!headless)link(head,end,(arm?.24:1.08)*s,.65,true)
          if(!arm)link(this.nodes[side===1?3:1],mid,.72*s,.72,true)
        }
      }
      const limb={base,mid,end,j,arm,side}
      if(!loose&&!lower){
        const far=side===(p.seed<.5?-1:1)
        const spread=(p.seed*13.3+(far?.49:0))%1,bend=(p.seed*23.7+(far?.21:0))%1
        limb.rest={
          min:arm?(far?.23+.74*spread:.13):.035,
          max:arm?(far?1.51+.85*spread:.56+.67*spread):(far?.37+.46*spread:.19+.25*spread),
          bend:arm?.48+.91*bend:(far?.58+.32*bend:.23+.28*bend),
          reach:far?.21+1.46*bend:-.77+.79*bend,
          turn:.29+.4*bend
        }
      }
      this.limbs.push(limb)
      if(!loose&&!headless&&!split&&this.clock<.25){
        if(arm){
          const grip=support(map,limb,s,p)
          if(grip&&(!this.grip||grip.cost<this.grip.cost))this.grip=grip
        }else{
          limb.foot=end.p.clone()
          limb.foot.y=ground+end.radius
          limb.step=(side===(p.seed<.5?-1:1)?.23:.035)*s
        }
      }
    }
    for(let i=0;i<2;i++){
      const a=this.limbs[i],b=this.limbs[i+2]
      if(a.end.detached||b.end.detached)continue
      // The legs use signed anatomical limits. A symmetric distance
      // constraint would lock an already crossed ankle on the wrong side.
      if(i===0||split){
        link(a.mid,b.mid,.19*s,.75,true)
        link(a.end,b.end,.16*s,.75,true)
      }
    }
    if(split){
      // Keep both knees folding to the same side after losing the spine.
      const left=this.limbs[1],right=this.limbs[3]
      link(left.mid,right.mid,.29*s,.37)
      link(left.end,right.end,.39*s,.12)
    }
    if(this.grip){
      const g=this.grip
      g.reachAt=this.clock+.1+.083*g.from.distanceTo(g.target)
      g.releaseAt=g.reachAt+.23+.16*p.seed-(buckling?.115:0)
      this.balance=g.reachAt-this.clock+.047
    }
    this.started=this.clock
    this.impactCount=0
    if(p.pendingImpacts){
      for(const hit of p.pendingImpacts)this.impact(hit.x,hit.y,hit.z,hit.yaw,hit.strength)
      p.pendingImpacts.length=0
    }
  }
  release(reason){
    if(!this.grip)return
    this.releaseReason=reason
    this.grip=null
    this.balance=0
  }
  impact(x,y,z,yaw,strength){
    this.release('impact')
    this.impactCount++
    this.balance=0
    const dx=Math.sin(yaw),dz=Math.cos(yaw),power=limit(strength,1,4.5)
    v.set(x,y,z)
    for(const n of this.nodes){
      if(n.detached)continue
      const weight=Math.exp(-7*n.p.distanceToSquared(v))
      const force=(.16+1.84*weight)*power
      // Store the localized impulse as Verlet velocity. Limit stacked hits
      // in the same instant to prevent a rapid burst from launching a body.
      delta.subVectors(n.p,n.prev)
      delta.x+=dx*step*force;delta.z+=dz*step*force
      delta.y+=step*force*(.13+.15*weight)
      n.prev.copy(n.p).sub(delta.clampLength(0,7.1*step))
    }
  }
  brace(){
    const g=this.grip
    if(!g)return
    const t=this.clock,arm=g.limb
    if(!this.map.walls.includes(g.wall))return this.release('broken')
    if(t>=g.releaseAt||arm.base.p.distanceTo(g.target)>.725*this.scale)return this.release('slip')
    const reach=smooth((t-this.started)/(g.reachAt-this.started))
    anchor.lerpVectors(g.from,g.target,reach)
    anchor.y+=Math.sin(Math.PI*reach)*.053
    guide(arm.end,anchor,.63)
    if(reach>.97&&arm.end.p.distanceTo(g.target)<.085)g.phase='hold'
  }
  steady(){
    if(this.impactCount||this.balance===0)return
    const t=this.clock-this.started
    if(t>this.balance+.19)return
    for(const limb of this.limbs){
      if(limb.end.detached)continue
      if(limb.arm){
        if(limb===this.grip?.limb)continue
        // The open hand drops to break the fall and then goes slack.
        const reach=this.reachForward?.36:.12
        anchor.copy(limb.base.p).addScaledVector(this.heading,reach)
        anchor.y=Math.max(.15,anchor.y-.4*this.scale)
        anchor.addScaledVector(right,limb.side*.19)
        guide(limb.end,anchor,.14*smooth(t/.13)*smooth((this.balance+.19-t)/.14))
      }else if(t<this.balance){
        anchor.copy(limb.foot).addScaledVector(this.heading,limb.step*smooth(t/.14))
        anchor.y+=limb.step*.26*Math.sin(Math.PI*limit(t/.14,0,1))
        guide(limb.end,anchor,.31*smooth((this.balance-t)/.055))
      }
    }
  }
  recoilOnGround(){
    const r=this.roll,s=this.scale
    const [a,b,c,d]=this.nodes
    if(!r.start){
      // Wait for both a shoulder and hip, leaving counter grabs and
      // midair reactions entirely under the control of the fall solver.
      if(this.clock<.4||this.grip||Math.min(b.p.y,d.p.y)>ground+.15*s||
         Math.min(a.p.y,c.p.y)>ground+.17*s)return
      r.start=this.clock+r.delay
      r.duration=Math.min(r.duration,2.7-r.start)
      this.restAt=limit(r.start+r.duration+.3,this.restAt,3)
      if(Math.abs(right.y)>.13)r.side=Math.sign(right.y)
    }
    const t=(this.clock-r.start)/r.duration
    if(t<=0||t>=1)return
    // One side tightens and releases, followed by a weaker return.
    // Guide the masses before joint and contact projection. Keep the
    // underside planted and let the head follow the shoulders passively.
    let turn,upper=1,lower=1
    switch(r.variant){
      case 1: // quick double shoulder catch
        turn=pulse(t,0,.09,.25)+.67*pulse(t,.26,.36,.62);lower=.23;break
      case 2: // knee draws up, then releases
        turn=.9*pulse(t,.06,.29,.9);upper=.28;break
      case 3: // alternating recoil, fading out
        turn=pulse(t,0,.1,.28)-.73*pulse(t,.28,.39,.6)+.38*pulse(t,.61,.73,1);break
      case 4: // delayed half turn, arm folds in
        turn=-pulse(t,.19,.38,.85);lower=.52;break
      default:turn=pulse(t,0,r.peak,.47)-.63*pulse(t,.45,.66,1)
    }
    if(!turn)return
    const side=turn>0?r.side:-r.side
    const w=Math.abs(turn)*r.power
    const arm=this.limbs[side>0?2:0],leg=this.limbs[side>0?3:1]
    const shoulder=arm.base,hip=leg.base
    // The opposite shoulder carries the weight during the turn. Without
    // this contact a straightening arm can prop both shoulders in the air.
    const support=side>0?b:d
    anchor.copy(support.p)
    anchor.y=ground+support.radius
    guide(support,anchor,.55)
    anchor.copy(shoulder.p)
    anchor.y=ground+shoulder.radius+.24*s*w*upper
    if(anchor.y>shoulder.p.y)guide(shoulder,anchor,.2)
    anchor.copy(hip.p)
    anchor.y=ground+hip.radius+.13*s*w*lower
    if(anchor.y>hip.p.y)guide(hip,anchor,.16)
    const supine=forward.crossVectors(right,up).y>0
    if(!arm.end.detached){
      // The elbow swings out to keep the wrist from reaching straight
      // through the jacket. Face down, the palm pushes against the floor.
      arm.overhead??=delta.subVectors(arm.end.p,shoulder.p).dot(up)>.06
      anchor.copy(shoulder.p).addScaledVector(up,(arm.overhead?.13:-.17)*s)
      anchor.addScaledVector(right,side*s*.19)
      anchor.y=ground+s*(supine?.22:.16)
      guide(arm.mid,anchor,.067*w*upper)
      anchor.copy(shoulder.p).addScaledVector(up,(arm.overhead?.23:-.32)*s)
      anchor.addScaledVector(right,side*s*(supine?.015:.072))
      anchor.y=ground+s*(supine?.44:.065)
      guide(arm.end,anchor,.062*w*upper)
    }
    if(!leg.end.detached){
      anchor.copy(hip.p).addScaledVector(up,-.32*s)
      anchor.addScaledVector(right,side*s*(supine?.14:.3))
      anchor.y=ground+s*(supine?.39:.14)
      guide(leg.mid,anchor,.084*w*lower)
    }
  }
  advance(age){
    // Fixed timesteps preserve contacts even when Focus changes mid-fall.
    while(this.clock+step<=Math.min(age,this.restAt)){
      this.clock+=step
      const [a,b,c,d]=this.nodes
      up.subVectors(b.p,a.p).add(v.subVectors(d.p,c.p)).normalize()
      dampTwist(a,c);dampTwist(b,d)
      if(this.pelvis){
        const [left,right]=this.pelvis,l=this.limbs[1].mid,r=this.limbs[3].mid
        up.subVectors(left.p,l.p).add(v.subVectors(right.p,r.p)).normalize()
        dampTwist(left,right);dampTwist(l,r)
        // Release a balanced kneel once both knees touch down.
        if(up.y>.5&&Math.max(l.p.y,r.p.y)<.2){
          forward.subVectors(left.p,l.p).add(v.subVectors(right.p,r.p))
          forward.y=0
          forward.normalize().multiplyScalar(9*step*step)
          left.prev.sub(forward);right.prev.sub(forward)
        }
      }
      right.subVectors(this.nodes[3].p,this.nodes[1].p).normalize()
      const gravity=this.clock-this.started<this.balance?8.7:14.3
      for(const {p,prev} of this.nodes){
        delta.subVectors(p,prev).multiplyScalar(.987)
        prev.copy(p)
        p.add(delta);p.y-=gravity*step*step
      }
      if(!this.grip&&!this.pelvis&&this.clock-this.started>.39&&up.y>.18)slip(this)
      this.steady()
      if(this.roll)this.recoilOnGround()
      for(let pass=0;pass<5;pass++){
        for(const l of this.links)project(l.a,l.b,l.length,l.k,l.limit)
        this.brace()
        for(const node of this.nodes)contact(node,this.map)
      }
      up.subVectors(b.p,a.p).add(v.subVectors(d.p,c.p)).normalize()
      right.subVectors(d.p,b.p).add(v.subVectors(c.p,a.p))
      forward.crossVectors(right,up).normalize()
      right.crossVectors(up,forward).normalize()
      const relax=smooth((Math.abs(forward.y)-.42)/.5)
      if(relax){
        lowerAxis.set(-up.x,0,-up.z).normalize()
        outerAxis.set(-lowerAxis.z,0,lowerAxis.x).multiplyScalar(forward.y<0?1:-1)
      }
      for(const limb of this.limbs)if(limb!==this.grip?.limb)constrain(limb,this.scale,relax,this.map)
      // A lifted shoulder during a later roll is not a new falling target.
      if(Math.min(b.p.y,d.p.y)<=ground+b.radius+.001)this.grounded=true
    }
  }
  pose(r,age,gore=true){
    this.advance(age)
    const {mesh,bones}=r,hips=bones[J.hips]
    const [a,b,c,d,head]=this.nodes
    this.center.lerpVectors(a.p,c.p,.5)
    up.lerpVectors(b.p,d.p,.5).sub(this.center).normalize()
    right.subVectors(d.p,b.p).add(delta.subVectors(c.p,a.p))
    forward.crossVectors(right,up).normalize()
    right.crossVectors(up,forward).normalize()
    q.setFromRotationMatrix(basis.makeBasis(right,up,forward))
    const body=bones[J.body]
    if(this.pelvis){
      const [l,r]=this.pelvis
      pelvisCenter.lerpVectors(l.p,r.p,.5)
      up.lerpVectors(this.limbs[1].mid.p,this.limbs[3].mid.p,.5).sub(pelvisCenter).negate().normalize()
      right.subVectors(r.p,l.p)
      forward.crossVectors(right,up).normalize()
      up.crossVectors(forward,right.normalize()).normalize()
      pelvisQ.setFromRotationMatrix(basis.makeBasis(right,up,forward))
    }
    // Arm and leg joints are siblings of the jacket in the rig. Resolve
    // each world position against the same root to avoid pulling sleeves.
    const split=this.pelvis&&gore
    const center=split?pelvisCenter:this.center,rootQ=split?pelvisQ:q
    inverse.copy(mesh.quaternion).invert()
    hips.position.subVectors(center,mesh.position).applyQuaternion(inverse).multiplyScalar(1/this.scale)
    hips.quaternion.multiplyQuaternions(inverse,rootQ)
    hips.position.addScaledVector(v.copy(vertical).applyQuaternion(hips.quaternion),.015)
    body.quaternion.identity()
    if(split){
      inverse.copy(rootQ).invert()
      body.position.subVectors(this.center,center).applyQuaternion(inverse).multiplyScalar(1/this.scale)
      body.quaternion.multiplyQuaternions(inverse,q)
    }
    inverse.copy(q).invert()
    v.subVectors(head.p,this.center).applyQuaternion(inverse).multiplyScalar(1/this.scale)
    v.sub(bones[J.head].position).normalize()
    if(head.detached)bones[J.head].quaternion.identity()
    else bones[J.head].quaternion.setFromUnitVectors(vertical,v)
    for(const {base,mid,end,j,arm,side,rest} of this.limbs){
      const upper=bones[j],lower=bones[j+1],tip=bones[j+2]
      // If gore is switched off mid-fall, reattach the independently
      // simulated legs in jacket space without changing the simulation.
      const remap=this.pelvis&&!gore&&!arm
      const origin=remap?pelvisCenter:center
      inverse.copy(remap?pelvisQ:rootQ).invert()
      upper.position.subVectors(base.p,origin).applyQuaternion(inverse).multiplyScalar(1/this.scale)
      upper.position.y-=.015
      lower.position.subVectors(mid.p,origin).applyQuaternion(inverse).multiplyScalar(1/this.scale)
      lower.position.y-=.015
      tip.position.subVectors(end.p,origin).applyQuaternion(inverse).multiplyScalar(1/this.scale)
      tip.position.y-=.015
      upper.quaternion.setFromUnitVectors(down,anchor.subVectors(lower.position,upper.position).normalize())
      lower.quaternion.setFromUnitVectors(down,anchor.subVectors(tip.position,lower.position).normalize())
      if(arm){
        tip.quaternion.copy(lower.quaternion)
        tip.rotateY(side*(rest?.turn??.5))
      }else{
        // Allow the hip to turn with the knee. A supine foot falls a
        // little to the side, a prone foot turns further to clear the floor.
        const flex=limit((lower.position.x*2-upper.position.x-tip.position.x)*side*2.5,0,1)
        const prone=smooth(-v.copy(vertical).applyQuaternion(inverse).z)
        const turn=side*((rest?.turn??.38)+.32*flex+.59*prone)
        upper.rotateY(turn*.58)
        lower.rotateY(turn*.79)
        tip.quaternion.copy(lower.quaternion)
        tip.rotateY(turn*.21)
        tip.rotateX(.2+.13*prone)
      }
    }
  }
}
