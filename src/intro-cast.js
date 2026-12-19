import * as T from 'three'
import {J,suit} from './wardrobe.js'
import {cinemaMaterial} from './cinema-material.js'
import {clothing} from './cloth.js'
import {carX,carZ,exitPose,exitHand,exitShoe} from './intro-exit.js'
import {V,PI,sin,cos,abs,min,max,ease,ramp,mix,SetPiece} from './intro-art.js'

const down=V(0,-1,0),axis=V(),perp=V(),root=V(),end=V(),elbow=V(),inv=new T.Quaternion()
// The sidewalk ends at the same mark and facing as the playable prologue.
export const turnEnd=55.3
const turnStart=54.42
const turnAngle=PI+Math.atan2(-6.46+.075,-.2+2.62)
// In this mesh all segments share the hip's reference frame. Solve knee
// and elbow positions from planted feet and the two hand contact targets.
function bend(bones,j,a,b,nx,ny,nz){
  axis.subVectors(end,root)
  const l=min(a+b-.00002,max(abs(a-b)+.002,axis.length()))
  axis.normalize()
  const m=(l*l+a*a-b*b)/(2*l)
  perp.set(nx,ny,nz)
  perp.addScaledVector(axis,-perp.dot(axis)).normalize()
  elbow.copy(root).addScaledVector(axis,m).addScaledVector(perp,Math.sqrt(max(0,a*a-m*m)))
  end.copy(root).addScaledVector(axis,l)
  bones[j].position.copy(root);bones[j+1].position.copy(elbow);bones[j+2].position.copy(end)
  bones[j].quaternion.setFromUnitVectors(down,axis.subVectors(elbow,root).normalize())
  bones[j+1].quaternion.setFromUnitVectors(down,axis.subVectors(end,elbow).normalize())
}

// Each key describes the airborne ankle in a running stride, from toe-off
// to the next landing. The heel folds back, passes under the hip as the
// knee drives forward, then comes down already travelling backwards.
// Columns: cycle, forward, height, pitch, and their three tangents.
const flight=[
  [.30,-.415,.187,.57,-1.28,.73,7.12],
  [.45,-.61,.458,1.34,0,1.99,1.69],
  [.58,-.404,.613,1.31,2.37,0,-2.42],
  [.73,.094,.461,.63,3.7,-1.47,-5.21],
  [.89,.389,.179,.016,0,-1.45,-1.38],
  [1,.263,.104,0,-2.52,0,0]
]
function sprintFoot(cycle,length,height,effort){
  let forward,y,pitch
  if(cycle<.3){
    // World distance cancels the moving hip while the shoe is planted.
    // Finish the push by rotating about the ball of the foot.
    pitch=.57*(max(0,cycle-.18)/.12)**1.5
    forward=(.263-2.52*cycle)+.18*(1-cos(pitch))+.091*sin(pitch)
    y=.013+.091*cos(pitch)+.18*sin(pitch)
  }else{
    let i=1
    while(cycle>flight[i][0])i++
    const a=flight[i-1],b=flight[i],h=b[0]-a[0],u=(cycle-a[0])/h
    const blend=u*u*(3-2*u),from=u*(1-u)**2*h,to=-u*u*(1-u)*h
    forward=mix(a[1],b[1],blend)+from*a[4]+to*b[4]
    y=mix(a[2],b[2],blend)+from*a[5]+to*b[5]
    pitch=mix(a[3],b[3],blend)+from*a[6]+to*b[6]
  }
  end.z=mix(end.z,forward*length/2.52,effort)
  end.y=mix(end.y,y-height,effort)
  return pitch
}

// Drive the upper arms directly. Elbows stay bent through the backswing
// and fold a little tighter as the hands rise towards the collarbone.
const upper=V(),fore=V()
function sprintArm(bones,k,side,drive,effort){
  const swing=.183+.878*drive,curl=swing-1.63+.218*drive
  upper.set(side*.167,-cos(swing),-sin(swing)).normalize()
  fore.set(side*(-.26+.15*drive),-cos(curl),-sin(curl)).normalize()
  const arm=bones[J.arm+k],wrist=bones[J.wrist+k]
  arm.quaternion.slerp(inv.setFromUnitVectors(down,upper),effort)
  wrist.quaternion.slerp(inv.setFromUnitVectors(down,fore),effort)
  wrist.position.copy(root).addScaledVector(upper.copy(down).applyQuaternion(arm.quaternion),.32)
  bones[J.hand+k].position.copy(wrist.position).addScaledVector(fore.copy(down).applyQuaternion(wrist.quaternion),.29)
  bones[J.hand+k].rotation.x=mix(bones[J.hand+k].rotation.x,curl+.89,effort)
}

