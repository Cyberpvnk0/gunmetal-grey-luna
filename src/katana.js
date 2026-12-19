import {runGear} from './melee.js'
import {closeModel,closePose} from './close-art.js'
import * as T from 'three'
import {strikeFor,finishFor,isKick,isThrust,isCyclone,isSpinAttack,isDualStrike} from './strikes.js'

const {min,max,cos,sin,PI}=Math
const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t))

function neonBlade(){return closeModel(5)}

// Both wrists and the ribbon sample the same sweep, so the glint stays
// attached at low frame rates and when receiving sparse network snapshots.
function pose(at,t,side,lift){
  const sweep=smooth((t-.064)/.39)
  const recovery=smooth((t-.51)/.49)
  const force=smooth(t/.18)*(1-smooth((t-.37)/.36))
  const turn=side*(1-2*sweep)
  at.yaw=turn*(.87+.54*smooth(t/.108)-.54*recovery)
  at.pitch=.14-lift*.06-.46*smooth(t/.117)+.61*sweep-.15*recovery
  at.x=-.039+turn*(.214+.055*force)
  at.y=.21+lift+.185*smooth(t/.128)-.221*sweep+.036*recovery
  at.z=.305+.225*(1-turn*turn)+.061*force
  at.turn=turn
  at.force=force
  at.gripFlip=0
  return at
}

