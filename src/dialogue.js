import {lastLook} from './last-look.js'
import {guests} from './private.js'
// Silent dialogue uses the written line as a performance score. Keyframes are
// built only on a cut. Co-op peers can sample the same beat after joining late.
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))
const mix=(a,b,k)=>a+(b-a)*k
const company=[...Object.keys(guests),'ro','june','ox','inez','kit','lucas','harry','aaron','jamie','sinclair','gabriel','scar','rosa','vincent']
const person=id=>company.includes(id)
const hash=text=>{
  let n=317
  for(const ch of text)n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0
  return n
}
function intention(line){
  if(/blood on|my badge|he sold us|stole|detective|dangerous|are you with me|his name|the trust/i.test(line))return 'tense'
  if(/funeral|my mother|family|his mother|died|dead|afraid|too late|i’m sorry|missing|surgery|i miss/i.test(line))return 'sad'
  if(/!|you lied|you knew|you took|they stole|you promised|let go|cuffs|he sold/i.test(line))return 'angry'
  if(/funny|laugh|terrible taste|ugliest|raise|counting|joke|rich|sleeves|pen|a minute/i.test(line))return 'wry'
  if(line.includes('?'))return 'question'
  if(/home|welcome|thank you|coffee|my son|i love|good morning|together|dear|i’m here|dad|used to|we did|my brother|thanks|hang out|sit with me/i.test(line))return 'warm'
  return 'neutral'
}
export function dialogueBeat(reel,index,start,choice=false){
  const [who,line]=reel[index].split('|')
  // Match a reply to the speaker it answers, even if a different guest is
  // in the next shot. A broadcast holds on the listener instead.
  const other=reel[index-1]?.split('|')[0]
  const next=reel[index+1]?.split('|')[0]
  const partner=[other,next,who==='ro'?'june':'ro'].find(id=>person(id)&&id!==who)
  return {who,line,partner,first:reel[0].split('|')[0],index,start,choice}
}
export function phrasing(line,who){
  const seed=hash(line),mood=intention(line)
  const rate=({june:.95,ox:1.12,inez:.94,kit:1.05,harry:1.12,scar:.89,vincent:1.14,lucas:.93,aaron:1.06})[who]||1
  const pace=rate*(mood==='sad'?1.16:mood==='angry'?.87:1)
  let time=.1,syllable=0
  const keys=[[0,0,0,0,0,0,0]],rests=[]
  const mark=(dt,open=0,round=0,wide=0,stress=0,press=0,bite=0)=>keys.push([time+=dt*pace,open,round,wide,stress,press,bite])
  for(const word of line.toLowerCase().match(/[a-z0-9’']+|[.,?!;:…—]+/g)||[]){
    if(/^[.,?!;:…—]/.test(word)){
      mark(.073)
      rests.push(time)
      // Let a hesitation hang. Cut off an interrupted line immediately.
      mark(word===','?.124:word.startsWith('…')?.414:word==='—'?.045:.265)
      continue
    }
    const parts=word.replace(/([bcdfghklmnprstvz])e$/,'$1').match(/ou|oo|ow|oi|aw|au|ee|ea|ai|ie|[aeiouy]|[bmp]+|[fv]|sh|th|[0-9]/g)||['e']
    for(const part of parts){
      if(/^[bmp]/.test(part)){mark(.056,0,0,0,0,1);mark(.026,0,0,0,0,.7);continue}
      if(/^[fv]/.test(part)){mark(.074,.16,0,.4,.12,0,1);continue}
      if(part==='sh'||part==='th'){mark(.068,.22,part==='sh'?.6:.08,.22,.2,0,.57);continue}
      const weight=(seed>>>((syllable++*3)%26)&7)/7
      const emphasis=(syllable%4===1?.75:.39)+weight*.24
      const round=/^[ou]|^a[wu]/.test(part)
      const wide=/^[iey]/.test(part)
      const open=(wide?.49:round?.69:.94)*(.68+.32*weight)
      mark(.084+weight*.04,open,round?.88:.08,wide?.86:.12,emphasis)
      mark(.062+weight*.026,open*.38,round?.53:0,wide?.48:.07,emphasis*.68)
    }
    mark(.049,.105,0,.07,.18)
  }
  mark(.085)
  return {mood,seed,keys,rests,duration:time,gesture:seed%6}
}
function blinkAt(time,phase){
  const d=time-phase
  return ease((d+.072)/.072)*(1-ease(d/.115))
}
export function perform(script,d,t,speaker,gaze){
  const {duration,keys,seed,rests}=script
  const talking=speaker&&t<duration
  const eyeTime=t+.58*(speaker?0:1)
  // Blink just after an idea lands. Offset listening beats from the speaker.
  const gap=3.1+(seed%11)*.13
  const point=rests.find(k=>k>.6)??1.56
  let blink=blinkAt(eyeTime,point+.12)
  if(eyeTime>point+gap*.5)blink=blinkAt((eyeTime-point-gap*.5)%gap,gap*.5)
  d.talking=talking;d.elapsed=t;d.duration=duration;d.blink=blink
  d.gaze=gaze;d.gesture=script.gesture;d.mood=script.mood
  d.open=d.round=d.wide=d.stress=d.press=d.bite=0
  const rest=rests.find(k=>t>k-.18&&t<k+.45)
  d.pause=rest==null?0:ease((t-rest+.18)/.24)*ease((rest+.45-t)/.36)
  d.inflection=(seed%2?1:-1)*d.pause
  if(talking){
    let i=1
    while(i<keys.length-1&&keys[i][0]<t)i++
    const a=keys[i-1],b=keys[i],u=ease((t-a[0])/(b[0]-a[0]))
    d.open=mix(a[1],b[1],u);d.round=mix(a[2],b[2],u)
    d.wide=mix(a[3],b[3],u);d.stress=mix(a[4],b[4],u)
    d.press=mix(a[5],b[5],u);d.bite=mix(a[6],b[6],u)
    // Anticipate the next vowel while the jaw is still finishing this one.
    const next=keys[i+1]
    if(next&&!b[5]&&(b[1]||a[1])){
      const lead=.32*ease((t-b[0]+.075)/.075)
      d.round=mix(d.round,next[2],lead)
      d.wide=mix(d.wide,next[3],lead)
    }
  }
  return d
}

// Block the performers for the edit without moving a player, changing an NPC
// interaction radius or sending temporary poses to the simulation.
function performer(g,id){
  const host=g.hostHero||g.hero
  const index=company.indexOf(id)
  return {...host,id:-100-index,seed:.271*index%1,variant:id==='ro'?undefined:id,
    kind:id==='ro'?'hero':id==='ox'?'heavy':'guard',civil:true,alert:false,
    vx:0,vz:0,dash:0,recoil:0,hurt:0,reload:0,dialogue:{}}
}

export function stageLine(g,beat){
  const {line,who,partner,index,first}=beat
  const script=phrasing(line,who)
  const remote=!person(who)
  const lead=remote?partner:who
  const other=remote?(lead==='ro'?'june':'ro'):partner
  const cast=[performer(g,lead),performer(g,other)]
  if(lead==='ro'&&other==='inez'){
    if(line.startsWith('Well. How much did I just give you?'))cast[0].dialogue.expression='halfSmile'
    if(line.startsWith('Your number’s on it.'))cast[0].dialogue.expression='privateSmile'
  }
  const side=lead==='ro'?-1:other==='ro'?1:lead===first?1:-1
  const track=person(first)&&first!=='ro'?first:lead==='ro'?other:lead
  const entrance=g.story?.m&&g.map?.start
  const x=g.story?.private?0:entrance?entrance.x:track==='ox'?-2.48:track==='inez'?2.3:track==='kit'?1.31:0
  const z=g.story?.private?0:entrance?entrance.z-2.6:track==='ox'?-.28:track==='inez'?-.35:track==='kit'?-1.72:-2.78
  const privateRoom=g.story?.private
  if(privateRoom){
    for(const p of cast)if(p.kind==='hero'){
      p.raven=true;p.gun=0;p.bladeKind=null;p.visualParts=null
    }
  }
  const span=beat.coda?.47:.77
  const opening=first==='june'&&g.story.save.next===0&&g.story.save.scene==='base'&&!g.story.save.arrived
  const style=remote?'reaction':opening?['pair','shoulder','close','tight','shoulder','single','single','shoulder','close'][index]||'single':
    script.mood==='sad'||script.mood==='angry'?'tight':index===0&&line.length>52?'pair':
    ['single','shoulder','close','single','tight','shoulder'][(index+script.seed%3)%6]
  for(const [i,p] of cast.entries()){
    const sign=i?-side:side
    p.x=x+sign*span;p.z=z+sign*.058
    p.yaw=-sign*1.13
  }
  const focus=cast[0],eyes=focus.variant==='ox'?1.762:1.65
  const headroom=focus.variant==='inez'?.122:focus.variant==='ox'?.073:0
  let elapsed=0
  const shot={beat,cast,style,focus:1,aperture:4,elapsed:0}
  shot.frame=(clock,v,dt)=>{
    const t=Math.max(0,clock-beat.start)
    // Smooth 18 Hz guest snapshots while following cuts and the host clock.
    if(!elapsed||Math.abs(t-elapsed)>.24)elapsed=t
    else elapsed=mix(elapsed+dt,t,.24)
    shot.elapsed=elapsed
    const cam=v.cam,k=ease(elapsed/Math.max(2.9,script.duration))
    const pair=style==='pair'&&cam.aspect>1.34
    for(const [i,p] of cast.entries()){
      const sign=i?-side:side
      p.yaw=-sign*(pair?1.05:1.17)
      perform(script,p.dialogue,elapsed,!i&&!remote,-sign*(pair?.29:.204))
      p.speaking=p.dialogue.talking
    }
    const nx=focus.x,nz=focus.z
    const extra=Math.max(1,1.36/cam.aspect)
    const breathe=.008*Math.sin(elapsed*1.36)
    if(beat.coda){
      lastLook(shot,cam,elapsed)
    }else if(pair){
      const dist=(3.32-.29*k)*Math.max(.92,1.73/cam.aspect)
      cam.position.set(x+side*(.59-.29*k),1.57+breathe,z+dist)
      cam.lookAt(x+side*.04,1.34,z)
      shot.focus=dist-.12;shot.aperture=3.8
    }else{
      const shoulder=style==='shoulder'&&cam.aspect>1.34
      const tight=style==='tight'||style==='reaction'
      const single=style==='single'||style==='pair'
      const dist=(shoulder?2.16:single?1.71:tight?.963+headroom:1.22)*extra*(1-.072*k)
      const angle=(shoulder?1.19:single?.57:tight?1.045:.875)+.056*k
      const cs=Math.cos(angle),sn=Math.sin(angle)
      const height=(style==='reaction'?.12:shoulder?.053:single?.151:tight?-.029:.035)+breathe
      cam.position.set(nx-side*dist*sn,eyes+height,nz+dist*cs)
      const offset=side*dist*Math.min(.172,cam.aspect*(shoulder?.09:.082))
      cam.lookAt(nx-offset*cs,eyes-dist*(beat.choice?.126:tight?.059-headroom*.175:.099),nz-offset*side*sn)
      shot.focus=dist-.115;shot.aperture=shoulder?5.7:4.45
    }
    shot.x=nx;shot.z=nz;shot.side=side
    cam.updateMatrixWorld()
    return cast
  }
  return shot
}
