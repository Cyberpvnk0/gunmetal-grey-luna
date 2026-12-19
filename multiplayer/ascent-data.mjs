export const operators=[
 ['Alexander Hale',1,'Hale International','Balanced starting kit',0x161928,0xbca06d],
 ['Viper',8,'Red Section','+0.7 speed and 12% critical chance',0x421329,0xff2549],
 ['The Butcher',18,'Ironworks','+22 health and 24% melee damage',0x453231,0xff8846],
 ['Ghost',30,'White Cell','35% tighter spread and faster slides',0x363952,0xeafaff],
 ['Valkyrie',45,'Ninth Air','+18% fire rate and 28% magazine size',0x163750,0x65eaff],
 ['The Cardinal',60,'House of Glass','Wildfire until coated and +3 HP per kill',0x66172b,0xffc460],
 ['EXO-9',80,'Division Nine','18% damage resistance and +14 health',0x1d2639,0x36ffdc],
 ['The Unknown',100,'Origin sealed','+25 HP, +15% damage, +0.5 speed, +10% rate and armor',0,0]
,['Ion',1,'Arc Laboratory','+12 shield · Precision casting',0x172450,0x46f4ff],
 ['Parallax',70,'Fold Research','+24% field radius',0x421953,0xff79b3],
 ['Sable',1,'Midnight School','+12% reach · Swift duelist',0x182331,0x97ffe6],
 ['Kestrel',90,'Rift Corps','+25% slash recharge',0x42271c,0xffbd63]
].map(([name,level,house,desc,coat,trim],id)=>({name,level,house,desc,coat,trim,id,role:['Gunner','Weaver','Weaver','Gunner','Gunner','Mage','Mage','Gunner','Mage','Mage','Weaver','Weaver'][id]}))
export const classes={
 Gunner:{start:6,skill:'Slow Time',desc:'Run and gun. Sustained fire, balanced mobility and a short window of slowed time.',quote:'Dodge this… and this… and thi— you get the idea.'},
 Mage:{start:202,skill:'Force Blast',desc:'Cast through your exosuit. Slower movement, stronger health and a shield that refills each floor.',quote:'It’s science! …It’s basically magic, though.'},
 Weaver:{start:31,skill:'Slashing Dash',desc:'Cut through crowds at close range. Fastest movement, lowest health. Hold R to deflect.',quote:'Owww, that hur— BLEEEEH!'}
}
export const roleOf=r=>operators[r?.operator]?.role||'Gunner'
export const starter=r=>classes[roleOf(r)].start