// A brief fan of rainwater anchors each footfall. Use the same travelled
// distance as the ankle, so a pause or seek needs no particle simulation.
function spray(parent){
  const geo=new T.BufferGeometry()
  const points=new T.BufferAttribute(new Float32Array(16*6),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',points)
  const mist=new T.LineSegments(geo,new T.LineBasicMaterial({
    transparent:true,depthWrite:false,color:0x87c8ed,blending:T.AdditiveBlending
  }))
  mist.frustumCulled=false
  parent.add(mist)
  return (cycle,length,run)=>{
    const foot=Math.floor(cycle*2),phase=cycle-.5*foot
    mist.visible=run>.61&&phase<.46
    if(!mist.visible)return
    const side=foot%2?-1:1
    mist.material.opacity=.46*ease(run,.61,1)*(1-ease(phase,.15,.45))
    for(let i=0;i<16;i++){
      const angle=i*2.4+foot
      const u=ramp(phase,i*.004,.22+(i%5)*.053)
      const radius=.081+(.165+.038*(i%4))*u
      const x=.09*side+radius*cos(angle)
      const y=.026+(.24+.062*(i%5))*u*(1-u)
      const z=.285-phase*length-.198*u+radius*sin(angle)
      points.setXYZ(i*2,x,y,z)
      points.setXYZ(i*2+1,x+.012*cos(angle),y+.024*(1-2*u),z-.014+.014*sin(angle))
    }
    points.needsUpdate=true
  }
}

function playerDeck(hand){
  const b=new SetPiece(hand,-.016,.047,.034)
  b.box(0,0,0,.133,.159,.045,0x141728)
  b.box(0,.001,.023,.119,.131,.012,0xa6b6bb)
  b.box(0,.005,.031,.109,.088,.004,0x272039)
  b.box(0,.005,.034,.101,.061,.004,0xa92634)
  for(const x of [-.023,.023]){
    b.cyl(x,.005,.037,.013,.003,0x231723,PI/2)
    b.cyl(x,.005,.04,.008,.005,0xd8d0c9,PI/2)
  }
  for(let j=0;j<7;j++)b.box(-.048+j*.012,-.053,.034,.004,.011,.003,0x101024)
  b.box(.047,-.054,.036,.015,.008,.004,0xff4946,2)
  b.box(-.049,.081,0,.017,.011,.027,0xf62b37)
  b.box(-.021,.081,0,.018,.01,.027,0xb8c1cc)
  b.box(0,.081,0,.018,.01,.027,0xb8c1cc)
  b.box(.021,.081,0,.018,.01,.027,0xb8c1cc)
  return b.finish()
}

function actor(scene,kind,variant,footstep){
  const mesh=new T.SkinnedMesh(suit(kind,variant,null,false,kind==='hero'?'raven':null,true),cinemaMaterial())
  const bones=Array.from({length:J.length},()=>new T.Bone())
  mesh.add(bones[0])
  for(let i=1;i<bones.length;i++)bones[(i===J.head||i===J.scarf)?J.body:J.hips].add(bones[i])
  mesh.bind(new T.Skeleton(bones),new T.Matrix4())
  mesh.frustumCulled=false
  scene.add(mesh)
  const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({
    color:0x03040d,transparent:true,opacity:.62,depthWrite:false
  }))
  shadow.rotation.x=-PI*.5
  scene.add(shadow)
  const lead=kind==='hero',hip=bones[J.hips],body=bones[J.body],head=bones[J.head]
  const splash=spray(mesh)
  let lastContact=-1
  const cloth=clothing(kind,mesh.material)
  let lastPose=0
  const deck=lead?playerDeck(bones[J.hand]):null
  const seatTarget=V()
  const toRig=v=>v.sub(mesh.position).applyQuaternion(inv.copy(mesh.quaternion).invert()).sub(hip.position)
  function pose(t,x,z,yaw,motion,distance,look,pitch,reach=0,strideLength=0,drive=0,seat=null){
    if(deck){
      deck.visible=t>18.72&&t<38.14
      deck.rotation.set(.047,.321,.132)
    }
    mesh.position.set(x,0,z);mesh.rotation.y=yaw
    const cycle=strideLength?distance/strideLength:0
    const phase=strideLength?cycle*2*PI:distance*PI/(lead?1.347:.76)
    const heel=sin(phase)*motion,swing=cos(phase+(strideLength?.48:0)),step=swing*motion
    const breathe=sin(3.42*t+x*.11)
    const run=strideLength?motion:0
    splash(cycle,strideLength,run)
    const contact=Math.floor(cycle*2)
    if(run>.61&&contact!==lastContact)footstep?.(t,lead?0:variant?2:1,contact%2,run)
    lastContact=contact
    const dip=strideLength?.041+.045*cos(2*phase-1.7):.062+.039*cos(2*phase)
    const seated=seat?1-seat.walk:0
    const turn=lead?ease(t,turnStart,turnEnd):0
    const plant=sin(PI*turn)
    const height=mix(.935-motion*dip+.005*breathe-.03*drive-.065*plant,seat?.height??0,seated)
    hip.position.set(.019*step,height,strideLength?0:.019*heel)
    shadow.position.set(x,.021,z)
    shadow.scale.set(.411+.17*motion,.297,1)
    shadow.material.opacity=.62-.19*run*ease(height,.88,.94)
    if(seated)shadow.material.opacity*=seat.stand
    body.rotation.set(.018+.056*motion+(lead?.245:.271)*run+.145*drive+.17*reach+.084*turn,
      (.163+.115*run)*step+(lead?.055:-.08)*(1-run)+look*.28*run+.24*plant,.026*heel-.047*step*run-.07*plant,'ZXY')
    if(seated)body.rotation.set(mix(body.rotation.x,seat.stoop,seated),
      mix(body.rotation.y,-seat.side*.34*sin(PI*seat.turn),seated),
      seat.side*.13*seat.lean*seated,'ZXY')
    head.position.set(0,.596,.007)
    head.rotation.set(pitch+.028*breathe-.254*run-.089*drive-.54*body.rotation.x*seated,look+.031*sin(2.2*t)-body.rotation.y,-.021*step-.063*reach,'ZXY')
    bones[J.scarf].position.set(.056,.585,-.157)
    bones[J.scarf].rotation.set(.376+.571*run+.132*sin(t*4.71),-.32*run+.093*breathe,.26+.24*sin(t*2.56)+.12*step)
    for(const side of [-1,1]){
      const k=side>0?J.other:0
      const s=step*side,lift=max(0,-heel*side)
      bones[J.tail+k].rotation.set(.053+.59*run+.15*motion*max(0,-s)+.06*heel*side*run,-.038*run*side,.181*side+.051*step)
      root.set(.096*side,-.015,0)
      end.set(side*(.149-.064*motion),.104+lift*.18-height,.072*side*(1-motion)+s*.307)
      let shoePitch=lift*.83-.063*s
      let shoeYaw=side*(.123-.083*run)
      if(turn){
        // Transfer weight one foot at a time. Keep the other heel on its
        // pavement mark while the hip turns through the step.
        const u=side>0?ease(t,turnStart,54.855):ease(t,54.855,turnEnd)
        const arc=sin(PI*u)
        seatTarget.set(x-side*(.149+.051*arc),.104+.083*arc,z+side*mix(-.072,.208,u))
        end.copy(toRig(seatTarget))
        shoePitch=.22*arc
        shoeYaw+=turnAngle*(u-turn)
      }
      if(strideLength){
        const leg=cycle+(side>0?0:.5)
        shoePitch=mix(shoePitch,sprintFoot(leg-Math.floor(leg),strideLength,height,run),run)
      }
      if(seated){
        shoePitch=mix(shoePitch,exitShoe(seat,side,seatTarget),seated)
        end.lerp(toRig(seatTarget),seated)
      }
      bend(bones,J.thigh+k,.449,.433,side*.093,.88*seated,1)
      bones[J.shoe+k].rotation.set(shoePitch,shoeYaw,0,'YXZ')
      root.set((lead?.189:.216)*side,.489,.021).applyQuaternion(body.quaternion)
      end.set(side*.248,-.062+.033*breathe-.067*s,.067-.302*s)
      if(seated){
        exitHand(seat,side,seatTarget)
        end.lerp(toRig(seatTarget),seated)
      }
      // The only hand contact in the courier's run is the sealed mail.
      if(lead&&side<0&&reach>0){
        const draw=ease(t,9.95,11.4)
        const contact=V(12.137,1.294+draw*.071,1.51+draw*.407)
        contact.sub(mesh.position).applyQuaternion(inv.copy(mesh.quaternion).invert()).sub(hip.position)
        end.lerp(contact,reach)
      }
      if(turn){
        end.x+=side*(.048*plant-.058*turn)
        end.y+=(side>0?.038:.193)*turn+.083*plant
        end.z+=(side>0?.149:.003)*turn-.113*side*plant
      }
      if(lead&&side<0&&t>12.4&&t<39.55){
        const phone=1-ease(t,37.4,39.5)
        end.lerp(V(-.21,.529,.214),phone)
      }
      bend(bones,J.arm+k,.32,.29,.36*side,-.72,-.62)
      bones[J.hand+k].rotation.set(-.17-.54*reach-.43*turn,side*.074,side*.16)
      if(run)sprintArm(bones,k,side,swing*side,run)
      if(lead&&side<0&&deck.visible)bones[J.hand+k].rotation.set(-.08,-.17,.046)
    }
    cloth.pose(mesh,bones,t,t-lastPose,lead ? 0 : variant ? .41 : .73)
    lastPose=t
  }
  return {mesh,shadow,pose}
}

