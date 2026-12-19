// Elemental death looks. A lethal element hit rolls once: the corpse keeps its
// ragdoll while its body look and motes play out over 2-3 seconds.
import {reactions} from './class-catalogue.js'

const {PI,sin,cos,min,abs,floor}=Math
const tints=Object.fromEntries(reactions.map(([name,,tint])=>[name,tint]))
// Element -> three variants of [body look, motes, burst].
const variants={
 Air:[['fade','glints','ring'],['aura','glints','none'],['bleach','glints','none']],
 Ice:[['freeze','flakes','shards'],['aura','glints','none'],['freeze','flakes','none']],
 Lightning:[['crackle','sparks','ring'],['crackle','sparks','none'],['aura','sparks','ring']],
 Fire:[['scorch','embers','ring'],['aura','embers','none'],['scorch','smoke','none']],
 Chaos:[['fade','orbit','ring'],['aura','orbit','none'],['fade','smoke','none']],
 Water:[['fade','bubbles','none'],['aura','drip','none'],['corrode','drip','ring']],
 Earth:[['calcify','dust','shards'],['calcify','dust','none'],['calcify','glints','ring']],
 Light:[['bleach','sparks','ring'],['aura','glints','none'],['bleach','glints','none']],
 Poison:[['corrode','bubbles','none'],['corrode','drip','ring'],['aura','bubbles','none']],
 Void:[['fade','implode','none'],['aura','implode','ring'],['scorch','implode','none']]
}
// Shard palette for the 'shards' burst, keyed by element.
const shards={Ice:'glass',Earth:'counter'}
// Lethal hits carry their element from a Mage cast or a coating.
export const coatingElement={fire:'Fire',cold:'Ice',electric:'Lightning'}
// Physical deaths hold the body upright for a beat before the ragdoll takes over.
const holds={Fire:.9,Void:.9,Ice:.9}
// Ragdoll and cut time, measured from the end of the hold.
export const deathAge=p=>p.age-(p.deathFx?.hold||0)

// Rolls the death look for a lethal hit. Mage 25%, other element users 10%.
export function rollDeathFx(element,chance,rand){
  if(!element||!variants[element]||rand()>=chance)return null
  const [body,motes,burst]=variants[element][floor(rand()*3)]
  const dur=2+rand(),hold=holds[element]||0
  return {
    element,body,motes,dur,color:tints[element],seed:rand()*100,
    burst,shard:shards[element],
    burstAt:burst==='shards'?hold||(body==='calcify'?.9:.84)*dur:.2,
    hold,shatter:element==='Ice'||element==='Void',roll:element==='Fire',
    spent:false,born:0
  }
}

