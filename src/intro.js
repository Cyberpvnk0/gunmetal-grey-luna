import * as T from 'three'
import {frames} from './frame-clock.js'
import {lens} from './intro-lens.js'
import {memorySet,memoryLength,memories,chapters} from './origin.js'
import {makeScore} from './intro-score.js'
import {PI,min,max,ease,ramp,V} from './intro-art.js'
import './intro.css'

export const introDuration=memoryLength
function scenery(renderer,quality){
  const film=lens(renderer,quality),memory=memorySet()
  const camera=new T.PerspectiveCamera(35,1,.037,246),point=V()
  function frame(t){
    const node=renderer.domElement
    const aspect=max(.32,min(3.48,(node.clientWidth||innerWidth)/(node.clientHeight||innerHeight)))
    let focus=6,aperture=1.4
    const shot=(x,y,z,tx,ty,tz,hfov,iris,roll=0,focusPull=0)=>{
      camera.aspect=aspect
      camera.fov=2*Math.atan(Math.tan(hfov*PI/360)/aspect)*180/PI
      camera.updateProjectionMatrix()
      camera.position.set(x,y,z)
      point.set(tx,ty,tz)
      camera.lookAt(point)
      camera.rotateZ(roll)
      camera.updateMatrixWorld()
      focus=camera.position.distanceTo(point)-focusPull
      aperture=iris
    }
    const fade=memory.frame(t,shot)
    film.draw(memory.scene,camera,t,focus,aperture,fade)
  }
  return {frame,dispose(){memory.dispose();film.dispose()}}
}

function captions(container){
  const layer=document.createElement('div')
  layer.className='ndFilm'
  layer.innerHTML=`
    <div class="ndLocation"><span>Queens  &nbsp; / &nbsp; New York</span><strong>Oct 17 &nbsp; · &nbsp; 11:47 PM</strong></div>
    <div class="ndCaption" aria-live="polite"><b></b><span></span></div>
    <div class="ndHalt">Paused</div>
    <div class="ndButtons">
      <button type="button" data-cine="pause"><kbd>Space</kbd><span>Pause</span></button>
      <button type="button" data-cine="skip"><kbd>Esc</kbd>Skip intro</button>
    </div>
    <div class="ndTrack"><i></i></div>`
  container.append(layer)
  const city=layer.querySelector('.ndLocation')
  const sub=layer.querySelector('.ndCaption'),meter=layer.querySelector('.ndTrack i')
  const pause=layer.querySelector('[data-cine="pause"]')
  let line,place
  return {
    layer,
    frame(time){
      const t=time
      const card=chapters.findLastIndex(([start])=>time>=start)
      const [start,label,date]=chapters[card]
      if(place!==card){
        place=card
        city.firstChild.textContent=label
        city.lastChild.textContent=date
      }
      const u=time-start
      city.style.opacity=ease(u,.46,1.04)*(1-ease(u,3.24,4.33))
      const cue=memories.find(([from,to])=>t>=from&&t<to)
      if(line!==cue){
        line=cue
        sub.firstChild.textContent=cue?.[2]||''
        sub.lastChild.textContent=cue?.[3]||''
      }
      sub.style.opacity=cue?min(ramp(t,cue[0],cue[0]+.12),1-ramp(t,cue[1]-.13,cue[1])):0
      meter.style.transform='scaleX('+ramp(time,0,introDuration)+')'
    },
    pause(flag){
      layer.classList.toggle('ndPaused',flag)
      pause.lastChild.textContent=flag?'Resume':'Pause'
    }
  }
}

// The game retains ownership of the renderer, its resolution, and soundtrack.
// Closing this session retires only its own meshes, render targets and foley.
export function playIntro({renderer,container,sound,onDone,quality=2}){
  const overlay=captions(container)
  const score=makeScore(sound),cinema=scenery(renderer,quality)
  const previous=renderer.getRenderTarget()
  let paused=false,closed=false,now=0,last=0,handle=0
  function toggle(flag){
    if(closed||paused===flag)return
    paused=flag;overlay.pause(flag);score.pause(flag);last=0
    if(flag)cancelAnimationFrame(handle)
    else handle=requestAnimationFrame(frame)
  }
  function key(e){
    if(e.code!=='Escape'&&e.code!=='Space')return
    e.preventDefault();e.stopImmediatePropagation()
    if(e.repeat)return
    if(e.code==='Escape')finish()
    else toggle(!paused)
  }
  function click(e){
    const action=e.target.closest('button')?.dataset.cine
    if(action==='pause')toggle(!paused)
    else if(action==='skip')finish()
  }
  function hidden(){if(document.hidden)toggle(true)}
  function cleanup(){
    if(closed)return
    closed=true;cancelAnimationFrame(handle)
    window.removeEventListener('keydown',key,true)
    document.removeEventListener('visibilitychange',hidden)
    overlay.layer.removeEventListener('click',click)
    overlay.layer.remove()
    renderer.setRenderTarget(previous)
    score.dispose();cinema.dispose()
  }
  function finish(){if(!closed){cleanup();onDone?.()}}
  function draw(t){
    overlay.frame(t)
    cinema.frame(t)
  }
  function frame(stamp){
    if(paused||closed)return
    if(!frames.due(stamp)){handle=requestAnimationFrame(frame);return}
    if(last)now+=min(.125,(stamp-last)*.001)
    last=stamp
    if(now>=introDuration){finish();return}
    draw(now);score.frame(now)
    frames.presented()
    handle=requestAnimationFrame(frame)
  }
  if(import.meta.env.DEV){
    cleanup.preview=t=>{toggle(true);now=t;draw(t)}
  }
  document.addEventListener('visibilitychange',hidden)
  window.addEventListener('keydown',key,true)
  overlay.layer.addEventListener('click',click)
  handle=requestAnimationFrame(frame)
  return cleanup
}
