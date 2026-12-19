import * as T from 'three'
import {frames} from './frame-clock.js'
import {lens} from './title.js'
import {lens as portraitLens} from './intro-lens.js'
import {finishing} from './finish.js'
import {city} from './city.js'
import {clamp,distance} from './game.js'
// A short, deterministic insert. No persistent decals in the next map.
function studyImpact(scene){
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
   new T.MeshBasicMaterial(),208)
 const flare=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffefbb}))
 const part=new T.Object3D(),color=new T.Color()
 drops.frustumCulled=false
 const seeds=Array.from({length:drops.count},(_,i)=>{
   const a=i*2.39996,s=.48+((i*41)%73)/73
   drops.setColorAt(i,color.setHex([0x590817,0xb81127,0x750918,0xe62232][i%4]))
   return {vx:(i%6===1?-1:1)*s*(.32+2.85*Math.cos(i*1.3)**2),
     vy:.14+Math.sin(a)*s*1.87,vz:Math.cos(a)*s*1.45,
     radius:(i<23?.012:i<96?.0065:.0034)*s,lag:(i%13)*.005}
 })
 scene.add(drops,flare)
 return {
   frame(t,blood,spray){
     flare.visible=!spray&&t>=0&&t<.075
     if(flare.visible){
       flare.position.set(.145,1.69,.056)
       flare.scale.set(.145,.055,.05).multiplyScalar(1-t/.075)
     }
     drops.visible=blood&&t>=0&&t<.53
     if(!drops.visible)return
     for(const [i,{vx,vy,vz,radius,lag}] of seeds.entries()){
       const u=Math.max(0,t-lag),travel=u*(1-.62*u)
       const r=radius*Math.max(0,1-u*1.7)
       if(spray){
         const delay=i%3===0?.21:0,age=Math.max(0,u-delay)
         const streak=age*(1-.65*age),size=age===0?0:radius*.87*(1-age*1.7)
         part.position.set(spray.x+(.38-vx*.64)*streak,spray.y+vy*.74*streak-3.9*age*age,spray.z+(.34+Math.abs(vz)*.62)*streak)
         part.rotation.z=Math.atan2(.74*vy-7.8*age,.38-vx*.64)
         part.scale.set(size*(1+3*Math.exp(-8*age)),size,size)
       }else{
         part.position.set(.765+Math.sign(vx)*.087+vx*travel,1.666+vy*travel-3.7*u*u-.47*lag,.025+vz*travel)
         part.scale.set(r*(1+2.5*Math.exp(-9*u)),r,r)
         part.rotation.z=Math.atan2(vy-7.4*u,vx)
       }
       part.updateMatrix()
       drops.setMatrixAt(i,part.matrix)
     }
     drops.instanceMatrix.needsUpdate=true
   },
   dispose(){for(const m of [drops,flare]){scene.remove(m);m.geometry.dispose();m.material.dispose();m.dispose?.()}}
 }
}
// A single batch for the breakaway pane in the Flamingo booth. Positions
// are sampled from film time so guests can join during the fall.
function breakaway(scene){
 const glass=new T.InstancedMesh(new T.TetrahedronGeometry(1),
   new T.MeshPhongMaterial({color:0x9edfff,transparent:true,opacity:.58,shininess:92,depthWrite:false}),72)
 const pane=new T.Mesh(new T.PlaneGeometry(2.52,2.68),
   new T.MeshBasicMaterial({color:0x73ddff,transparent:true,opacity:.15,side:T.DoubleSide,depthWrite:false}))
 pane.position.set(1.64,1.91,0);pane.rotation.y=-Math.PI/2
 const part=new T.Object3D()
 glass.frustumCulled=false
 scene.add(pane,glass)
 return {
   frame(t){
     pane.visible=t<0
     glass.visible=t>=0
     if(!glass.visible)return
     for(let i=0;i<glass.count;i++){
       const a=i*2.4,range=.11+.78*i/glass.count,v=1.6+2.1*Math.cos(i*73)
       part.position.set(1.64+t*v,1.4+Math.sin(a)*range*(1+t*2)+.9*t-5*t*t,
         Math.cos(a)*range*(1+t*2.7))
       part.rotation.set(i+t*9,i*7+t*16,i*3+t*14)
       part.scale.set(.008,.03+.062*(i%4),.042)
       part.updateMatrix();glass.setMatrixAt(i,part.matrix)
     }
     glass.instanceMatrix.needsUpdate=true
   },
   dispose(){
     for(const mesh of [pane,glass]){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}
     glass.dispose()
   }
 }
}
export class View{
 constructor(canvas){
    const r=this.r=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
    r.info.autoReset=false
    const s=this.scene=new T.Scene()
    s.background=new T.Color(0x081326)
    this.cam=new T.PerspectiveCamera(37,1,.18,105)
    this.focus=new T.Vector3()
    this.flash=new T.Vector3()
    this.screen=new T.Vector3()
    this.ground=new T.Plane(new T.Vector3(0,1,0),-1.12)
    this.ray=new T.Raycaster()
    this.aim=new T.Vector3()
    this.quality=2;this.resolution=2;this.shadows=2;this.reflections=2;this.zoom=1;this.pressure=0;this.limited=false
    this.shake=0
    this.calm=false
    this.lamps=[]
    s.add(new T.HemisphereLight(0xcce6ff,0xbb6291,1.65))
    for(const [c,i,x,y,z] of [[0x9cddff,2.1,-4,7,-6],[0xffbec6,1.42,5,5,3]]){
      const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);s.add(l)
    }
    for(let i=0;i<3;i++){const l=new T.PointLight(0xffffff,0,6,1.15);s.add(l);this.lamps.push(l)}
    this.poster=lens();this.resize()
 }
 configure(settings){
    this.portrait?.dispose();this.portrait=null
    this.calm=!!settings.reduceMotion
    const valid=n=>Number.isInteger(n)&&n>=0&&n<=4
    this.quality=valid(settings.quality)?settings.quality:2
    for(const k of ['resolution','shadows','reflections'])this[k]=valid(settings[k])?settings[k]:this.quality
    this.limited=false;this.pressure=0
    this.resize()
 }
 // Use the same aspect, density and supersampling limits for the menu and WebGL.
 renderSize(q,limited=false){
    const width=limited?1280:[854,1280,1920,2560,3840][q]
    const scale=q===4?1.65:q===3?1.25:1
    const k=Math.min(devicePixelRatio*scale,width/this.w,width*.5625/this.h)
    return [Math.max(1,Math.round(this.w*k)),Math.max(1,Math.round(this.h*k))]
 }
 resize(){
    this.w=Math.max(1,innerWidth);this.h=Math.max(1,innerHeight)
    this.cam.aspect=this.w/this.h;this.cam.updateProjectionMatrix()
    this.r.setSize(...this.renderSize(this.resolution,this.limited),false)
    this.onResize?.()
 }
 prepare(map){
    if(this.queued?.map.level===map.level)return
    this.queued?.stage.dispose()
    const stage=city(this.scene,map)
    stage.setVisible(false)
    this.queued={stage,map}
 }
 load(game){
    if(this.map!==game.map.base){
      this.portrait?.dispose();this.portrait=null
      this.impact?.dispose();this.impact=null
      this.pane?.dispose();this.pane=null
      this.stage?.dispose()
      if(this.queued?.map===game.map.base){
        this.stage=this.queued.stage
        this.stage.setVisible(true)
        this.queued=null
      }else this.stage=city(this.scene,game.map)
      this.map=game.map.base
      this.level=game.level
    }
    if(this.queued){
      this.queued.stage.dispose()
      this.queued=null
    }
    this.focus.set(game.hero.x,.1,game.hero.z-2.15);this.flash.set(0,0,0);this.flash.tint=null;this.shake=0
    this.frame(game,0,0,0,false,true)
 }
 pointer(nx,ny){
    this.ray.setFromCamera({x:nx,y:ny},this.cam);this.ray.ray.intersectPlane(this.ground,this.aim)
    return this.aim
 }
 project(p,y=.1){
    const q=this.screen.set(p.x,y,p.z).project(this.cam)
    return {x:(q.x+1)*.5*this.w,y:(1-q.y)*.5*this.h}
 }
 pace(ms){
    if(this.resolution!==2)return
    // A short run of missed refreshes lowers the drawing scale once.
    // Do not resize repeatedly while the driver is congested.
    this.pressure=clamp(this.pressure+(frames.slow(ms)?1:-.1),0,8)
    if(!this.limited&&this.pressure>=8){
      this.limited=true
      this.resize()
    }else if(this.limited&&this.pressure===0){
      this.limited=false
      this.resize()
    }
 }
 frame(g,dt,mx,my,title,first=false){
    this.shot=null
    const cam=this.cam,h=g.hero
    if(title){
      const a=g.time*.14
      cam.position.set(3.03+Math.sin(a)*.24,1.63+.095*Math.cos(a),h.z+2.45)
      cam.lookAt(h.x-2.95,1.12,h.z-.48)
      if(h.operator!=null){
        cam.position.set(h.x+2.2+.09*Math.sin(a),1.39,h.z+1.79)
        cam.lookAt(h.x-2.1,1.245,h.z+.13)
      }
    }else{
      const k=first?1:1-Math.exp(-8.8*dt),f=this.focus
      f.x+=(h.x*.83+mx*2.75-f.x)*k
      f.z+=(h.z-1.52-my*2.35-f.z)*k
      f.y=.18
      const amount=this.calm?0:this.shake
      this.shake*=Math.exp(-dt*23)
      const z=this.zoom*Math.max(1,1.51/cam.aspect)
      cam.position.set(f.x+amount*Math.sin(g.real*328),f.y+18.95*z,f.z+11.35*z+amount*Math.cos(g.real*421))
      if(g.map.perch){
        // Keep the window, exits and workstations in the same composition.
        const scale=Math.max(1,1.42/cam.aspect)
        f.x=h.x*(scale>1?.56:.23)
        f.z=-1.36+h.z*.09
        cam.position.set(f.x,16.92*scale,f.z+14.4*scale)
      }
      if(this.opening>0){
        cam.position.lerp(this.screen.set(h.x+1.4,7.1,h.z+6.2),this.opening)
      }
      cam.lookAt(f)
    }
    cam.updateMatrixWorld()
 }
 render(g,dt){
    if(this.shot?.impact!=null)this.impact??=studyImpact(this.scene)
    this.impact?.frame(this.shot?.impact??-1,g.blood,this.shot?.spray)
    if(g.story?.room?.id==='cole'&&g.story.private){
      this.pane??=breakaway(this.scene)
      this.pane.frame(this.shot?.insert?this.shot.elapsed-this.shot.insert.beats[0]:-1)
    }
    this.flash.y*=Math.exp(-dt*19)
    const pos=this.focus
    const l=this.lamps[0];l.intensity=this.flash.y*36;l.position.set(this.flash.x,1.72,this.flash.z);l.color.set(this.flash.tint??0xffc88d)
    let a=1e5,b=1e5,u,v
    for(const p of g.map.lamps){
      if(p.prop!=null&&g.props[p.prop].stage>=2)continue
      const d=(pos.x-p.x)**2+(pos.z-p.z)**2
      if(d<a){b=a;v=u;a=d;u=p}else if(d<b){b=d;v=p}
    }
    for(let k=1;k<3;k++){
      const p=k===1?u:v,s=this.lamps[k]
      s.intensity=p?p.strength*6:0
      if(p){s.position.set(p.x,Math.max(2.2,p.y),p.z);s.color.set(p.color);s.distance=p.radius*1.35}
    }
    // Tunnel lamps sweep past the windows of the Hudson Express.
    // Reuse the existing flash light when it is free.
    if(g.map.venue===54&&!this.shot&&this.flash.y<.015){
      const phase=g.time*17%25
      l.position.set(phase<12.5?-6.7:6.7,2.25,pos.z+(phase%12.5)*1.9-12)
      l.color.set(phase<12.5?0x79ddff:0xffb579)
      l.distance=11;l.intensity=12*Math.sin(phase*Math.PI/12.5)**2
    }else l.distance=6
    this.stage.sync(g.changed,g.stages,g.props)
    if(this.shot){
      // Keep a soft key and a cool edge on the foreground faces across cuts.
      const {x,z,side}=this.shot
      for(const [i,dx,y,dz,color,power] of [
        [0,-side*.83,2.27,1.27,0xffdfc8,1.63],
        [1,side*.78,2.13,-.86,0x6ec9ff,2.65],
        [2,-side*1.87,2.1,-.71,0xe4507d,1.39]
      ]){
        const l=this.lamps[i]
        l.position.set(x+dx,y,z+dz);l.color.set(color);l.intensity=power+(i===0?(this.shot.flash||0)*28:0);l.distance=4.4
      }
    }
    this.r.info.reset()
    this.stage.draw(this.r,this.cam,g.time,this.flash,this.shadows,this.reflections)
    if(this.shot){
      this.portrait??=portraitLens(this.r,this.quality,true)
      this.portrait.draw(this.scene,this.cam,g.time,this.shot.focus,this.shot.aperture,1,.89)
    }
    else if(g.hero.title)this.poster(this.r,this.scene,this.cam,g.time)
    else if(this.quality>=3){
      this.finish??=finishing(this.r)
      this.finish.draw(this.scene,this.cam,g.time,this.quality)
    }
    else this.r.render(this.scene,this.cam)
    frames.presented()
 }
}
