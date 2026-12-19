import * as T from 'three'
import {frames} from './frame-clock.js'
import {crew} from './frequency.js'
import {cast} from './actors.js'
import {perform} from './dialogue.js'
import {lens} from './intro-lens.js'
import {V,PI,sin,cos,ease,ramp,release} from './intro-art.js'
import {endingScript,endingDuration} from './ending-script.js'
import {endingScore} from './ending-score.js'
import {setFor} from './ending-sets.js'
import './intro.css'
import './ending.css'

// Screen order and the overs are fixed for each reel. Partners turn toward
// whoever is speaking without breaking the camera's line across the group.
const blocking={
 record:[['ox',-2.48,-1.58],['kit',-1.08,-.13],['june',-.09,-.21],['ro',.842,-.349],['inez',1.722,-1.375]],
 witness:[['ox',-2.39,-1.462],['ro',-1.18,-.85],['kit',0,-.084],['inez',1.32,-1.48],['june',2.5,-2.01]],
 crossing:[['inez',-2.44,-1.34],['ro',-1.15,-1.138],['ox',0,-.09],['kit',1.22,-1.422],['june',2.55,-.712]],
 tape:[['ox',-2.78,-1.79],['june',-1.433,-.135],['kit',-.04,-1.249],['ro',1.083,-.26],['inez',2.173,-.89]]
}