const bladeLengths=[1.309,.52,.1,.9,.82,1.31,1.36]
// Sleek, luminous 3D blade ribbon: razor-bright leading core + vivid plasma/steel wake tapering smoothly along tail.
const steps=32,lanes=[.08,.24,.44,.64,.79,.89,.95,.99,1]
const alpha=[0,.14,.32,.54,.74,.90,.98,1,0]
function arc(){
  const path=new T.BufferGeometry()
  const positions=[],colors=[],indices=[]
  const count=lanes.length
  for(let i=0;i<=steps;i++)for(let j=0;j<count;j++){
    const k=i*count+j
    const u=i/steps
    // NOTE: smooth(t) takes 1 argument! Smooth tip lead-in + graceful tail taper.
    const fade=(1-u)**1.25*smooth(min(1,(1-u)/.10))
    const core=j>=6&&j<=7?1:j===5?.90:.68
    positions.push(0,0,0)
    colors.push(core,core,1,alpha[j]*fade)
    if(i&&j)indices.push(k-count-1,k-count,k-1,k-1,k-count,k)
  }
  path.setAttribute('position',new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
  path.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  path.setIndex(indices)
  const m=new T.Mesh(path,new T.MeshBasicMaterial({
    side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,transparent:true,vertexColors:true,forceSinglePass:true
  }))
  m.name='Afterimage'
  m.frustumCulled=false
  return m
}

const xAxis=new T.Vector3(1,0,0)
const eulerTmp=new T.Euler(0,0,0,'YXZ')
const baseQ=new T.Quaternion()
const flipQ=new T.Quaternion()
const bladeDir=new T.Vector3()
const edgeDir=new T.Vector3()

// Compute exact world-local blade orientation with smooth gripFlip interpolation (0 = forward, 1 = reverse).
function gripQuat(target,q){
  eulerTmp.set(q.pitch||0,q.yaw||0,q.roll||0,'YXZ')
  baseQ.setFromEuler(eulerTmp)
  const flip=q.gripFlip??(q.reverseGrip?1:0)
  if(flip>1e-4){
    flipQ.setFromAxisAngle(xAxis,flip*PI)
    target.copy(baseQ).multiply(flipQ)
  }else{
    target.copy(baseQ)
  }
  return target
}

export function katana(hips){
  let model=neonBlade(),kind=0,other
  const trail=arc(),now={},past={},second={}
  let offTrail
  const shoulder=new T.Vector3(),grip=new T.Vector3(),offset=new T.Vector3()
  const qTmp=new T.Quaternion()
  const free={pitch:-.32,yaw:.12,roll:0,gripFlip:0}
  function remove(mesh){
    mesh.removeFromParent()
    mesh.traverse(m=>{m.geometry.dispose();m.material.dispose()})
  }
  model.name='Night edge'
  hips.add(model,trail)
  let actor,phase,side,bob,legacy
  function sample(out,t,left){
    if(legacy)return pose(out,t,side,bob)
    return closePose(out,t,actor,bob,left)
  }
  function place(mesh,q){
    const flip=q.gripFlip??(q.reverseGrip?1:0)
    if(flip>1e-4){
      gripQuat(mesh.quaternion,q)
    }else{
      mesh.rotation.set(q.pitch||0,q.yaw||0,q.roll||0,'YXZ')
    }
    mesh.position.set(q.x,q.y,q.z)
  }
  // Carry the second hand along the handle, even at high blade angles.
  function support(){
    const horizontal=.137*cos(now.pitch)
    second.x=now.x+.026-horizontal*sin(now.yaw)
    second.y=now.y+.137*sin(now.pitch)
    second.z=now.z-horizontal*cos(now.yaw)
  }
  function constrain(q,right,rotation){
    shoulder.set(right?-.189:.189,.489,.026).applyQuaternion(rotation)
    grip.set(q.x,q.y,q.z).sub(shoulder)
    const length=grip.length()
    if(length<=.59)return
    grip.multiplyScalar(.59/length).add(shoulder)
    q.x=grip.x;q.y=grip.y;q.z=grip.z
  }
  function ribbon(mesh,offhand=false){
    const finishing=actor.finisher,hit=actor.slashHit
    const action=finishing&&phase>.43?finishFor(actor):strikeFor(actor)
    const cyc=isCyclone(action),spinMove=isSpinAttack(action),dualBoth=isDualStrike(action)
    const first=finishing?1-smooth((phase-.025)/.115):
      spinMove?smooth((phase-.03)/.09)*(1-smooth((phase-.86)/.14)):
      smooth((phase-.06)/.10)*(1-smooth((phase-.56)/.26))
    const last=finishing?smooth((phase-.43)/.12)*(1-smooth((phase-.715)/.15)):0
    const left=!!other&&(
      (action==='offReverseSlash'||action==='reverseSweep')?!offhand:
      (action==='mainSlash'||action==='mainStab'||action==='risingFlip')?offhand:
      ((last>0?side===-1:side===1)!==offhand)
    )
    const q=left?second:now
    mesh.visible=kind!==2&&!isKick(action)&&!isThrust(action)&&(first+last)>.001
    if(!mesh.visible)return
    if(!offhand&&other&&(dualBoth||spinMove)){
      if(!offTrail){offTrail=arc();hips.add(offTrail)}
      ribbon(offTrail,true)
    }
    const w=runGear[actor.gun]
    const energy=kind===6||w?.shape===9||w?.unique
    const crimson=!!w?.unique&&w?.shape===9
    const baseTint=crimson?0xff1a2b:(w?.tint||(kind===6?0x57edff:kind===4?(energy?0x66e8ff:0xd4ecff):0xb8e4ff))
    // Bright hot-core flash on contact; vivid weapon-matched plasma/steel ribbon otherwise
    mesh.material.color.set(hit&&(legacy?phase>=.22:phase>=.30)?(crimson?0xffcfd6:energy?0xe6fcff:0xffe8c2):baseTint)
    const attr=mesh.geometry.attributes.position
    const span=finishing?.11:cyc?.28:spinMove?.24:.22
    const ox=offhand?-offset.x:offset.x
    const baseSpin=q.spin||0
    const bladeLen=w?.shape===9?1.34:bladeLengths[kind]
    let i=0
    for(let k=0;k<=steps;k++){
      const t=phase-k*span/steps
      if(finishing&&t<0){
        sample(past,0,left)
      }else sample(past,max(0,t),left)
      const blend=1-k/steps
      const dSpin=spinMove?(past.spin||0)-baseSpin:0
      const cs=cos(dSpin),ss=sin(dSpin)
      // Lock ribbon strictly to the exact quaternion-rotated blade axis
      gripQuat(qTmp,past)
      bladeDir.set(0,0,1).applyQuaternion(qTmp)
      edgeDir.set(1,0,0).applyQuaternion(qTmp)
      for(const f of lanes){
        const d=f*bladeLen,edge=f*f*((kind===5||!kind)?.056:0)
        const lx=past.x+ox*blend+bladeDir.x*d+edgeDir.x*edge
        const ly=past.y+offset.y*blend+bladeDir.y*d+edgeDir.y*edge
        const lz=past.z+offset.z*blend+bladeDir.z*d+edgeDir.z*edge
        attr.setXYZ(i++,spinMove?lx*cs+lz*ss:lx,ly,spinMove?-lx*ss+lz*cs:lz)
      }
    }
    const speed=spinMove?1.65:Math.hypot(q.yaw-past.yaw,q.pitch-past.pitch)
    mesh.material.opacity=(first+last)*min(energy?.96:.84,.36+speed*.52)
    attr.needsUpdate=true
  }
  return {
    hide(){model.visible=trail.visible=false;if(offTrail)offTrail.visible=false;if(other)other.visible=false},
    update(p,lift){
      if(kind!==(p.bladeKind||0)||kind&&model.userData.gearId!==p.gun){
        remove(model)
        if(other)remove(other)
        kind=p.bladeKind||0
        model=kind?closeModel(kind,runGear[p.gun]):neonBlade()
        model.userData.gearId=p.gun
        model.userData.reverseGrip=false
        model.name='Night edge'
        hips.add(model)
        other=kind===2||kind===4?closeModel(kind,runGear[p.gun]):null
        if(other){
          other.userData.reverseGrip=kind===4
          hips.add(other)
        }
      }
      actor=p;bob=lift;side=p.slashSide===1?1:-1
      legacy=!kind&&p.swingIndex==null
      phase=1-min(1,max(0,(kind?p.swing:p.recoil)||0))
      sample(now,phase,false)
      if(other)sample(second,phase,true)
      return now
    },
    fit(rotation){
      const action=strikeFor(actor)
      const activeLeft=other&&(
        (action==='offReverseSlash'||action==='reverseSweep')?true:
        (action==='mainSlash'||action==='mainStab'||action==='risingFlip')?false:
        (actor.finisher&&phase>.28?side===-1:side===1)
      )
      const active=activeLeft?second:now
      offset.set(-active.x,-active.y,-active.z)
      constrain(now,true,rotation)
      if(other){
        constrain(second,false,rotation)
        other.visible=true;place(other,second)
      }else if(!kind||kind>=5){
        support()
        const x=second.x,y=second.y,z=second.z
        constrain(second,false,rotation)
        now.x+=second.x-x;now.y+=second.y-y;now.z+=second.z-z
        constrain(now,true,rotation)
        support()
      }
      offset.x+=active.x;offset.y+=active.y;offset.z+=active.z
      model.visible=true
      place(model,now)
      if(offTrail)offTrail.visible=false
      ribbon(trail)
    },
    wrist(right){return right?now:other?second:kind&&kind<5?free:now},
    palm(target,right){
      if(right)return target.set(now.x,now.y,now.z)
      if(other||!kind||kind>=5)return target.set(second.x,second.y,second.z)
      target.set(.23-.09*now.turn,.34+.06*now.force,.25-.08*now.force)
    },
    dispose(){
      if(offTrail)remove(offTrail)
      if(other)remove(other)
      remove(model);remove(trail)
    }
  }
}
