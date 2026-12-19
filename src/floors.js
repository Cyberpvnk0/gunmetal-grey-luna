import {assignRoles} from './enemies.js'
import {random} from './build.js'
import {arsenal} from './arsenal.js'
import {layout} from './layout.js'
import {venueMap,venues} from './venues.js'
import {Field,clear,distance,sees} from './game.js'

const groups=['parts','walls','labels','shadows','lamps','flares']
const pick=(r,a)=>a[Math.floor(r()*a.length)]
const between=(r,a,b)=>a+r()*(b-a)

// Reflect a complete neighborhood, including the collisions and attached
// lamps. Turning the sign planes keeps their lettering readable.
function reflect(m){
  for(const arr of [...groups,'floors','pools','props'])for(const p of m[arr]){
    p.x=-p.x
    if(p.v)p.v[0]=-p.v[0]
    if(p.ry!=null){p.ry=-p.ry;p.rz=-p.rz}
    if(p.yaw!=null)p.yaw=-p.yaw
    if(p.l!=null){const l=p.l;p.l=-p.r;p.r=-l}
  }
  m.start.x=-m.start.x
  m.exit.x=-m.exit.x
}

// Keep each district's warm and cool light sources distinct while shifting
// the neon on each visit. Neutral fixtures and exit signage keep their color.
function lighting(m,r,boss){
  const pair=boss?[0xff3249,0x4f8aff]:pick(r,[
    [0xff6c36,0x36eac7],[0xff488f,0x339fff],[0xffba5b,0x8354ff],[0xe969ff,0x54dbff]
  ])
  function accent(c){
    const red=c>>16,green=(c>>8)&255,blue=c&255
    const t=pair[Number(blue>red)]
    const blend=Math.min(.55,(Math.max(red,green,blue)-Math.min(red,green,blue))*.003)
    const channel=(n,k)=>Math.round(n+(k-n)*blend)
    return (channel(red,t>>16)<<16)|(channel(green,(t>>8)&255)<<8)|channel(blue,t&255)
  }
  for(const a of [m.lamps,m.flares])for(const l of a)l.color=accent(l.color)
  for(const p of m.parts)if(p.color?.energy)p.color={...p.color,color:accent(p.color.color)}
}

// Objects such as lamp posts, railings and bar stools are part of the
// dressing, but shouldn't have a crate or a pickup positioned inside them.
function obstructions(m){
  return m.parts.filter(p=>p.y>.19&&p.y<1.8&&clear(m,p.x,p.z,.14))
}

// Move an entire set at once. A restaurant table brings its plates,
// candles and seats with it. Copies get independent damage records.
function placeSet(m,source,dest,copy){
  const ids=new Map()
  const dx=dest.x-source.x,dz=dest.z-source.z
  function translate(p){
    p.x+=dx;p.z+=dz
    if(p.l!=null){p.l+=dx;p.r+=dx;p.t+=dz;p.b+=dz}
  }
  for(const p of m.props.slice()){
    if(p.id!==source.id&&!ids.has(p.parent))continue
    const a=copy?{...p,id:m.props.length,parent:ids.get(p.parent)}:p
    ids.set(p.id,a.id)
    translate(a)
    if(copy)m.props.push(a)
  }
  for(const group of groups){
    const list=m[group]
    for(let i=0,n=list.length;i<n;i++){
      const p=list[i]
      if(!ids.has(p.prop))continue
      const a=copy?{...p,prop:ids.get(p.prop)}:p
      translate(a)
      if(copy)list.push(a)
    }
  }
}

function fieldFor(m){
  const field=new Field(m)
  field.target(m.start)
  return field
}