export const skins=[
 ['Original',0,0],['Bone china',12,0xd8cdb8],['Ultraviolet',25,0x572899],['Oxide',40,0x923120],
 ['Petrol',58,0x105863],['Sterling',75,0x889ab2],['Eclipse',95,0x130928],['Centurion',101,0x121118]
]
export const mutations=[
 ['Blackout','Emergency lighting'],['Blood Moon','Aggressive enemies · +30% XP'],['Overdrive','Everyone moves faster'],
 ['The Hunt','A relentless elite tracks the crew'],['Crossfire','More special attacks · +25% cash'],['High Stakes','Double cash · +25% incoming damage'],
 ['Dead Silence','The soundtrack cuts out'],['Civil War','Rival squads turn on each other'],['Glass Cannon','All damage ×1.5'],['Red Room','Close combat specialists']
]
export const routes=[['Normal','Standard resistance'],['Hard','Reinforced squads · faster elites'],['Nightmare','4× lethal · relentless elites & dense packs']]
export const races=[
 [15,'Helix','Augments','Clinical wing',0x1d3943,0x52ffd6],
 [25,'Automata','Androids','Foundry',0x303442,0xff8238],
 [35,'Blight','Mutants','Quarantine',0x51333b,0xc8ff36],
 [45,'Iron Choir','Cyborgs','Black site',0x23395c,0x29ddff],
 [55,'Hive','Insectoids','Incubator',0x343016,0xffce33],
 [65,'Vesper','Aliens','Derelict',0x173943,0x4cffa2],
 [75,'Veil','Specters','Phase lab',0x272053,0xe9baff],
 [85,'Suture','Synthetics','Red district',0x461326,0xff1b45],
 [95,'Seraph','Machines','Basilica',0x544635,0xffefab],
 [110,'Ascendant','Ascended','Fracture',0x160929,0xff64ff]
]
export const eliteNames=['Berserker','Juggernaut','Splitter','Phantom','Vampire','Volatile','Warden']
export const forms=[
 ['Scout','guard',.72,1.32,'pair'],['Ripper','runner',.83,1.28,'rush'],['Sentry','guard',1.1,.86,'burst'],
 ['Breaker','heavy',1.21,.79,'fan'],['Oracle','ace',.72,.92,'single'],['Lancer','runner',1.24,1.05,'rush'],
 ['Weaver','ace',.88,1.25,'sweep'],['Reaper','heavy',.93,1,'burst'],['Medic','guard',.87,1,'pair'],['Crown','ace',1.24,.92,'fan']
]
export const species=races.flatMap(([from,name,,,shell,light],race)=>forms.map(([role,kind,hp,speed,pattern],form)=>({
  name:name+' '+role,kind,from,shell,light,race,form,pattern,key:'asc'+race+form,
  hp:hp*(1.05+.046*race),speed:speed*(1+race*.013),power:(form===4?1.33:1.02)+race*.04,
  armor:[2,3,9].includes(form)?.25+race*.018:0,cycle:1.04-.012*race,tell:form===4?1.47:1,
  strafe:form===6?2.3:1,distance:form===4?8:form===8?6:3.9,bolt:form===4?1.4:1,lunge:form===5?.34:undefined
})))
export const factionAt=floor=>races.findLastIndex(([from])=>floor>=from)
export const dayKey=(now=Date.now())=>Math.floor(now/86400000)
export const dailySeed=day=>Math.imul(day,0x93779b95)>>>0
export const weekKey=day=>Math.floor((day+3)/7)
export const careerLevel=xp=>Math.min(100,1+Math.floor((Math.sqrt(40000+80*xp)-200)/40))
export const needLevel=level=>(level-1)*(200+20*(level-1))
export const freshProfile=()=>({xp:0,kills:0,clears:0,bosses:0,runs:0,best:0,score:0,seconds:0,medals:[],challenges:{},friends:[],operator:0,skin:0,name:'Hale'})
export function challenges(day=dayKey()){
 return [
  ['Night shift',day,'kills',65,180],['Clean sweep',day,'clean',3,180],['Street fighter',day,'melee',12,200],
  ['Marathon',weekKey(day),'clears',30,650],['Kingbreaker',weekKey(day),'bosses',4,500],
  ['Live wire',weekKey(day),'elemental',50,550],['No needles',weekKey(day),'dry',12,400]
 ].map(([name,date,metric,goal,reward],i)=>({name,metric,goal,reward,key:i+'-'+date,weekly:i>2}))
}
export function rewardProfile(p,result,day=dayKey()){
 let amount=result.kills*3+result.clears*48+result.bosses*75
 for(const k of ['kills','clears','seconds','runs','bosses'])p[k]+=result[k]||0
 p.best=Math.max(p.best,result.floor);p.score=Math.max(p.score,result.score)
 if(result.clears&&result.floor%10===0&&!p.medals.includes(result.floor))p.medals.push(result.floor)
 const goals=challenges(day),progress={}
 for(const {metric,key,goal,reward} of goals){
   const prior=p.challenges[key]||0
   progress[key]=Math.min(goal,prior+(result[metric]||0))
   if(prior<goal&&progress[key]===goal)amount+=reward
 }
 p.challenges=progress;p.xp+=amount
 return amount
}