function look(o){return {tint:0xffffff,ta:0,glow:0,ga:0,alpha:1,hide:false,...o}}
const smooth=(a,b,v)=>{const t=min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
const modes={
  scorch:(u,t,c)=>look({tint:0x0b0604,ta:min(1,u*1.25),glow:c,ga:(.5+.5*sin(t*23))*.45*(1-u*.7)}),
  aura:(u,t,c)=>look({tint:c,ta:.12,glow:c,ga:(.35+.3*sin(t*9))*(1-u*.5)}),
  freeze:(u,t,c)=>look({tint:0xdff6ff,ta:min(1,u*2.6),glow:c,ga:.15,hide:u>=.84}),
  fade:(u,t,c)=>look({tint:c,ta:.5*u,glow:c,ga:.9*u,alpha:1-smooth(.3,1,u),hide:u>=1}),
  crackle:(u,t,c)=>{
    const on=abs(sin(floor(t*16)*12.9898)*43758.5453)%1>.55
    return look({tint:0x05060c,ta:.5,glow:on?0xffffff:c,ga:on?.9:.15*(1-u)})
  },
  corrode:(u,t,c)=>look({tint:c,ta:.6*min(1,u*1.2),glow:c,ga:.12,alpha:1-.45*smooth(.75,1,u)}),
  bleach:(u,t,c)=>look({tint:c,ta:u*.6,glow:0xffffff,ga:(1-u)*.9,alpha:1-smooth(.8,1,u)}),
  calcify:(u,t,c)=>look({tint:0x6f5d4c,ta:min(1,u*1.8),glow:c,ga:0,hide:u>=.9})
}

// Body material state for a dying actor, from the look's age (seconds).
export function bodyLook(fx,age){
  const look=modes[fx.body](min(1,age/fx.dur),age,fx.color)
  // A shattered body stays on the rig, so its cut pieces carry the look.
  if(fx.shatter)look.hide=false
  return look
}

// Motes drift around the corpse. Each draws with the glow (l) or dark (d) field.
const motes={
  embers(x,z,a,k,c,l){
    for(let j=0;j<6;j++){
      const ph=(a*.9+j/6)%1,s=j*2.1+a*1.3
      l(x+.34*sin(s)*ph,.2+1.9*ph,z+.3*cos(s),.028,.08,0,c,k*sin(ph*PI)*1.7,1,1)
    }
  },
  smoke(x,z,a,k,c,l,d){
    for(let j=0;j<4;j++){
      const ph=(a*.35+j/4)%1,w=.3+.5*ph
      d(x+.25*sin(j*2.3),.6+1.1*ph,z+.25*cos(j*2.3),w,w*.8,a,0x15111a,k*.5*sin(ph*PI),0,1)
    }
  },
  drip(x,z,a,k,c,l){
    for(let j=0;j<4;j++){
      const ph=(a*.8+j/4)%1,s=j*1.7
      l(x+.3*cos(s),1.9-1.9*ph,z+.3*sin(s),.02,.07,0,c,k*.9,1,1)
    }
  },
  orbit(x,z,a,k,c,l){
    for(let j=0;j<6;j++){
      const s=j+a*2.2
      l(x+.55*cos(s),.9+.25*sin(a*3+j),z+.55*sin(s),.03,.03,0,c,k*1.4,1,1)
    }
  },
  flakes(x,z,a,k,c,l){
    for(let j=0;j<8;j++){
      const ph=(a*.45+j/8)%1,s=j*1.9
      l(x+.25*sin(s+a),2.1-2.1*ph,z+.25*cos(s),.025,.025,0,c,k*1.2,1,1)
    }
  },
  sparks(x,z,a,k,c,l){
    for(let j=0;j<4;j++){
      const n=floor(a*18)+j*7,h=abs(sin(n*12.9898)*43758.5453)%1
      const q=abs(sin(n*78.233)*43758.5453)%1
      l(x+.4*(h-.5),.6+1.1*q,z+.4*(q-.5),.02,.12,h*PI,c,k*1.8,1,1)
    }
  },
  glints(x,z,a,k,c,l){
    for(let j=0;j<6;j++){
      const ph=(a*.7+j/6)%1,s=j*1.05
      l(x+(.2+.9*ph)*cos(s),.9+.3*sin(s),z+(.2+.9*ph)*sin(s),.025,.025,0,c,k*sin(ph*PI)*2,1,1)
    }
  },
  implode(x,z,a,k,c,l,d){
    for(let j=0;j<6;j++){
      const ph=(a*.6+j/6)%1,s=j*1.05,r=1.2*(1-ph)
      d(x+r*cos(s),.6+.8*ph,z+r*sin(s),.06,.06,0,0x08040c,k*.9,0)
      l(x+r*cos(s),.6+.8*ph,z+r*sin(s),.02,.02,0,c,k*.9,1,1)
    }
  },
  dust(x,z,a,k,c,l,d){
    for(let j=0;j<6;j++){
      const ph=(a*.5+j/6)%1,s=j*2.4
      d(x+.4*sin(s),1.4-1.3*ph,z+.4*cos(s),.05,.05,a,c,k*.8,0,1)
    }
  },
  bubbles(x,z,a,k,c,l){
    for(let j=0;j<4;j++){
      const ph=(a*.4+j/4)%1,s=j*1.6
      l(x+.25*sin(s),.1+1.7*ph,z+.25*cos(s),.035,.035,0,c,k*1.2,1,1)
    }
  }
}

// Draws the death motes for an actor.
export function drawMotes(fx,x,z,a,l,d){
  if(a>=fx.dur)return
  motes[fx.motes](x,z,a+fx.seed,min(1,(fx.dur-a)*3),fx.color,l,d)
}