// The source furniture is selected from each location's movable sets:
// roadwork, dining tables, benches, luggage carts, chillers, speakers, pallets.
function dress(m,r){
  const kind=['wood','wood','wood','metal','metal','screen','wood'][m.level]
  const sets=m.props.filter(p=>p.solid&&p.kind===kind&&Math.abs(p.z)<m.d/2-2)
  const decor=obstructions(m)
  const changes=[],walls=m.walls.slice()
  const n=between(r,5,8)|0
  for(let i=0;i<n&&sets.length;i++){
    const p=pick(r,sets)
    const move=i<2&&!changes.some(c=>c.p===p)
    const band=(.5-(i+.5)/n)*(m.d-7)
    for(let attempt=0;attempt<100;attempt++){
      const x=between(r,-m.w*.39,m.w*.39),z=band+between(r,-4,4)
      const w=p.w*.5,d=p.d*.5
      if(m.level===1&&Math.abs(z)<10.5)continue // Keep dining sets out of the kitchen.
      if(Math.abs(x)+w>m.w*.5-1.4||Math.abs(z)+d>m.d*.5-3.4)continue
      if(Math.hypot(m.start.x-x,m.start.z-z)<5||Math.hypot(m.exit.x-x,m.exit.z-z)<4)continue
      const gap=attempt<70?1.45:.92
      if(walls.some(a=>x+w+gap>a.l&&x-w-gap<a.r&&z+d+gap>a.t&&z-d-gap<a.b))continue
      if(decor.some(a=>Math.abs(a.x-x)<w+.31&&Math.abs(a.z-z)<d+.31))continue
      const box={x,z,w:p.w,d:p.d,l:x-w,r:x+w,t:z-d,b:z+d}
      if(move)walls.splice(walls.findIndex(a=>a.prop===p.id),1)
      walls.push(box)
      changes.push({p,box,move})
      break
    }
  }
  // Validate the proposed collision map before touching the batches.
  const f=fieldFor({...m,walls})
  if(f.free.some((v,i)=>v&&f.dist[i]===30000))return fieldFor(m)
  for(const {p,box,move} of changes)placeSet(m,p,box,!move)
  return f
}

// A separate roll leaves the floor layout and encounters unchanged when
// the pickup is present, including after a checkpoint reload.
export function hasStim({seed,floor,level,route}){
  const salt=Math.imul(seed,0x7feb352d)^Math.imul(floor,0x27d4eb2f)^Math.imul(level+1,0x846ca68b)
  const chance=route===2?.11:route===1?.18:.23
  return random(salt)()<chance
}