function stage(renderer,quality,script){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.028,176)
 const {id}=script,world=setFor(scene,id),players=cast(scene),film=lens(renderer,quality)
 const point=V()
 const people=blocking[id].map(([name,x,z],i)=>{
   world.shadow(x,z)
   return {
     name,id:301+i,seed:i*.247,kind:name==='ro'?'hero':name==='ox'?'heavy':'guard',
     variant:name==='ro'?undefined:name,x,z,civil:true,yaw:.17*(2-i),gun:0,
     vx:0,vz:0,dash:0,recoil:0,hurt:0,reload:0,dialogue:{}
   }
 })
 const find=who=>people.find(p=>p.name===who)
 const ride=id==='crossing'
 let previous=-.016,focus=1,iris=2
 function aim(x,y,z,tx,ty,tz,fov,aperture,roll=0){
   camera.position.set(x,y,z)
   camera.fov=2*Math.atan(Math.tan(fov*PI/360)/camera.aspect)*180/PI
   camera.updateProjectionMatrix()
   point.set(tx,ty,tz)
   camera.lookAt(point);camera.rotateZ(roll)
   focus=camera.position.distanceTo(point)
   iris=aperture
 }
 function wide(t,u){
   if(id==='crossing'){
     aim(-2.38+u*4.62,1.82+u*.81,5.88+u*1.21,0,1.64-.23*u,-.658,68,1.32,.018*sin(t))
   }else if(id==='tape'){
     aim(2.47-3.4*u,2.075+.924*u,5.684+.919*u,.089,1.217+u*.322,-.137,65,1.41)
   }else if(id==='witness'){
     aim(-.91+u*1.655,1.423-.56*u,5.249+1.33*u,.029,1.73,-.614,69,1.49)
   }else{
     aim(-3.3+2.64*u,2.22-.86*u,5.86-.66*u,-.18,1.23,-.304,69,1.84)
   }
 }
 function single(p,u,angle,range,height=0){
   const eye=p.name==='ox'?1.76:1.65
   const off=Math.abs(p.x)<.125?-.093:Math.sign(p.x)*.116
   const distance=range*(1-.118*u),a=angle+.139*u
   aim(p.x+distance*sin(a),eye+height+.022*sin(u*3),p.z+distance*cos(a),
     p.x-off*distance*cos(a),eye-distance*.073,p.z+off*distance*sin(a),52,3.225)
   focus=distance-.07
 }
 function frame(t,cue){
   const node=renderer.domElement
   camera.aspect=Math.min(3.4,Math.max(.36,(node.clientWidth||innerWidth)/(node.clientHeight||innerHeight)))
   const focusActor=find(cue?.who)??find(script.lead)
   const line=cue||script.cues[0]
   for(const p of people){
     const side=p.x>0?-1:1,talk=!!cue&&cue.who===p.name
     const turn=Math.sign(focusActor.x-p.x)||side
     p.yaw=side*(.237+.106*Math.abs(p.x))+.117*turn
     perform(line.voice,p.dialogue,Math.max(0,t-line.start)*line.pace,talk,turn*(talk?.143:.304))
     p.speaking=p.dialogue.talking
   }
   players.draw(people,t>previous?t-previous:.061,t,false)
   previous=t
   world.frame(t,focusActor.x)
   const u=ramp(t,0,3.29)
   if(t<3.29){
     if(id==='record')aim(-.622+.706*u,1.901,.974+.36*u,-.088,1.222,.717,57,3.23,-.064)
     if(id==='witness')aim(-1.19+1.938*u,2.061+u*.24,.694,0,3.364,-3.824,55-16*u,2.42)
     if(id==='crossing')aim(-.628+.41*u,1.152,2.026+.34*u,0,1.254,.809,54,3.24,.092-.077*u)
     if(id==='tape')aim(-1.326+.76*u,1.529,2.194-.187*u,-.72,1.334,.831,55,3.56)
   }else if(t<6.99){
     wide(t,ramp(t,3.29,6.99))
   }else if(t<10.01){
     single(find(id==='witness'?'inez':script.lead),ramp(t,6.99,10.01),id==='tape'?.058:-.277,id==='witness'?1.394:1.749,.082)
   }else if(t<15.04){
     single(find('ox'),ramp(t,10.01,15.04),ride?-.412:.412,ride?2.61:1.613,.192)
   }else if(t<19.93){
     const p=find('inez')
     single(p,ramp(t,15.04,19.93),p.x>0?-.31:.34,id==='witness'?1.812:1.562,.123)
   }else if(t<24.92){
     single(find('kit'),ramp(t,19.93,24.92),id==='record'?.48:-.254,1.382,.035)
   }else if(t<29.92){
     const p=find(script.cues[4].who)
     single(p,ramp(t,24.92,29.92),p.x>0?-.321:.447,1.861,-.038)
   }else if(t<33.51){
     single(find(script.cues[5].who),ramp(t,29.92,33.51),id==='tape'?-.198:.25,1.4,.09)
   }else{
     const k=ramp(t,33.51,40)
     if(id==='record')aim(1.136+.226*k,1.928+.22*k,1.064+.139*k,1.33,1.249,.687,45,3.52)
     if(id==='witness')aim(-.467-.34*k,1.441+.038*k,1.738+.11*k,-.783,1.257,.825,40,4.316)
     if(ride)aim(-.996+.285*k,1.756+.193*k,1.164,-.753,1.06,.76,47,3.75,-.042)
     if(id==='tape')wide(t,k)
   }
   if(ride)camera.rotateZ(.013*sin(t*1.382))
   camera.updateMatrixWorld()
   const fade=ease(t,0,.88)*(1-ease(t,36.03,38.68))
   film.draw(scene,camera,t,focus,iris,fade)
 }
 return {frame,dispose(){players.dispose();film.dispose();release(scene)}}
}

