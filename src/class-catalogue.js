// The geometry of the attack and the reaction of its victims are independent.
export const reactions=[
 ['Air','knocks targets back',0x6decff],['Ice','slows and shatters chilled targets',0x68beff],
 ['Lightning','arcs to the closest neighbour',0xffe366],['Fire','leaves a burning aftershock',0xff7035],
 ['Chaos','drags victims into the focus',0xab42fc],['Water','interrupts attacks',0x2785ff],
 ['Earth','strips armor and cuts plated targets',0xe4a45f],['Light','repeats at the original point',0xfff4bc],
 ['Poison','amplifies damage against wounded targets',0xc1fc52],['Void','detonates each kill',0xff3c65]
]
const forms=[
 ['Beam','Manual piercing line',13,.48,.90,15],['Orb','Launch an elemental orb',12.5,1.35,1.45,22],
 ['Blast','Manual directional cone',6.5,1.9,1.15,18],['Orbit','Close radial pulse',4.2,2.35,1.85,26],
 ['Fork','Launch split bolts',12.5,.45,1.35,20],['Zap','Manual bolt that arcs on hit',12,1.8,1.40,19],
 ['Rift','Manual dimensional wave',11,1.85,1.32,19],['Quake','Directional seismic surge',10,1.25,1.65,24],
 ['Prism','Manual converging bolts',11.5,1.7,1.28,21],['Satellite','Seek nearest threat (starts at 1)',9.5,1.2,1.68,25]
]
const blades=[
 ['Fang',1,1.68,1.55,.52],['Cestus',2,1.52,1.75,.48],['Tomahawk',3,2.05,2.15,.78],['Kukris',4,1.92,2.05,.78],
 ['Nodachi',5,2.55,2.45,.94],['Saber',6,2.4,2.65,.74],['Maul',3,2.35,2.55,1.12],['Pike',5,3.25,1.35,.88],
 ['Kamas',4,2.15,2.25,.82],['Dual Laser Swords',4,2.45,2.55,.86]
]
export const programs=Array.from({length:100},(_,n)=>entry(n,true))
export const tools=Array.from({length:94},(_,n)=>entry(n+6,false))
function entry(n,cast){
 // Stagger elements so even the first shop offers several schools of magic.
 const shape=n%10,mode=(Math.floor(n/10)+(cast?[0,3,1,4,2,5,6,7,8,0][shape]:0))%10,[prefix,effect,tint]=reactions[mode]
 const [form,kind,reach,width,delay,energyCost=0]=(cast?forms:blades)[shape]
 const unique=n===99,level=unique?100:1+Math.floor((n/99)**1.65*79)
 const interval=delay*(1+.045*(mode%4)-n*.0017)
 const path=cast?'M50 2 L90 24 50 46 10 24Z M50 10L28 24 50 38 72 24Z':'M4 23L34 23 36 13 40 22 96 10 87 24 40 29 38 38 34 28 4 28Z'
 const finalTint=unique&&!cast?0xff1a2b:tint
 return {id:cast?202+n:102+n,cast,melee:cast?0:kind,shape,mode,tint:finalTint,unique,level,path,
  element:prefix,energyCost:cast?Math.round(energyCost*(1+mode*.015)):0,
  baseTargets:cast&&shape===9?1:cast&&shape===5?2:cast&&shape===4?2:1,
  name:unique?(cast?'Zero Hour':'Eclipse Twins'):(cast?prefix:['Impulse','Cryo','Voltaic','Fusion','Tidal','Sonic','Phase','Mirror','Decay','Void'][mode])+' '+form,
  type:cast?'Augment':'Melee',family:cast?7:6,tier:Math.min(5,1+Math.floor(n/20)),cost:Math.round((365+85*n+1.35*n*n)/25)*25,
  effect:unique?(cast?'Collapse visible threats into a delayed singularity':'Blacked-out crimson twin sabers · cuts project a crimson arc and restore dash charge'):(cast?kind+' · ':'')+effect,
  power:Math.round(delay*(cast?24:28)*(1+n*.022)*(unique?1.5:1)),interval,
  reach:reach*(1+mode*.012),arc:cast?0:width+mode*.03,area:cast?width*(1+mode*.018):1.45,
  impact:Math.min(1,.42+Math.min(.4,delay*.35)+n*.0025),cap:1,count:1,spread:0,load:0}
}
