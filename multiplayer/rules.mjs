// Shared by the browser, local practice and the room host. PvP uses its own
// damage and timing so an Endless unlock never changes a match.
// Gun Game follows the arsenal tiers, then sustained output within each tier.
// Keep these kits separate from the equipment a saved profile may select.
// [model, shots per second, capacity, reload, spread, pellets]
export const katana=31
export const meleeTempo=1.25
// Seconds to recover resting accuracy. Stable arsenal IDs let local play,
// hosted matches and the loadout panels share the same handling curve.
const recoveryMs=[
 145,135,355,185,135,310,165,145,115,210,375,260,330,125,195,345,
 245,315,140,180,235,300,120,325,220,290,110,170,305,265,275
]
export const handlingTime=id=>(recoveryMs[id]??0)/1000
export function shotSpread(w,remaining=0){
  if(!remaining)return w.spread
  return w.spread*(1+.36*Math.min(1,remaining/w.handling))
}
const climb=[
 [6,3.45,10,1,.03],
 [7,4.63,12,.72,.021],[11,2.85,9,1.04,.014],[12,7.58,44,1.46,.086],
 [9,6.71,18,1.04,.037],[8,12.35,20,.93,.078],[10,1.79,4,1.01,.231,6],
 [16,3.27,10,1.04,.011],[14,8.2,26,1.12,.029],[13,14.08,25,1.05,.069],
 [17,9.26,56,1.47,.078],[15,2.2,6,1.06,.198,6],[0,7.58,15,.79,.017],
 [18,11.24,22,.81,.047],[20,3.83,12,.97,.008],[19,9.71,30,1.03,.027],
 [21,10.53,65,1.48,.072],[1,16.13,30,1.04,.062],[2,2.27,8,1.26,.22,8],
 [3,10.64,24,1.08,.021],[22,18.52,35,.99,.062],[24,4.63,13,.94,.009],
 [25,11.36,73,1.47,.068],[23,2.43,7,1.16,.18,8],[4,13.89,28,.93,.046],
 [5,3.92,9,.95,.006],[29,4.03,12,.98,.005],[26,19.61,42,.91,.056],
 [27,12.35,32,.97,.023],[30,12.82,84,1.46,.062],[28,2.49,6,1.02,.16,8]
].map(([id,rate,cap,load,spread,count=1],i)=>{
 // The host starts reloading on the tick after the last shot. Each stage
 // adds 4 DPS across a full magazine while retaining the model's cadence.
 const power=(108+4*i)*((cap-1)/rate+load)/(cap*count)
 return {id,rate,cap,load,spread,count,power,speed:1,handling:handlingTime(id)}
})
climb.push({id:katana,melee:true,cap:1,rate:2.15*meleeTempo,power:100,reach:2.38,speed:1.17})
export const ladder=climb.map(w=>w.id)
export const ladderKit=id=>climb[ladder.indexOf(id)]
export const modes={
  teams:{label:'Team Deathmatch',short:'TDM',team:true,target:35,description:'Split into two crews. First team to 35 eliminations wins.'},
  free:{label:'Free for All',short:'FFA',team:false,target:18,description:'No allies. Race to 18 eliminations or lead at the buzzer.'},
  zone:{label:'Zone Control',short:'ZONE',team:true,target:75,description:'Hold the lit circle alone with your crew. One point each second to 75. The zone moves every 30 seconds.'},
  ladder:{label:'Gun Game',short:'GUN',team:false,target:ladder.length,seconds:240,description:'Climb all 31 guns from Latch to Last Call. Each weapon needs a kill. Finish with a katana strike or lead at time.'}
}
export const maps=[
  {name:'North Pier',district:'Red Hook',theme:0,
    blocks:[[-8,-8,5,2],[-9,-2,2,4],[-4,-3,3,1.6],[3,-6,2,5],[-2,-10,5,1.5],[-11,5,2,4]],
    zones:[[0,0],[-6,6],[6,-6]]},
  {name:'The Exchange',district:'Wall Street',theme:3,
    blocks:[[-6,-8,2,7],[-2,-5,3.3,2],[6,-12,6,1.5],[-9,-1,5,2],[-4,3,2,4],[-12,8,2,4]],
    zones:[[0,0],[-9,-7],[9,7]]},
  {name:'Last Dance',district:'Bushwick',theme:5,
    blocks:[[-9,-9,4,2],[-4,-5,5,1.4],[5,-5,2,4],[9,-2,4,2],[-11,5,2,4],[2,-10,3,1.5]],
    zones:[[0,0],[0,-8],[0,8]]}
]
export const size=15, radius=2.75
export const barriers=index=>maps[index].blocks.flatMap(([x,z,w,d])=>[[x,z,w,d],[-x,-z,w,d]])
export const maxLevel=20, maxPrestige=10
const threshold=n=>20*n*n+160*n
export function standing(xp){
  let n=0
  while(n<maxLevel-1&&xp>=threshold(n+1))n++
  return {level:n+1,progress:xp-threshold(n),needed:threshold(n+1)-threshold(n)}
}
export const weapons=[
 // model, rank, power, shots per second, capacity, reload, spread, count
 [0,1,26,5.5,15,1,.019],[8,1,14,11,24,1.12,.071],[9,1,22,6.9,22,1.18,.034],
 [10,2,12,1.95,5,1.24,.225,8],[11,3,48,3.1,10,1.15,.009],[12,4,20,7.7,42,1.84,.073],
 [1,5,12,13.7,28,1.12,.067],[4,6,18,8.8,24,1,.052],[15,7,11,2.1,7,1.35,.18,8],
 [3,8,25,6.2,21,1,.028],[13,9,15,10.6,30,1.09,.057],[20,10,51,2.7,12,1.23,.013],
 [21,11,18,8.5,55,1.91,.067],[5,12,55,2.47,9,.93,.02],[22,14,13,12.4,34,1.1,.066],
 [23,15,13,1.83,6,1.36,.2,8],[27,16,22,7.3,26,1.18,.03],[30,18,17,9.7,62,1.96,.074],
 [29,20,52,2.9,11,1.14,.01],[6,1,29,4.4,10,.9,.022]
].map(([id,rank,power,rate,cap,load,spread,count=1])=>({id,rank,power,rate,cap,load,spread,count,handling:handlingTime(id)}))
const weaponsById=new Map(weapons.map(w=>[w.id,w]))
export const attachments=[
  {name:'Extended mag',model:'mag',rank:1,copy:'+15% capacity',apply:w=>w.cap=Math.ceil(w.cap*1.15)},
  {name:'Quick mag',model:'speed',rank:2,copy:'12% faster reload',apply:w=>w.load/=1.12},
  {name:'Reflex sight',model:'sight',rank:4,copy:'20% tighter spread',apply:w=>w.spread*=.8},
  {name:'Match trigger',model:'trigger',rank:7,copy:'+6% fire rate',apply:w=>w.rate*=1.06},
  {name:'Heavy barrel',model:'barrel',rank:10,copy:'+6% damage',apply:w=>w.power*=1.06},
  {name:'Skeleton grip',model:'light',rank:15,copy:'+6% move speed',apply:w=>w.speed=1.06},
  {name:'Foregrip',model:'grip',rank:17,copy:'20% less recovery time',apply:w=>w.handling*=.8}
]
// Slots are saved by index. Use the matching variant when changing weapons.
const choke={...attachments[4],name:'Choke',model:'choke',copy:'25% tighter spread',apply:w=>w.spread*=.75}
const laser={...attachments[6],name:'Laser module'}
export function attachmentFor(id,i){
  if(i===4&&weaponsById.get(id)?.count>1)return choke
  if(i===6&&[0,4,5,6].includes(id))return laser
  return attachments[i]
}
export function pvpParts(id,mods){
  if(!mods?.length)return ''
  return mods.map(i=>attachmentFor(id,i).model).sort().join(',')
}
export function tune(id,mods=[]){
  const w={...weaponsById.get(id),speed:1}
  for(const i of mods)attachmentFor(id,i).apply(w)
  return w
}
export const outfits=[
 ['Midnight','hero'],['Dispatcher','guard','courier'],['Port security','guard','patrol',0],
 ['Velvet','guard','broker',2],['Vinyl','ace','dancer',4],['Watchman','ace','marshal',5],
 ['Lockdown','heavy','enforcer',6],['White collar','boss','kingpin',7],['Iron gate','heavy','bulwark',9]
]
export const cards=[
 ['East River','#69fff4','#1555ab'],['Cherry light','#ff6581','#ad1345'],['Dawn patrol','#ffd375','#bd5921',1],
 ['Ultra violet','#d992ff','#6a2db0',3],['Sea glass','#8bffc5','#046966',5],['Concrete','#dbddfb','#455778',8],
 ['Crown','#fdde8b','#8c423e',9]
]
export const challenges=[
 ['First blood','kills',1,'elimination','Port security'],
 ['Night shift','matches',2,'finished matches','Dawn patrol'],
 ['High roller','best',5,'eliminations in one life','Velvet'],
 ['Headliner','wins',1,'win','Ultra violet'],
 ['House rules','ladder',1,'Gun Game win','Vinyl'],
 ['Home turf','hold',25,'seconds holding a zone','Watchman + Sea glass'],
 ['Crew cut','teams',3,'team wins','Lockdown'],
 ['The closing bell','kills',100,'eliminations','White collar'],
 ['Sole survivor','free',2,'Free for All wins','Concrete'],
 ['New money','prestige',1,'prestige','Iron gate + Crown']
]
export const unlocked=(user,i)=>i==null||user[challenges[i][1]]>=challenges[i][2]
export const clean=(v,n)=>String(typeof v==='string'?v:'').replace(/[^A-Za-z0-9 _.-]/g,'').trim().slice(0,n)
const amount=(n,max=1e8)=>Number.isSafeInteger(n)?Math.max(0,Math.min(n,max)):0
export function profile(p={}){
  p=p||{}
  const user={name:clean(p.name,16)||'Courier',tag:clean(p.tag,4).toUpperCase(),prestige:amount(p.prestige,maxPrestige)}
  for(const k of ['xp','kills','deaths','wins','matches','best','hold','ladder','teams','free','zone'])user[k]=amount(p[k])
  const allowed=(opts,id)=>Number.isInteger(id)&&opts[id]&&unlocked(user,opts[id][3])?id:0
  user.card=allowed(cards,p.card)
  user.outfit=allowed(outfits,p.outfit)
  const rank=standing(user.xp).level
  user.gun=weaponsById.get(p.gun)?.rank<=rank?p.gun:0
  user.mods=[...new Set(Array.isArray(p.mods)?p.mods:[])].filter(i=>Number.isInteger(i)&&attachments[i]?.rank<=rank).slice(0,2)
  return user
}
export function prestige(p){
 if(standing(p.xp).level<maxLevel||p.prestige>=maxPrestige)return p
 return profile({...p,xp:0,prestige:p.prestige+1,gun:0,mods:[]})
}
// A score is persisted when leaving or finishing the match. All deltas
// come from the same authoritative snapshot, including for practice bots.
export const eliminationXP=45
export function reward(user,mode,score,complete,won){
 const p={...user}
 p.xp+=score.k*eliminationXP+Math.floor(score.hold)*6+(complete?100:0)+(won?150:0)
 p.best=Math.max(p.best,score.best)
 p.hold+=Math.floor(score.hold)
 p.kills+=score.k;p.deaths+=score.d
 if(complete)p.matches++
 if(won){p.wins++;p[mode]++}
 return profile(p)
}