function occupants(m,f,r,run){
  const {floor,detail,route:diff=0}=run
  const span=f.dist[f.closest(m.exit)]*.5
  const decor=obstructions(m)
  const spots=[],route=[]
  for(let j=0;j<f.nodes.length;j++){
    const p=f.nodes[j],depth=f.dist[j]*.5
    if(!f.free[j]||depth<2.5||depth>span+3||!clear(m,p.x,p.z,.57))continue
    const range=distance(p,m.start)
    if(distance(p,m.exit)<2.2)continue
    if(decor.some(o=>Math.abs(p.x-o.x)<.39&&Math.abs(p.z-o.z)<.39))continue
    const spot={...p,depth,range,j}
    if(range>=2)route.push(spot)
    if(depth>=7&&range>=(floor===1?9:7.5))spots.push(spot)
  }
  m.foes=[];m.items=[]
  const used=[]
  function place(depth,side,spacing,minimum,first=false,limit=Infinity){
    let best=Infinity,spot
    for(const p of spots){
      const cost=Math.abs(p.depth-depth)+.43*Math.abs(p.x-side)+Math.max(0,minimum-p.range)*4+(p.depth>=limit?80:0)
      if(cost>=best)continue
      let total=cost
      if(first&&!sees(m,m.start,p))total+=2.5
      for(const u of used){
        const d2=(u.x-p.x)**2+(u.z-p.z)**2
        if(d2<spacing*spacing)total+=d2<1.55?1000:9*(spacing*spacing-d2)
      }
      if(total<best){spot=p;best=total}
    }
    used.push(spot)
    return spot
  }
  // PoE2 juiced-map endgame hordes: keep early floors (1-20) crisp, then ramp dense monster packs through Floor 150+!
  const horde=floor>20?Math.ceil(66*Math.min(1,(floor-20)/125)):0
  const density=diff===2?1.50:diff===1?1.18:1
  const baseCount=detail?.count??Math.min(30,10+Math.round(1.7*(floor-1)))+horde
  const maxSafe=Math.max(24,Math.min(115,Math.floor(spots.length*.85)))
  const count=detail?.count??Math.min(maxSafe,Math.round(baseCount*density))
  const first=floor<=3?3:4
  const boss=detail?detail.guard:floor%5===0
  const openingDepth=between(r,16.5,18.5)
  const lane=()=>between(r,-.3*m.w,.3*m.w)
  // Preserve the clear pockets between groups and the existing encounter
  // seeds, even though weapons and medical kits no longer spawn here.
  const pockets=[[openingDepth,11],[.47*span,12],[.62*span,11],[.81*span,12]]
  if(floor>2)pockets.splice(3,0,[.74*span,11])
  for(const [depth,range] of pockets)place(depth,lane(),3.2,range)
  const phase=between(r,0,Math.PI*2)
  // Pre-roll tight PoE2 pack anchors for high floors (floor >= 25) so enemies spawn in dense packs of 4-7!
  const packMode=!detail&&floor>=25&&count>first+4
  const packSize=floor>=100?6:floor>=55?5:4
  const packCount=packMode?Math.max(3,Math.ceil((count-first-(boss?1:0))/packSize)):0
  const packs=Array.from({length:packCount},(_,k)=>{
    const u=(k+.5)/packCount
    return {
      depth:openingDepth+2.2+(span-openingDepth-6.2)*u,
      side:Math.sin(phase+k*2.18)*m.w*.27+between(r,-1.4,1.4)
    }
  })
  for(let i=0;i<count;i++){
    const opening=i<first,last=boss&&i===count-1
    if(detail){
      // Alternate posts across both aisles and the center of each room.
      // Physical depth keeps long detours from emptying the final corridors.
      const u=i/(count-1)
      const lane=[-.27,.24,-.04,.32,-.21,.09][(i+m.venue)%6]
      const z=last?m.exit.z+2.6:m.start.z-10-(m.start.z-m.exit.z-17)*u
      const x=last?m.exit.x:lane*m.w+between(r,-1,1)
      let best=Infinity,post
      for(const p of spots){
        const cost=(p.z-z)**2+.42*(p.x-x)**2+.01*(p.depth-(10+u*(span-14)))**2
        if(cost>=best||detail.avoid.some(t=>(t.x-p.x)**2+(t.z-p.z)**2<1.45))continue
        if(used.some(t=>(t.x-p.x)**2+(t.z-p.z)**2<6.25))continue
        best=cost;post=p
      }
      if(!post)throw Error('No guard post in '+m.venueName)
      used.push(post)
      const roll=r()
      const kind=last?'boss':i%5===0?'guard':roll<.24?'runner':
        floor>=4&&roll>.86?'heavy':floor>=3&&roll<.39?'ace':'guard'
      m.enemy(post.x,post.z,kind)
      continue
    }
    let depth,side,spacing
    if(packMode&&!opening&&!last){
      const pk=packs[Math.min(packs.length-1,Math.floor((i-first)/packSize))]
      const slot=(i-first)%packSize
      const ang=slot*2.39996+phase
      const rad=.85+.55*Math.sqrt(slot)
      depth=pk.depth+Math.cos(ang)*rad
      side=pk.side+Math.sin(ang)*rad
      spacing=1.12
    }else{
      depth=opening?9.5+2*i:openingDepth+1.9+(span-openingDepth-5.5)*(i-first)/(count-1-first)
      side=last?m.exit.x:Math.sin(phase+i*2.32)*m.w*.24+between(r,-1.6,1.6)
      spacing=last?3.5:horde||diff===2?1.45:2.35
    }
    // Ease into the first floor. A lone guard can see the player before
    // the rest of the first group hears the initial exchange.
    const minRange=!opening?14.9:floor===1?[9.35,12.3,13.6][i]:8
    const p=place(depth+between(r,-.9,.9),side,spacing,minRange,i===0,opening?used[0].depth:Infinity)
    if(!p)break
    const roll=r()
    let kind='guard'
    if(last)kind='boss'
    else if(i>0&&roll<(packMode?.34:diff===2?.28:.24))kind='runner'
    else if((!opening||diff===2)&&floor>=(diff===2?1:diff===1?2:3)&&roll<(packMode?.34:diff===2?.28:.24)+Math.min(.30,(diff===2?.12:.05)+.016*floor))kind='ace'
    else if((!opening||diff===2)&&floor>=(diff===2?2:diff===1?3:4)&&roll>1-Math.min(.28,(diff===2?.12:.045)+.018*floor))kind='heavy'
    m.enemy(p.x,p.z,kind)
  }
  f.target(m.exit)
  if(hasStim(run))placeStim(m,f,spots,span)
  placeAmmo(m,f,route,span,run)
}