// The two men round the nose of the sedan and clear the curb posts in
// separate lanes. Sample by arc length so cutting in across the road
// doesn't speed up the runners or slide their feet on the pavement.
function pursuitLane(points){
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,0,z)))
  const length=curve.getLength(),p=V(),dir=V()
  const sample=distance=>{
    if(distance<length){
      curve.getPointAt(distance/length,p)
      curve.getTangentAt(distance/length,dir)
      p.y=Math.atan2(dir.x,dir.z)
    }else p.set(points.at(-1)[0]+distance-length,PI*.5,points.at(-1)[1])
    return p
  }
  sample.distance=length
  return sample
}
// Integral of a ramp. Runners cover ground continuously through changes
// in pace and are deterministic even when a frame is skipped or replayed.
const travel=(t,d)=>t<=0?0:t<d?.5*t*t/d:t-d*.5
export function cinematicCast(scene,footstep){
  const main=actor(scene,'hero',null,footstep)
  const watchers=[actor(scene,'guard',null,footstep),actor(scene,'guard','broker',footstep)]
  const aisle=[-1,1].map(s=>pursuitLane([
    [carX+.272,carZ+s*1.592],[7.119,carZ+s*2.19],[7.363,carZ+s*2.613],
    [7.938,carZ+s*2.744],[8.499,carZ+s*2.314],[8.99,carZ+s*1.7]
  ]))
  const routes=[
    pursuitLane([[8.99,4.49],[10.55,4.49],[12.36,2.94],[15.15,2.15],[17,2.15]]),
    pursuitLane([[8.99,7.89],[10.01,7.6],[11.81,5.33],[13.86,3.22],[15.36,3.04],[17,3.04]])
  ]
  return t=>{
    let x=12.034,z=2.115,yaw=PI,move=0,stride=0
    let gaze=-.12,chin=.11
    const reach=ease(t,8.74,9.95)*(1-ease(t,11.89,12.64))
    if(t>=12.45){
      yaw=1.98-3.01*ease(t,28.67,30.26)+2.6*ease(t,38.51,39.94)
      gaze=-.294+.38*ease(t,23.38,25.62)-.69*ease(t,27.92,29.57)+.54*ease(t,33.19,34.68)+.68*ease(t,37.25,38.8)-.68*ease(t,39,39.97)
      chin=.148-.161*ease(t,23.26,25.31)-.083*ease(t,37.81,38.24)+.128*ease(t,39,39.65)
    }
    if(t>=39.6){
      const elapsed=t-39.6
      // Integrate a half-second ramp up to 5.24 units per second, then
      // decelerate through the last stride to meet the shopfront.
      stride=5.24*(travel(elapsed,.5)-travel(elapsed-8.41,1.95))
      x=min(60,12.034+stride)
      move=ramp(elapsed,0,.5)*(1-ramp(elapsed,8.41,10.36))
      z=2.115+.41*sin(.69*elapsed)-.61*ease(elapsed,7.91,9.49)
      const turn=ease(elapsed,0,.26)
      yaw=mix(yaw,PI*.5-.054*cos(.69*elapsed)*(1-ease(elapsed,8.1,9.1))+PI*.5*ease(elapsed,8.86,10.51),turn)
      gaze=mix(gaze,.09*sin(t*4.25)*(1-ease(t,49,50))+.172*ease(t,50,51.3),turn)
      chin=mix(chin,-.214*ease(t,49.15,50.94)+.328*ease(t,52.16,53.27),turn)
      // Check over the shoulder as the camera swings in front.
      const glance=ease(t,44.91,45.31)-ease(t,45.48,45.97)
      gaze-=1.31*glance
      chin+=.132*glance
    }
    if(t>=50){
      // His eyes pick up the footsteps just before the final footfall.
      const turn=ease(t,turnStart,turnEnd)
      x=59.925;z=1.82-2.24*ease(t,51.12,turnStart)
      stride=(1.82-z)*1.66
      move=.63*(ease(t,51.12,51.96)-ease(t,53.69,turnStart))
      yaw=PI+turnAngle*turn
      gaze=.07*(1-turn)+.97*(ease(t,54.09,54.64)-ease(t,54.64,55.27))
      chin=.086-.138*ease(t,54.08,54.48)+.133*turn
    }
    if(t>=39.6&&t<50){
      // Alexander takes a step every 240 ms at full speed.
      const strideLength=5.24*.48,drive=ease(t,39.6,39.83)*(1-ease(t,39.83,40.61))
      main.pose(t,x,z,yaw,move,stride+strideLength*.0625,gaze,chin,reach,strideLength,drive)
    }else main.pose(t,x,z,yaw,move,stride,gaze,chin,reach)
    for(let i=0;i<2;i++){
      const a=watchers[i],seat=exitPose(t,i),u=seat.u
      a.mesh.visible=a.shadow.visible=t>=33.67&&t<49.95
      if(!a.mesh.visible)continue
      const chase=t-39.65-i*.135
      if(chase<0){
        const step=travel(u-1.65,.32)-travel(u-4.18,.47)
        const walk=step*aisle[i].distance/2.605
        const p=aisle[i](walk)
        // A tangent just beyond -π still faces the driver-side sidewalk.
        // Unwrap it before interpolating or the torso spins a full turn.
        const heading=mix(seat.yaw,i===0&&p.y<0?p.y+2*PI:p.y,ease(u,1.62,2))
        const yaw=mix(heading,1.91,ease(u,4.02,4.86))
        const px=mix(seat.x,p.x,seat.walk),pz=mix(seat.z,p.z,seat.walk)
        const glance=Math.atan2(x-px,z-pz)-yaw
        const look=mix(-.2*seat.side*sin(PI*seat.turn),max(-.89,min(.89,glance)),ease(u,1.21,2))
        const speed=.87*ramp(u,1.65,1.97)*(1-ramp(u,4.18,4.65))
        a.pose(t,px,pz,yaw,speed,walk*1.31,look,.039,0,0,0,seat)
      }else{
        const burst=i?5.36:5.55,cruise=i?4.43:4.62
        const distance=burst*travel(chase,.51)-(burst-cruise)*travel(chase-2.21,1.04)-1.45*travel(chase-7.72,1.57)
        const p=routes[i](distance),power=ramp(chase,0,.51)
        const heading=mix(1.91,p.y,ease(chase,0,.42))
        const look=mix(.28,Math.atan2(x-p.x,z-p.z)-heading,power)
        const drive=ease(chase,0,.31)*(1-ease(chase,.31,1.04))
        // Start on opposite legs with different stride lengths and
        // reaction times so the side shot never looks choreographed.
        a.pose(t,p.x,p.z,heading,power,distance+(i?.65:2.15),look,.028,0,i?2.55:2.64,drive)
      }
    }
    return main.mesh.position
  }
}