function overlay(container,script,guest){
 const layer=document.createElement('div')
 layer.className='ndFilm ndEnding'
 layer.dataset.ending=script.id
 layer.style.setProperty('--cut',script.color)
 layer.innerHTML=`<div class="ndLocation"><span>${script.place}</span><strong>${script.time}</strong></div>
   <div class="ndCaption" aria-live="polite"><b></b><span></span></div>
   <div class="ndEndTitle"><b>Black Tie &nbsp; / &nbsp; Echoes of Tomorrow</b><strong>${script.title}</strong></div>
   <div class="ndHalt">Paused</div>
   ${guest?'':'<div class="ndButtons"><button type="button" data-cine="pause"><kbd>Space</kbd><span>Pause</span></button><button type="button" data-cine="skip"><kbd>Esc</kbd>Skip ending</button></div>'}
   <div class="ndTrack"><i></i></div>`
 container.append(layer)
 const place=layer.querySelector('.ndLocation'),title=layer.querySelector('.ndEndTitle')
 const subtitle=layer.querySelector('.ndCaption'),track=layer.querySelector('.ndTrack i')
 const pause=layer.querySelector('[data-cine=pause] span')
 let last=null
 return {
   layer,
   pause(flag){
     layer.classList.toggle('ndPaused',flag)
     if(pause)pause.textContent=flag?'Resume':'Pause'
   },
   draw(t,cue){
     place.style.opacity=ease(t,.41,1.03)*(1-ease(t,3.03,3.37))
     if(last!==cue){
       subtitle.firstChild.textContent=cue?crew[cue.who][0]:''
       subtitle.firstChild.style.color=cue?crew[cue.who][2]:''
       subtitle.lastChild.textContent=cue?.words||''
       last=cue
     }
     subtitle.style.opacity=cue?Math.min(ramp(t,cue.start,cue.start+.155),1-ramp(t,cue.end-.117,cue.end)):0
     title.style.opacity=ease(t,35.57,36.76)*(1-ease(t,39.01,39.98))
     title.style.transform='scale('+(1+.036*ramp(t,35.5,40))+')'
     track.style.transform='scaleX('+ramp(t,0,endingDuration)+')'
   }
 }
}

export function playEnding({renderer,container,sound,quality=2,save,onDone,guest=false}){
 const script=endingScript(save),prior=renderer.getRenderTarget()
 const set=stage(renderer,quality,script),ui=overlay(container,script,guest),score=endingScore(sound,script.id)
 let closed=false,paused=false,now=0,last=0,handle=0
 function pause(flag){
   if(closed||paused===flag)return
   paused=flag;ui.pause(flag);score.pause(flag)
   last=0
   if(flag)cancelAnimationFrame(handle)
   else handle=requestAnimationFrame(frame)
 }
 function buttons(e){
   const action=e.target.closest('button')?.dataset.cine
   if(action==='pause')pause(!paused)
   if(action==='skip')finish()
 }
 function key(e){
   if(guest||e.code!=='Escape'&&e.code!=='Space')return
   e.preventDefault();e.stopImmediatePropagation()
   if(e.repeat)return
   if(e.code==='Escape')finish()
   else pause(!paused)
 }
 function visibility(){if(document.hidden&&!guest)pause(true)}
 function cleanup(){
   if(closed)return
   closed=true;cancelAnimationFrame(handle)
   window.removeEventListener('keydown',key,true)
   document.removeEventListener('visibilitychange',visibility)
   ui.layer.removeEventListener('click',buttons)
   ui.layer.remove();renderer.setRenderTarget(prior)
   set.dispose();score.dispose()
 }
 function finish(){if(!closed){cleanup();onDone?.()}}
 function draw(t){
   const cue=script.cues.find(c=>c.start<=t&&t<c.end)
   set.frame(t,cue)
   ui.draw(t,cue)
 }
 function frame(stamp){
   if(closed||paused)return
   if(!frames.due(stamp)){handle=requestAnimationFrame(frame);return}
   if(last)now+=Math.min(.125,(stamp-last)*.001)
   last=stamp
   if(now>=endingDuration){finish();return}
   draw(now)
   score.frame(now)
   frames.presented()
   handle=requestAnimationFrame(frame)
 }
 cleanup.pause=pause
 if(import.meta.env.DEV)cleanup.preview=t=>{pause(true);now=t;draw(t)}
 window.addEventListener('keydown',key,true)
 document.addEventListener('visibilitychange',visibility)
 ui.layer.addEventListener('click',buttons)
 handle=requestAnimationFrame(frame)
 return cleanup
}