function placeStim(m,f,spots,span){
  // Find a clear midpoint along the route. Distances from both ends
  // penalize side rooms and dead ends, especially in Doyers Alley.
  let best=Infinity,stim
  for(const p of spots){
    const detour=p.depth+.5*f.dist[p.j]-span
    let cost=2.5*detour+Math.abs(p.depth-.53*span)
    if(cost>=best)continue
    for(const foe of m.foes){
      const d=distance(p,foe)
      if(d<2.5)cost+=d<1.55?1000:12*(2.5-d)
    }
    if(cost<best){best=cost;stim=p}
  }
  if(stim)m.pick(stim.x,stim.z,'stim')
}

function placeAmmo(m,f,route,span,run){
  const starter=arsenal[6].family
  const active=arsenal[run.equipped]?.family??starter
  const owned=new Set((run.guns??[6]).filter(id=>arsenal[id]).map(id=>arsenal[id].family))
  owned.delete(active)
  const early=owned.has(starter)?starter:[...owned][0]??active
  owned.delete(early)
  const others=[...owned]
  const extra=others.length?others[(run.floor-1)%others.length]:early
  const packs=[[3.5,active],[8,early],[.32*span,active],[.50*span,active],[.69*span,extra],[.88*span,active]]

  // Route via the previous pack so alternate streets with equally short
  // paths to the exit don't send the player back and forth between them.
  const toExit=f.dist.slice()
  let prev=m.start
  for(const [target,family] of packs){
    f.target(prev)
    let best=Infinity,spot
    for(const p of route){
      const detour=(f.dist[p.j]+toExit[p.j]-toExit[f.goal])*.5
      let cost=Math.abs(p.depth-target)+2*detour+.15*distance(p,prev)
      if(cost>=best||m.items.some(q=>distance(p,q)<2.5))continue
      for(const foe of m.foes){
        const d=distance(p,foe)
        if(d<2)cost+=d<1.35?Infinity:3*(2-d)
      }
      if(cost<best){best=cost;spot=p}
    }
    if(!spot)continue
    m.items.push({x:spot.x,z:spot.z,kind:'ammo',family})
    prev=spot
  }
}

// Each deck starts at a different original district, followed by seven
// roughly equal stretches of new venues. Shuffle both sets from the run
// seed so the entire circuit can be replayed from any floor checkpoint.
export function floorVenue({floor,seed}){
  const size=7+venues.length,cycle=Math.floor((floor-1)/size),index=(floor-1)%size
  const r=random((seed^Math.imul(cycle+1,0x3e793293))>>>0)
  function deck(count){
    const cards=Array.from({length:count},(_,i)=>i)
    for(let i=count-1;i>0;i--){
      const j=Math.floor(r()*(i+1))
      ;[cards[i],cards[j]]=[cards[j],cards[i]]
    }
    return cards
  }
  const base=deck(7),first=base.indexOf(cycle%7)
  ;[base[0],base[first]]=[base[first],base[0]]
  // Spread the shuffled winding venues evenly across the whole circuit.
  const turns=venues.length-50
  const old=deck(50),curves=deck(turns)
  const before=i=>Math.floor((i*turns+Math.floor(size/4))/size)
  if(before(index+1)>before(index))return 50+curves[before(index)]
  const n=index-before(index)
  if(n%8===0&&n<56)return -base[n/8]-1
  return old[n-Math.min(7,1+Math.floor(n/8))]
}

export function populateVenue(index,seed,floor,story=false,plan){
  const m=venueMap(index,story),run={level:m.level,floor,seed,detail:plan?.(m)}
  occupants(m,fieldFor(m),random(seed),run)
  assignRoles(m.foes,run)
  return m
}

import {transform} from './ascent-world.js'
export function floorMap(run){
  const {floor,level,seed}=run
  const location=floorVenue(run)
  const m=location<0?layout(-1-location):venueMap(location)
  const r=random((seed^Math.imul(floor,0x9e3779b9)^Math.imul(level+1,0x85ebca6b))>>>0)
  if(r()<.5)reflect(m)
  const field=location<0?dress(m,r):fieldFor(m)
  occupants(m,field,r,run)
  assignRoles(m.foes,run)
  lighting(m,r,floor%5===0)
  transform(m,run)
  const {x,z}=m.exit
  m.sign('FLOOR  '+String(floor).padStart(2,'0'),x,.082,z,2.45,.61,0x8affef,0x0a2a37,0,-Math.PI/2)
  m.light(x,.75,z,0x36ffdd,2.85,.94)
  return m
}
