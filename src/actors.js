import * as T from 'three'
import {closeModel} from './close-art.js'
import {closePose,smooth} from './melee-motion.js'
import {responses,WINDUP} from './strikes.js'
import {Ragdoll} from './ragdoll.js'
import {clothing} from './cloth.js'
import {firearmMaterial} from './firearm-model.js'
import {J,prop,suit} from './wardrobe.js'
import {runGear as arsenal} from './melee.js'
import {cinemaMaterial,planes} from './cinema-material.js'
import {act,handTarget,palm} from './acting.js'
import {katana} from './katana.js'
import {katana as bladeID} from '../multiplayer/rules.mjs'
import {bodyLook,deathAge} from './death-fx.js'

// Local facing +Z. Two-link poses keep both wrists on target independently
// of hip and shoulder motion. The stride advances in distance, not clock time.
const {abs,sin,cos,PI,sqrt,exp,min,max,atan2,hypot}=Math
const unit=t=>min(1,max(0,t))
const ease=t=>(t=unit(t),t*t*(3-2*t))
const mix=(a,b,t)=>a+(b-a)*t
const wrap=t=>atan2(sin(t),cos(t))
const contact=[.40,.52,.46,.58,.43,.49,.64,.73,.57,.48]
export const fallTime=style=>contact[style]??.45
// Steps per second for both the leg cycle and local footfall sounds. Open
// the stride during a sprint instead of just spinning the feet faster.
export const cadence=(speed,sprinting)=>min(speed,sprinting?9.25:7.1)/(.68+.114*min(speed,sprinting?9.25:6.65))
const size={hero:1,guard:1,runner:.975,heavy:1.066,ace:1.02,boss:1.14}
const V=T.Vector3
const down=new V(0,-1,0)
const restQ=new T.Quaternion(),rot=new T.Euler()
const d=new V(),pivot=new V(),axis=new V(),start=new V(),target=new V(),goal=new V()
function solve(proximal,distal,end,a,b,x,y,z){
  d.subVectors(target,start)
  const l=d.length()
  const reach=max(abs(a-b)+.001,min(l,a+b-.0002))
  if(l>.0001)d.multiplyScalar(1/l)
  else d.copy(down)
  const h=(reach*reach+a*a-b*b)/(2*reach)
  pivot.set(x,y,z)
  pivot.addScaledVector(d,-d.dot(pivot))
  if(pivot.lengthSq()<.00001)pivot.set(1,0,0)
  pivot.normalize().multiplyScalar(sqrt(max(.00001,a*a-h*h))).addScaledVector(d,h)
  proximal.position.copy(start)
  distal.position.addVectors(start,pivot)
  end.position.copy(start).addScaledVector(d,reach)
  proximal.quaternion.setFromUnitVectors(down,pivot.normalize())
  distal.quaternion.setFromUnitVectors(down,d.subVectors(end.position,distal.position).normalize())
}
function make(kind,geo,accessories,gunFinish){
  const bones=Array.from({length:J.length},()=>new T.Bone())
  const material=new T.MeshPhongMaterial({
    vertexColors:true,side:T.DoubleSide,specular:0x303647,shininess:37
  })
  const stain=new T.Vector4(0,0,0,0)
  // Every vertex is attached to one joint. Avoid four texture fetches per
  // matrix for the other three (zero-weight) channels in generic skinning.
  material.onBeforeCompile=shader=>{
    // Use the jacket's rest coordinates on both sides of the fabric.
    // A wet patch stays on the cloth through a fall, with no decal mesh.
    shader.uniforms.stain={value:stain}
    shader.vertexShader='uniform vec4 stain; varying vec3 vSpot;\n'+shader.vertexShader
    shader.vertexShader=shader.vertexShader
      .replace('#include <skinbase_vertex>',`
        vSpot=vec3(0.);
        #ifdef USE_SKINNING
        if(skinIndex.x==2.)vSpot.z=-1.;
        mat4 segment=bindMatrixInverse*getBoneMatrix(skinIndex.x)*bindMatrix;
        if(skinIndex.x==${J.body}. && stain.w>0.){
          float size=length(stain.xy);
          vSpot=vec3(dot(position.xz,stain.xy)/size-stain.z,position.y-stain.w,size);
        }
        #endif`)
      .replace('#include <skinnormal_vertex>',`
        #ifdef USE_SKINNING
        objectNormal=mat3(segment)*objectNormal;
        #endif`)
      .replace('#include <skinning_vertex>',`
        #ifdef USE_SKINNING
        transformed=(segment*vec4(transformed,1.)).xyz;
        #endif`)
    shader.fragmentShader='varying vec3 vSpot;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_begin>',planes('0.81'))
      .replace('#include <opaque_fragment>',`
      if(vSpot.z>0.){
        vec2 p=vSpot.xy/vSpot.z;
        p.y*=.86+.17*sign(p.y);
        float wet=length(p)+.115*sin(12.*p.x+4.*p.y)*sin(10.*p.y)+.061*sin(21.*p.x-14.*p.y);
        vec3 dye=vec3(.075,.001,.004)+outgoingLight*vec3(.28,.011,.021);
        dye*=.33+.67*smoothstep(.07,.43,wet);
        outgoingLight=mix(outgoingLight,dye,1.-smoothstep(.59,1.15,wet));
      }
      float edge=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
      float skin=vSpot.z<0.?smoothstep(.012,.28,diffuseColor.r-diffuseColor.b):0.;
      outgoingLight+=edge*mix(vec3(.055,.095,.161),vec3(.053,.021,.016),skin);
      outgoingLight+=skin*vec3(.036,.012,.007)*(1.-abs(normal.z));
      #include <opaque_fragment>`)
  }
  const mesh=new T.SkinnedMesh(geo,material)
  mesh.name='Wardrobe / '+kind
  // A fixed local bound includes the longest lunge and a flat fall.
  mesh.boundingSphere=new T.Sphere(new V(0,.78,0),4.2)
  mesh.add(bones[J.hips])
  for(let i=1;i<bones.length;i++){
    const parent=i===J.head||i===J.scarf?J.body:J.hips
    bones[parent].add(bones[i])
  }
  const skeleton=new T.Skeleton(bones)
  mesh.bind(skeleton,new T.Matrix4())
  mesh.scale.setScalar(size[kind]||1)
  const props=[new T.Mesh(accessories.get(0),gunFinish),new T.Mesh(accessories.get(4),gunFinish)]
  mesh.add(...props)
  return {kind,bones,material,mesh,skeleton,props,stain,epoch:0,cloth:clothing(kind,material)}
}
function restart(r,p){
  r.cloth.reset()
  r.performance=null
  r.speaking=0
  r.id=p.id
  r.seed=p.seed??0
  r.gait=r.seed*PI*2
  r.forward=0;r.strafe=0
  r.windup=0
  r.ready=p.alert||p.kind==='hero'?1:0
  r.lower=0;r.swap=0;r.gun=p.gun
  r.dead=false;r.done=false
  r.jab=0;r.left=false;r.kick=0
  r.running=r.sprint=0
}
const sides=[-1,1]
const inverse=new T.Quaternion(),parentQ=new T.Quaternion(),limbQ=new T.Quaternion()
const origin=new V(),wound=new V(),limbStart=new V(),nextJoint=new V()
function separateWaist(hips,body,cut){
  // The belt stays on the hips, while the jacket, sleeves and collar
  // travel with the upper cluster. Track both exposed edges for effects.
  cut.socket??=new V();cut.end??=new V()
  cut.upperQ??=new T.Quaternion();cut.lowerQ??=new T.Quaternion()
  body.localToWorld(cut.socket.set(0,.039,-.007))
  hips.localToWorld(cut.end.set(0,.1,0))
  body.getWorldQuaternion(cut.upperQ)
  hips.getWorldQuaternion(cut.lowerQ)
}
function separateHead(p,body,head,cut,scale){
  const skull=p.rag?.nodes[4]
  if(!skull?.rotation){head.scale.setScalar(0);return}
  const t=ease((deathAge(p)-p.rag.started)/(cut.duration+.22))
  const side=p.seed<.5?1:-1
  // A single tilt onto the cheek, held through the last small bounce.
  restQ.setFromEuler(rot.set(.23,p.yaw+side*.34,side*1.44,'YXZ'))
  limbQ.copy(skull.rotation).slerp(restQ,t)
  cut.end??=new V()
  cut.end.set(0,-.133*scale,0).applyQuaternion(limbQ).add(skull.p)
  body.worldToLocal(head.position.copy(cut.end))
  head.quaternion.multiplyQuaternions(body.getWorldQuaternion(inverse).invert(),limbQ)
}
function detach(r,p,cut){
  const {mesh,bones}=r,hips=bones[J.hips],body=bones[J.body]
  const {side,part}=cut,k=side>0?J.other:0
  if(part==='waist')return separateWaist(hips,body,cut)
  const arm=part==='arm',head=part==='head'
  const joint=(arm?J.arm:J.thigh)+k
  const scale=mesh.scale.x
  origin.copy(hips.position).multiplyScalar(scale).applyQuaternion(mesh.quaternion).add(mesh.position)
  parentQ.multiplyQuaternions(mesh.quaternion,hips.quaternion)
  if(head){
    wound.copy(bones[J.head].position).applyQuaternion(body.quaternion).add(body.position)
  }else wound.copy(bones[joint].position)
  wound.multiplyScalar(scale).applyQuaternion(parentQ).add(origin)
  cut.socket??=new V()
  cut.socket.copy(wound)
  if(head){
    if(cut.whole)separateHead(p,body,bones[J.head],cut,scale)
    else bones[J.head].scale.setScalar(0)
    return
  }
  // Move the three joints together in world space. The original sleeves,
  // shoes and hands stay bound to their own joints during the separate arc.
  const age=deathAge(p)
  const t=unit(age/cut.duration),after=max(0,age-cut.duration)
  const bounce=abs(sin(19*after))*exp(-10*after)
  const travel=t*(1.32-.32*t)
  const angle=cut.yaw+.24*cut.spin*travel
  const tilt=.13+(PI*.5-.13)*ease(t)+.14*bounce
  const h=mix(cut.y*scale,.115,t)+cut.apex*4*t*(1-t)+.18*bounce
  const y=max(h,.112+max(0,cos(tilt))*(arm?.62:.91)*scale)
  limbStart.set(cut.x+cut.dx*travel,y,cut.z+cut.dz*travel)
  cut.end??=new V()
  cut.end.copy(limbStart)
  inverse.copy(parentQ).invert()
  limbStart.sub(origin).applyQuaternion(inverse).multiplyScalar(1/scale)
  limbQ.setFromEuler(rot.set(tilt,angle,.17*sin(t*PI),'YXZ')).premultiply(inverse)
  const upper=bones[joint],lower=bones[joint+1],tip=bones[joint+2]
  upper.position.copy(limbStart);upper.quaternion.copy(limbQ)
  lower.position.copy(nextJoint.set(0,arm?-.318:-.442,0).applyQuaternion(limbQ)).add(limbStart)
  lower.quaternion.copy(limbQ).multiply(restQ.setFromEuler(rot.set(0,0,side*(.28+.45*sin(t*PI)))))
  tip.position.copy(nextJoint.set(0,arm?-.277:-.423,0).applyQuaternion(lower.quaternion)).add(lower.position)
  tip.quaternion.copy(lower.quaternion)
  if(!arm)tip.rotateY(side*1.45)
}
function animate(r,p,dt,time,items,gore,map,story){
  if(r.done&&p.dead&&r.gore===gore&&r.actor===p)return
  r.actor=p
  r.gore=gore
  const {bones,props,mesh,material,seed}=r
  const hero=p.kind==='hero',runner=p.kind==='runner',boss=p.kind==='boss'
  const courier=hero&&story
  const hips=bones[J.hips],body=bones[J.body],head=bones[J.head]
  const scarf=bones[J.scarf]
  const dead=p.dead,held=dead&&deathAge(p)<0,age=dead?max(0,deathAge(p)):0,kind=p.style|0
  const yaw=p.yaw
  const s=sin(yaw),c=cos(yaw)
  const speed=hypot(p.vx,p.vz)
  const recover=1-exp(-dt*15),follow=1-exp(-dt*21)
  if(p.gun!==r.gun){r.gun=p.gun;r.swap=1}
  const title=!!p.title
  const weapon=arsenal[p.gun]||arsenal[0]
  const long=weapon.model===2||weapon.model===3||weapon.type==='SMG',twin=weapon.model===4
  const cue=!dead&&p.dialogue
  const blade=p.gun===bladeID||!!p.bladeKind
  if(cue?.knife){
    if(!items.has('insert')){
      const knife=closeModel(1)
      items.set('insert',knife.geometry)
      knife.material.dispose()
    }
    props[0].geometry=items.get('insert')
    r.propId=-1
  }else if(!weapon.cast&&!blade&&(r.propId!==weapon.id||r.propParts!==p.visualParts)){
    r.propId=weapon.id;r.propParts=p.visualParts
    const key=p.visualParts?weapon.id+':'+p.visualParts:weapon.id
    if(!items.has(key))items.set(key,prop(weapon.id,p.visualParts))
    props[0].geometry=items.get(key)
    if(twin)props[1].geometry=props[0].geometry
  }
  props[0].visible=!!cue?.knife||cue?.raise!=null||!weapon.cast&&!blade&&!runner&&!p.civil&&!cue
  props[1].visible=!blade&&twin&&!p.civil&&!cue
  if(!dead){
    const move=unit(speed/2.4)
    const scale=move/max(speed,.01)
    r.forward=mix(r.forward,(p.vx*s+p.vz*c)*scale,follow)
    r.strafe=mix(r.strafe,(p.vx*c-p.vz*s)*scale,follow)
    r.running=mix(r.running,unit(speed/6.5),recover)
    r.sprint=mix(r.sprint,p.sprinting?move:0,recover)
    r.gait+=PI*dt*cadence(speed,p.sprinting)
    r.windup=mix(r.windup,p.tell?1:0,recover)
    r.ready=mix(r.ready,p.alert||hero?1:0,recover)
    // Drop onto the bent trailing leg, ride the heel, then push back up.
    // Keep the release smooth between co-op snapshots and in Focus.
    const low=!p.dash?0:courier?ease(p.dash/.2)*(1-ease((p.dash-.58)/.42)):sin(PI*p.dash)**.57
    r.lower=mix(r.lower,low,1-exp(-dt*(courier?(low>r.lower?68:35):50)))
    r.swap=max(0,r.swap-dt*4.6)
    if(p.recoil>r.kick+.17)r.left=!r.left
    r.jab=max(0,r.jab-dt*4)
    if(p.recoil>.8)r.jab=1
    r.kick=p.recoil
    r.done=false
  }
  // The shoulders take the initial shock in the current facing direction.
  // World-space joints take over before the legs leave their stance.
  const duration=fallTime(kind),t=unit(age/duration)
  const fold=kind===2,kneel=kind===7,sweep=kind===9
  const hand=p.cuts?.[0]?.side||(p.id%2===0?1:-1)
  const face=dead&&cos(p.fall-yaw)<0?-1:1
  const turn=dead?wrap(p.fall-yaw+(face<0?PI:0)):0
  const weight=ease(t*1.75)
  const rag=ease((t-.12)*1.41)
  const arc=sin(PI*t),pulse=sin(PI*ease(t))
  const ramp=kneel?ease((t-.45)/.55):sweep?ease(t*1.6):fold?t*t:t*(.38+.62*t)
  const after=max(0,age-duration)
  const rebound=abs(sin(25*after))*exp(-14*after)
  const settle=age>duration?sin(23*after)*exp(-10*after):0
  const phase=r.gait,cycle=cos(phase),move=min(1,hypot(r.forward,r.strafe))*(1-weight)
  const stride=move*cycle,stride2=cos(phase*2)*move
  const run=r.running*(1-weight),dash=r.lower*(1-weight)
  const drive=courier?dash:0
  const sprint=r.sprint*(1-weight)*(1-dash)
  const fb=r.forward*(1-weight),lr=r.strafe*(1-weight)
  const breath=sin(time*3.75+seed*8)*(1-move)*(1-weight)
  const counter=!dead&&!blade&&p.counterMove
  const incoming=!dead&&(p.brawl!=null||p.brawlFollow>0)
  const chamber=incoming&&p.brawl!=null?smooth(0,.24,WINDUP-p.brawl):0
  const punch=incoming?(p.brawl!=null?smooth(0,.18,.18-p.brawl):p.brawlFollow):0
  const slash=counter?closePose(r.rightCounter??={},1-p.swing,p):blade&&!dead&&!p.civil&&!cue?(r.blade??=katana(hips)).update(p,.012*breath+.028*stride):null
  if(!slash||counter)r.blade?.hide()
  const kick=slash?0:p.recoil*p.recoil*(1-weight)
  const ouch=p.hurt*p.hurt
  const load=unit(sin(PI*p.reload)*1.52)
  const ready=r.ready
  const bend=1-ready
  const wind=r.windup*(1-weight)
  const jab=runner?r.jab*(1-weight):0
  mesh.rotation.y=yaw+(slash?.spin||0)
  mesh.position.set(p.x,0,p.z)
  const drop=kneel?.56*ease(t*2.9)+.44*ease((t-.49)/.51):sweep?ease(t*1.67):fold?ease(t*1.42):ease(t)
  const force=slash?.force||0,weightShift=(slash?.weight||0)*(1-dash)
  const footwork=(slash?.step||0)*(1-dash)*(1-.8*move)
  const leg=slash?.leg||0,kicking=abs(leg)*(1-dash)
  const flinch=p.flinchTime>0?responses[p.flinch]:null
  const ageHit=1-(p.flinchTime||0)
  const shock=flinch?ease(ageHit/.16)*(1-ease((ageHit-.18)/.82))*(p.kind==='boss'?.37:p.kind==='heavy'?.68:1):0
  const recoilSide=shock*(p.flinchSide||1)
  const localHit=(p.flinchYaw||0)-yaw
  const dip=shock?flinch[0]*shock:0
  const elevation=.944-(slash?.drop||0)-dip-.27*(p.reaction||0)-.047*run-.032*move-.028*stride2+.005*breath-.425*dash-.046*drive-.024*wind-.034*ouch-.065*force-.052*weightShift
  hips.position.set(.029*stride+.045*footwork+(slash?.shift||0)+.083*sin(localHit)*shock,
    mix(elevation,.136,drop)+.034*rebound,(p.bladeKind>=5?.184:.092)*weightShift+.09*cos(localHit)*shock)
  axis.set(cos(turn),0,-sin(turn))
  hips.quaternion.setFromAxisAngle(axis,face*(PI*.5*ramp+.056*settle))
  if(sweep)hips.rotateZ(hand*arc*.14)
  const roll=.021*stride+.28*dash*lr-.112*lr+drive*(.15*lr-.09*fb)-.07*ouch*hand-(slash?.bank||0)
  const pitch=title?-.033+.012*breath:.112+.163*fb+.052*run+(.112*sprint-.37*dash-.16*drive)*fb-.11*kick+.021*breath-.107*ouch+.138*jab+.164*force+.56*(p.reaction||0)
  const castTwist=weapon.cast&&!dead&&!counter?(p.castSide||-1)*.32*sin(PI*(p.castBeat||0)):0
  const twistBody=slash?slash.turn:title?.226+.015*breath:.105+(.075+.045*sprint)*stride-.09*lr-.235*load+.15*ouch*hand+castTwist
  body.position.set(0,0,0)
  body.rotation.set(
    mix(pitch,-face*.018,weight)+face*(kneel?.36:fold?-.46:-.12)*pulse+settle*.08,
    mix(twistBody,.032*hand,weight)+hand*arc*.108,
    mix(roll,.07*hand,weight)+hand*arc*(kind===4?.29:.125),
    'ZXY')
  if(slash){
    body.rotation.x+=slash.lean||0
    if(counter)closePose(r.leftCounter??={},1-p.swing,p,0,true)
    else r.blade.fit(body.quaternion)
  }
  if(incoming){
    body.rotation.y+=.57*chamber*(1-punch)-.61*punch
    body.rotation.x+=.28*punch-.12*chamber*(1-punch)
    hips.position.z+=.14*punch
  }
  if(shock){
    body.rotation.x+=shock*(flinch[1]+.13*cos(localHit))
    body.rotation.y+=recoilSide*flinch[3]
    body.rotation.z+=recoilSide*flinch[2]-.16*sin(localHit)*shock
  }
  head.scale.setScalar(r.mesh.geometry.userData.expression?(p.variant==='young'?1.25:1.145):p.variant==='young'?1.16:1)
  head.position.set(0,p.variant==='young'?.604:.596,.007)
  head.rotation.set(
    mix(title?-.043+.033*breath:-pitch*.65+.047+.05*wind+.07*load,-.062*face,weight)+.26*pulse+.12*settle,
    mix(title?(p.operator!=null?-.57:-.79)+.124*sin(time*.74):-twistBody+.04*breath,hand*(.42+.48*seed),rag),
    mix(title?-.069+.016*sin(time*1.4):-roll*.8+.11*ouch*hand,.14*hand,weight)-pulse*.242*hand,'ZXY')
  if(shock){
    head.rotation.x+=shock*flinch[4]
    head.rotation.y+=recoilSide*flinch[3]*.74
    head.rotation.z+=recoilSide*flinch[2]*.82
  }
  const resident=p.civil&&['june','inez','kit','ox'].includes(p.variant)
  const beat=time*(p.variant==='ox'?2.1:3.3)+seed*9
  const acting=cue?act(r,cue,dt,time,hips,body,head):null
  if(cue?.snap!=null){
    const {snap,fold,fall=0}=cue
    body.rotation.x+=.47*fold-.25*snap
    head.rotation.x+=.21*fold-.28*snap
    head.rotation.z+=.12*snap
    hips.rotation.x-=fall*1.26
    hips.position.y-=fold*.59+fall*fall*3.2
  }
  if(cue?.reach!=null){
    body.rotation.y+=(cue.reach-2*(cue.alternate||0))*.44
    body.rotation.x+=.21*cue.reach
  }
  if(!acting)r.performance=null
  if(resident&&!acting){
    r.speaking=mix(r.speaking,p.speaking?1:0,1-exp(-dt*7))
    head.rotation.x+=-.089+.049*r.speaking*sin(beat*1.37)
    head.rotation.y+=.061*sin(beat*.51)+r.speaking*.089*sin(beat*.93)
    head.rotation.z+=.058*sin(beat*.43)*(.43+r.speaking)
  }
  scarf.position.set(.056,.585,-.16)
  scarf.rotation.set(
    mix(title?.69+.109*breath:.094+.53*fb+.265*run+.063*stride2+.535*dash,-.52,weight),
    .09*arc+.12*stride,mix(title?.28+.125*sin(time*2.3):-.18+.29*breath-.9*lr+.21*stride,-hand*.62,weight))
  if(resident){
    scarf.quaternion.copy(head.quaternion)
    scarf.position.copy(head.position)
    scarf.position.y-=.005*r.speaking*abs(sin(beat*3.8)*cos(beat*.72))
  }
  for(const side of sides){
    const k=side<0?0:J.other
    const same=side===hand
    const swing=side*cycle,heel=max(0,-sin(phase)*side)
    const tail=bones[J.tail+k]
    tail.rotation.set(
      mix(.012+.14*run+.37*max(0,fb)+.64*dash+.156*max(0,-swing*move),face<0?-.53:-.18,rag)+pulse*.27,
      -.039*side*run,mix(side*(.126+.131*run)-.263*lr,.171*side,rag))
    // Turn relative to the travel direction when strafing, with the knee
    // following the shoe. The planted half-cycle has no artificial lift.
    const travel=atan2(lr,abs(fb)+.12)*(fb<-.2?-1:1)
    const ahead=(.265+.204*run+.088*sprint)*swing
    const heelY=heel**1.5*(.131+.19*run+.041*sprint)*move
    const stance=side*((p.bladeKind===4?.235:p.bladeKind?.195:.151)+.019*move+.065*weightShift)
    const plant=max(0,side*footwork),back=max(0,-side*footwork)
    const split=side*(.123+.028*run)
    const reach=side<0?.727+.064*drive:-.294-.033*drive
    const ankle=side<0?.121:.107
    const legSpread=kind===4||fold||sweep||kneel
    start.set(.096*side,-.015,.0)
    target.set(
      mix(stance+lr*ahead,split+lr*reach,dash)-hips.position.x,
      mix(.093+heelY+.046*sin(PI*plant)+.026*back,ankle,dash)-hips.position.y,
      mix(.142*side*(1-move)+fb*ahead,fb*reach,dash)-hips.position.z+.18*plant-.052*back)
    goal.set(
      side*(same&&legSpread?.563:.13+seed*.157)+(kind===1?.24*hand:0),
      same&&legSpread?-.394:same?-.86+.057*seed:-.901,
      -face*(.007+arc*(same?.31:.09)+.045*settle))
    target.lerp(goal,kneel?ease((t-.42)*1.94):rag)
    if(acting)target.x-=acting.shift
    const raised=side*leg>0?kicking:0
    let kneeYaw=travel+side*.16+(slash?.turn||0)*.25
    if(raised){
      target.lerp(axis.set(slash.footX,slash.footY,slash.footZ),raised)
      kneeYaw=mix(kneeYaw,atan2(slash.footX,slash.footZ),raised)
    }else if(kicking){
      // Plant the support foot under the shifted center of mass.
      target.x=mix(target.x,side*.075,kicking)
      target.z=mix(target.z,-.09,kicking)
      target.y=mix(target.y,.09-hips.position.y,kicking)
      kneeYaw-=slash.pivot
    }else if(shock){
      target.x+=shock*side*.084
      target.z+=side*recoilSide*flinch[3]*.31
    }
    solve(bones[J.thigh+k],bones[J.shin+k],bones[J.shoe+k],.449,.433,
      mix(sin(kneeYaw),side,rag),raised*1.9,mix(cos(kneeYaw),-face*.035,rag))
    const toe=mix(.84*heelY-.072*swing*move,side<0?-.36:0,drive)
    bones[J.shoe+k].rotation.set(
      mix(mix(toe,slash?.toe||0,raised),-face*.26+.27*settle,rag),
      mix(kneeYaw,side*(.97+seed*.42),rag),mix(.037*lr,face*.29,rag),'YXZ')

    // Main and support wrists are independent during loading, swapping,
    // twin-fire alternation and the runners' lunging attack.
    const right=side===-1,main=right||twin
    const held=twin?(r.left!==right?1:.19):1
    const recoil=kick*held*(weapon.model===5?1.35:weapon.type==='LMG'?.78:1)
    // The fall solver expects its original shoulder span at handoff.
    const sh=dead?(hero?.189:p.kind==='heavy'?.241:.216):
      hero?.178:resident&&(p.variant==='june'||p.variant==='inez')?.165:p.kind==='heavy'?.23:.193
    start.set(side*sh,.489,.026).applyQuaternion(body.quaternion)
    const toss=sin(p.reload*PI*1.8)
    const sideShift=twin?.204*side:right?-.109:-.028
    const extension=long?(right?.408:.621):twin?.605:(right?.61:.566)
    const weaponWeight=weapon.type==='LMG'?.082:weapon.type==='Combat rifle'?.04:0
    target.set(
      sideShift+.014*stride+dash*side*.061+.086*load+.051*lr,
      .456-weaponWeight+.01*stride2+.019*breath+recoil*.066+.067*wind+.042*fb-.05*(!main)-.17*bend-.34*r.swap,
      extension+.024*fb-recoil*.084-.211*load-.061*bend-.09*r.swap)
    const gesture=resident&&!acting?r.speaking*(right===(p.variant==='june'||p.variant==='kit')?.83+.15*sin(beat*.7):.23+.19*cos(beat*.81)):0
    // In the station, let the wrist hang below the hip and the elbow
    // fold behind the ribs. Preserve the reach of each dialogue gesture.
    if(p.civil||acting)target.set(
      side*(sh+.045-gesture*(.074+.048*sin(beat*.66))+.004*breath),
      -.082+.007*breath+.034*move+gesture*(.409+.059*cos(beat*1.3)),
      .062+stride*(.186+.119*sprint)*side+gesture*(.323+.053*sin(beat)))
    else if(title&&p.operator!=null)target.set(right?-.348:.244,right?.463+.018*breath:-.075,right?.234:.085)
    else if(title)target.set(right?-.126:.202,right?.51+.014*breath:-.075,right?.358:.085)
    if(weapon.cast&&!dead&&!counter){
      // Alternating exosuit casting: active hand snaps forward with form-distinct trajectory,
      // while the off-hand stays tucked athletically near ribs (no simultaneous air push-ups).
      const beat=p.castBeat||0
      const thrust=sin(PI*min(1,beat*1.25))
      const lead=side===(p.castSide||-1)
      const shForm=p.castShape??weapon.shape
      if(lead){
        const sweep=(shForm===0||shForm===8)?0:(shForm===7||shForm===3)?.12*thrust:.09*sin(PI*beat)
        const liftCast=(shForm===7||shForm===3)?.16*thrust-.12*(1-beat):(shForm===11)?.26*thrust:.18*thrust
        target.set(
          side*(.22-.09*thrust+sweep),
          .34+liftCast+.015*breath,
          .24+.42*thrust+.06*beat
        )
      }else{
        // Chambered defensive off-hand counter-balance near ribs/hip
        target.set(
          side*(.25+.04*thrust),
          .21-.05*thrust+.015*breath,
          .14-.06*thrust
        )
      }
    }
    if(acting)handTarget(acting,side,target)
    else if(load&&!main){
      target.x+=.085*load
      target.y-=.184*load+.086*toss
      target.z-=.097*toss
    }
    if(cue?.raise!=null&&right){
      const a=cue.raise
      target.set(-.16+.13*a,-.02+(.02+cue.height)*a,.23+.375*a-.063*cue.kick)
    }else if(cue?.grab!=null){
      const a=cue.reach,g=cue.grab
      if(right)target.set(-.26+.26*a,.135+.18*a,.13-.13*g+.45*a)
      else target.set(.21-.14*g,.03+.46*g,.12+.514*g)
    }else if(cue?.clutch!=null){
      const a=cue.clutch
      target.set(side*(.245-.196*a),.02+(.25+side*.04)*a,.09+.125*a)
    }else if(cue?.reach!=null){
      const a=cue.both?cue.reach:right?cue.reach-(cue.alternate||0):cue.alternate||0
      const ready=cue.knife?.15:.38
      target.set(side*(.19-(cue.push?.056:.142)*a),ready+(cue.push?.025:cue.knife?.19:.225)*a,.19+.397*a)
    }
    if(counter){
      const pose=right?r.rightCounter:r.leftCounter
      target.set(pose.x,pose.y,pose.z)
      if(long&&!right){
        // Keep the support hand on the moving prop.
        const q=r.rightCounter
        target.set(q.x+.33*sin(q.yaw),q.y-.33*sin(q.pitch),q.z+.33*cos(q.yaw))
      }
    }else if(slash)r.blade.palm(target,right)
    else if(runner){
      const swingArm=.215*stride*side
      target.set(side*.169-right*jab*.051,
        .235+.125*run-.069*stride*side+.178*wind+.127*jab,
        .271-swingArm+(right?.43*jab-.237*wind:.18*wind-.12*jab))
    }
    if(incoming){
      const prep=chamber*(1-punch)
      target.lerp(goal.set(right?-.32:.33,right?.33:.56,right?.15:.11),prep)
      target.lerp(goal.set(right?-.27:.075,right?.31:.49,right?.1:.72),punch)
    }
    if(shock){
      target.x+=side*flinch[5]*shock+.16*recoilSide*flinch[3]
      target.y-=shock*(.15+side*.08*p.flinchSide)
      target.z-=abs(flinch[5])*.94*shock
    }
    const stretched=(kind===1||kind===3||sweep)&&same
    const crossed=(fold||kind===4||kneel)&&!same
    goal.set(side*(crossed?.033:stretched?.535:(same?.47:.542)+seed*.212)+pulse*.159*side,
      stretched?.552:crossed?.17:(same?.16:-.171)+seed*.079,
      -face*(crossed?.187:-.043+.028*seed)-pulse*face*(same?.337:.122)-.19*settle*face)
    target.lerp(goal,ease(t*1.22))
    const bendHint=side*(acting?.22+.39*acting.gesture:p.civil?.22+.26*gesture:title?.25:p.bladeKind===4?.88+.16*wind:p.bladeKind?.68+.16*wind:.54+.16*wind)
    const apart=stretched?1:same?.8:.16
    solve(bones[J.arm+k],bones[J.wrist+k],bones[J.hand+k],.32,.29,
      mix(bendHint,side*apart,rag),mix(p.bladeKind===4?-.68:-1,stretched?.04:same?-.19:-.99,rag),mix(p.civil||acting?-.82:p.bladeKind===4?-.36:-.23,-face*.05,rag))
    bones[J.hand+k].rotation.set(
      mix(title?(right?-.94+.044*breath:.92):(main?-.19*recoil-.68*load+.66*r.swap+.56*bend:.15)-.012*wind,-face*.347,rag),
      mix(title?(right?(p.operator!=null?-.92:-.03):.38):twin?side*.032:0,side*1.48,rag),
      mix(title?(right?.053:-.19):(right?.25:-.25)*load,.813*side+.26*settle,rag),'YXZ')
    if(slash){
      const wrist=counter?(right?r.rightCounter:r.leftCounter):r.blade.wrist(right)
      bones[J.hand+k].rotation.set(wrist.pitch,wrist.yaw,side*.29+(wrist.roll||0),'YXZ')
    }
    else if(incoming&&right)bones[J.hand+k].rotation.x+=.81*Math.max(chamber,punch)
    else if(cue?.raise!=null&&right)bones[J.hand+k].rotation.set(1.01*(1-cue.raise)-.21*cue.kick,.05,-.04,'YXZ')
    else if(cue?.reach!=null)bones[J.hand+k].rotation.set(cue.knife?.36-.52*cue.reach:-.54,0,0,'YXZ')
    else if(acting)palm(acting,side,bones[J.hand+k])
    else if(p.civil)bones[J.hand+k].rotation.set(-.18-gesture*1.33-.26*stride*side,-side*gesture*.39,-side*gesture*.89,'YXZ')
    // Free the hand as soon as the actor starts reaching for support.
    const item=props[right?0:1]
    if(weapon.cast&&!dead&&!title){
      if(!r.palms){
        const spark=new T.Mesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:weapon.tint}))
        r.palms=[spark,spark.clone()]
        mesh.add(...r.palms)
      }
      const spark=r.palms[right?0:1],power=(p.castBeat||0)*(p.castSide===side?1:.36)
      spark.visible=true;spark.material.color.setHex(weapon.tint)
      spark.position.copy(bones[J.hand+k].position).applyQuaternion(hips.quaternion).add(hips.position)
      spark.position.z+=.075
      spark.scale.setScalar(.039+.013*sin(time*8+side)+.076*power)
      spark.rotation.set(time*2,side*time*5,power)
    }else if(r.palms)r.palms[right?0:1].visible=false
    if(item.visible){
      item.scale.setScalar(cue?.raise!=null?.76:cue?.knife?.64:1)
      const handBone=bones[J.hand+k]
      item.quaternion.multiplyQuaternions(hips.quaternion,handBone.quaternion)
      item.position.copy(handBone.position).applyQuaternion(hips.quaternion).add(hips.position)
      if(dead){
        const loose=ease(age/.426)
        item.position.lerp(goal.set(side*(.893+.26*seed),.041+.19*rebound,.49*face*hand),loose)
        restQ.setFromEuler(rot.set(0,side*(.73+.92*seed),PI*.5*side,'YXZ'))
        item.quaternion.slerp(restQ,loose)
      }
    }
  }
  if(!dead)r.cloth.pose(mesh,bones,time,dt,seed)
  else if(!r.dead)r.cloth.reset()
  if(dead&&!held&&(!hero||p.impactScale!=null)&&map){
    p.rag??=new Ragdoll(r,p,map)
    p.rag.pose(r,age,gore)
  }
  if(dead&&gore&&p.bleedTime){
    const size=(.093+.078*p.impactScale)*(.44+.56*ease(age/1.25))
    r.stain.set(cos(p.fall-yaw)*size,-sin(p.fall-yaw)*size,(p.exitBias??0)*.78,.332+.083*seed)
  }else r.stain.w=0
  if(dead&&!held&&gore&&p.cuts)for(const cut of p.cuts)detach(r,p,cut)
  r.dead=dead
  r.done=dead&&age>=(p.rag?.restAt??1.95)
  // Preserve a rim on dark tailoring. A short warm response follows impact.
  material.emissive.setRGB(.004+.36*ouch+.057*wind,.005+.067*ouch+.006*wind,.009+.025*ouch)
}
const deathTint=new T.Color()
// Elemental death look: tints and dims the body after animate() has run.
function deathLook(r,p){
  const fx=p.deathFx,m=r.material
  if(!fx){
    if(r.deathLook){r.deathLook=false;r.mesh.visible=true;m.color.setRGB(1,1,1);m.opacity=1;m.transparent=false}
    return
  }
  const look=bodyLook(fx,p.age-fx.born),glow=deathTint.set(look.glow)
  r.deathLook=true
  m.color.setRGB(1,1,1).lerp(deathTint.set(look.tint),look.ta)
  m.emissive.setRGB(.004+glow.r*look.ga,.005+glow.g*look.ga,.009+glow.b*look.ga)
  m.opacity=look.alpha;m.transparent=look.alpha<1
  r.mesh.visible=!look.hide
}
export function cast(scene){
  // Each shared prop mesh is built once, only if it appears on screen.
  const gunFinish=firearmMaterial()
  const suits=new Map(),items=new Map([[0,prop(0)],[4,prop(4)]])
  const live=new Map(),free=[]
  let epoch=0
  function retire(r){
    scene.remove(r.mesh)
    r.actor=null
    live.delete(r.id)
    free.push(r)
  }
  return {
    draw(actors,dt,time,gore=true,map,story,localFocus=false){
      epoch++
      for(const p of actors){
        if(p.offstage)continue
        const look=p.outfit||p.variant||p.kind
        const framed=!!p.dialogue&&!p.dead
        // A performer owns the moving vertices in its portrait. Keep the
        // shared gameplay suits untouched when two players look alike.
        const mask=p.raven?'raven':p.kind==='hero'&&!p.civil&&!framed&&!p.outfit?({party1:'specter',party2:'grin',party3:'tower'})[p.variant]||'hale':null
        const outfit=p.operator!=null?'op-'+p.operator+'-'+p.skin:p.elite?look+'-elite'+p.elite:p.raven?'talk/raven':mask|| (framed?'talk/'+p.id+'/'+look:look)
        if(!suits.has(outfit))suits.set(outfit,suit(p.kind,p.variant,p.duel,framed,mask,framed,p.operator,p.skin,p.elite))
        let r=live.get(p.id)
        if(r&&r.kind!==p.kind){retire(r);r=null}
        if(!r){
          const i=free.findIndex(a=>a.kind===p.kind)
          if(i!==-1)r=free.splice(i,1)[0]
          else r=make(p.kind,suits.get(outfit),items,gunFinish)
          restart(r,p)
          live.set(p.id,r)
          scene.add(r.mesh)
        }else if((r.dead&&!p.dead)||r.seed!==p.seed)restart(r,p)
        r.mesh.geometry=suits.get(outfit)
        if(p.kind==='boss')r.mesh.scale.setScalar(p.duel?.warlord?1.34+.014*p.duel.asc:size.boss)
        r.mesh.material=framed?(r.portrait??=r.cloth.dress(cinemaMaterial())):r.material
        if(p.operator===7)r.mesh.material=r.voidMat??=new T.MeshBasicMaterial({color:0,side:T.DoubleSide})
        if(framed)r.portrait.wound.value=gore?p.dialogue.stain||0:0
        r.epoch=epoch
        animate(r,p,max(0,min(.08,dt*(localFocus&&p.kind!=='hero'?.42:1))),time,items,gore,map,story)
        deathLook(r,p)
        if(p.deployUntil>time)r.mesh.position.y=8*Math.max(0,(p.deployUntil-time-.42)/.68)**2
      }
      for(const r of live.values())if(r.epoch!==epoch)retire(r)
    },
    dispose(){
      for(const r of live.values())retire(r)
      for(const r of free){r.palms?.[0].material.dispose();r.palms?.[0].geometry.dispose();r.blade?.dispose();r.skeleton.dispose();r.material.dispose();r.portrait?.dispose();r.voidMat?.dispose()}
      for(const g of suits.values())g.dispose()
      gunFinish.dispose()
      for(const g of items.values())g.dispose()
      free.length=0;suits.clear();items.clear()
    }
  }
}
