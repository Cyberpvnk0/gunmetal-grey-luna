export const tierColors=[0xc0c1cc,0xeeeadd,0x62eeeb,0x87aeff,0xe99aff,0xffc477]

// The first six IDs are part of existing story saves. Model selects one of
// six shared animation and sound families. Size, color and pitch vary by skin.
// Fictional ammunition pools, independent of shared rendering models.
const families={'Sidearm':0,'Pistol':0,'Twin pistols':0,'Heavy pistol':0,
  'Machine pistol':1,'SMG':1,'Shotgun':2,'Scattergun':2,'Assault rifle':3,
  'Carbine':3,'Combat rifle':4,'LMG':5}
export function penetrationChance(w,stacks=0){
  if(w.melee||w.blast)return 0
  if(w.ion)return Math.min(1,w.pass+.1*stacks)
  const base=w.type==='Heavy pistol' ? .36 : w.family===5 ? .45+.05*w.tier : [.1,.14,.09,.3,.42][w.family]
  return Math.min(.9,base+.1*stacks)
}
export const arsenal=[
  // Name, type, cap, interval, power, count, reload, spread, model, tier, size, tint, pitch
  ['Vesper','Sidearm',15,.132,36,1,.79,.017,0,2,.273,0xa8becb,1],
  ['Voltage','Machine pistol',30,.062,23,1,1.04,.062,1,3,.395,0x62819a,1],
  ['Ruin','Scattergun',8,.44,21,8,1.26,.22,2,3,.699,0xa26846,1],
  ['Highline','Carbine',24,.094,37,1,1.08,.021,3,4,.76,0x647573,1],
  ['Gemini','Twin pistols',28,.072,32,1,.93,.046,4,4,.243,0xd3e1ea,1],
  ['Obsidian','Heavy pistol',9,.255,110,1,.95,.006,5,5,.324,0xffc974,1],
  ['Latch','Pistol',10,.29,24,1,1,.03,0,0,.219,0x807c82,1.13],

  ['Meter','Pistol',12,.216,31,1,.72,.021,0,1,.248,0xa19baa,1.05],
  ['Zip','SMG',20,.081,15,1,.93,.078,1,1,.37,0x889caa,1.12],
  ['Union','Assault rifle',18,.149,24,1,1.04,.037,3,1,.61,0x859686,1.09],
  ['Racket','Shotgun',4,.56,17,6,1.01,.231,2,1,.48,0xb87e63,1.11],
  ['Clerk','Combat rifle',9,.351,53,1,1.04,.014,3,1,.786,0x87a2a3,.92],
  ['Anchor','LMG',44,.132,19,1,1.46,.086,3,1,.704,0x98905f,.84],

  ['Sway','SMG',25,.071,20,1,1.05,.069,1,2,.424,0x8e92b5,1.06],
  ['Lincoln','Assault rifle',26,.122,28,1,1.12,.029,3,2,.699,0x8cafaf,1.02],
  ['Ricochet','Shotgun',6,.455,19,6,1.06,.198,2,2,.629,0xc37b61,.97],
  ['Longhand','Combat rifle',10,.306,68,1,1.04,.011,3,2,.811,0x78a3c9,.87],
  ['Harbor','LMG',56,.108,24,1,1.47,.078,3,2,.765,0xa4ac93,.78],

  ['Cabaret','Twin pistols',22,.089,29,1,.81,.047,4,3,.269,0xe2a6a0,.92],
  ['Junction','Assault rifle',30,.103,32,1,1.03,.027,3,3,.725,0x91bca4,.94],
  ['Grand Jury','Combat rifle',12,.261,79,1,.97,.008,3,3,.867,0xd49787,.83],
  ['Overtime','LMG',65,.095,28,1,1.48,.072,3,3,.836,0x749ac2,.74],

  ['Strobe','SMG',35,.054,23,1,.99,.062,1,4,.383,0xd886aa,1.15],
  ['Undertow','Shotgun',7,.412,21,8,1.16,.18,2,4,.671,0x79b8cc,.91],
  ['Verdict','Combat rifle',13,.216,81,1,.94,.009,3,4,.829,0xd4b294,.88],
  ['Marathon','LMG',73,.088,31,1,1.47,.068,3,4,.846,0xac91c8,.8],

  ['Lazuli','SMG',42,.051,24,1,.91,.056,1,5,.453,0x59d7da,.89],
  ['Fever','Assault rifle',32,.081,37,1,.97,.023,3,5,.701,0xff805b,1.06],
  ['Last Call','Shotgun',6,.402,24,8,1.02,.16,2,5,.74,0xf5c37e,.84],
  ['Nocturne','Combat rifle',12,.248,108,1,.98,.005,3,5,.902,0xc6bbf4,.76],
  ['Broadway','LMG',84,.078,32,1,1.46,.062,3,5,.891,0xfcd976,.72]
].map(([name,type,cap,interval,power,count,load,spread,model,tier,size,tint,pitch],id)=>
  ({id,name,type,family:families[type],cap,interval,power,count,load,spread,model,tier,size,tint,pitch}))

// Art direction per family and tier. A critical, a coating or a long run
// can change the damage numbers without changing the identity of the hit.
const impactByTier=[
  [.08,.13,.18,.19,.21,.22], // sidearms
  [.04,.07,.1,.14,.17,.2],   // compact automatics
  [.61,.67,.75,.85,.92,1],   // scatter
  [.22,.27,.32,.37,.42,.48], // rifles
  [.33,.4,.47,.54,.6,.65],   // combat rifles
  [.26,.31,.41,.53,.71,.84]  // sustained fire
]
export function impactScale(w){
  if(w.melee||w.cast)return w.impact
  return w.type==='Heavy pistol'?.82:impactByTier[w.family][w.tier]
}

// 100 × 48 silhouettes for the loadout, pickup prompt and HUD.
const profiles=[
 'M12 12h9V8h4v4h52V9h5v3h5v9H53l-4 7H36l-5 13H15l4-17-7-3z M39 22l-1 4h9l2-4z',
 'M14 9h25V6h6v3h23l2 3h12v4h9v6H73v4H58v15H47V26H36l-5 13H19l3-15-8-3z',
 'M1 27l20-10 11-2 2-3h55v-2h3v2h7v5H79v5H58v-3H44l-8 8-7-2L6 37H1z',
 'M2 12h19l7 4 8-4h6l2-5h9v5h30v3h16v4H84v4H61l5 14-11 3-7-16H38l-5 12H22l6-15-12 2-14 5z',
 'M1 6h65v10H35l-6 5H18l-3 9H3l5-13-7-3z M32 23h66v9H69l-5 4H51l-4 9H34l5-13-7-2z',
 'M9 15h10v-4h29v2h35v-3h5v3h6v10H56l-5 5H37l-5 14H16l5-15-12-4z',
 'M20 12h5V9h6v3h39v-2h4v2h4v11H54l-5 7H38l-3 10H21l5-16-6-3z M42 23l-3 5h9l3-5z',

 'M13 11h7V8h4v3h54v2h9v8H64l-4 3h-7l-4 5H37l-3 12H16l5-17-8-4z M39 23l-1 4h10l2-4z',
 'M12 10h15V7h7v3h29l3 4h11v3h13v5H69v4H57v12H46V25h-8l-4 16H18l6-16H12z',
 'M3 13h16l6 5h7l3-6h11V7h7v5h20v3h9v2h15v5H80v4H59l5 12-11 3-6-16H35l-4 11H21l4-11H13L3 30z',
 'M6 24l22-10h45v-2h5v2h14v9H80v4H56v-5H39l-7 7-9-3-13 10z',
 'M1 20l26-5h13v-4h-6V6h23v5h-7v4h26v2h23v4H73v3H55v10H45v-9H34l-4 11H18l2-10-16 7z',
 'M2 14h18l3 4h7v-6h7l3-5h17l3 5h13v4h22v7H71l-5 5h-6v11H37V27h-6l-5 11H14l7-14H12L2 29z M44 10h10l1 3H43z',

 'M3 14h16l7 3h8v-5h18V7h6v5h14v3h10v2h13v6H76v4H59l3 13H50l-2-13H37l-3 12H22l5-18H14L3 26z',
 'M1 14h15l6 3h5v-5h9V9h5v3h33l5 5h19v4H79l-5 4H55l7 14-12 3-6-17H34l-4 12H19l5-14h-9L1 31z',
 'M2 28l22-13h10l3-4h49V8h4v3h9v7H85v7H61l-5-3H39l-3 12H25l2-9-7 2-15 10z',
 'M2 15h24l3-3h12V9h-7V5h25v4h-7v3h19v3h26v5H70v4H53l3 9-11 2-4-11h-6l-6 13h-9l5-16-23 8z',
 'M3 13h14l6 4h3v-6h7V7h11v4h28v4h16v2h10v5H75v3H61v12H38V24h-4l-3 13H19l5-15h-8L3 29z M47 15h17v3H47z',

 'M2 7h11V4h6v3h40v2h11v7H43l-6 4H23l-5 10H6l5-13H2z M30 22h9v-2h6v2h44v2h9v7H69l-6 4H51l-4 10H34l6-13H30z',
 'M2 12h12l9 6h5v-6h7V7h12v5h28v4h15v-2h6v8H75v4H56l6 13-10 3-8-16h-8l-6 11H18l6-14h-8L2 29z M57 16h13v3H57z',
 'M3 19l13-4h14l4-4h7V8h-7V4h25v4h-6v4h26v3h19v4H79v4H56l2 11H45l-2-11h-7l-6 14H18l5-15L3 31z',
 'M1 13h17l6 4h4v-6h11V6h16v5h20v3h23v8H75v4H63v10l-4 4H37V25h-5l-4 13H16l6-16H11L1 27z M40 15h28v3H40z M44 29h12v6H44z',

 'M8 13h16l3-4h12V6h6v3h28v4h9v3h10v7H66v3H56l4 13H49l-4-13h-8l-5 14H19l4-17-15-3z M49 14h16v3H49z',
 'M2 24l21-11h19l3-4h40V6h5v3h9v8H86v4H57v3H41l-3 13H26l4-13H20L4 36z M62 13h14v2H62z',
 'M1 14h15l6 3h8v-5h9V9h-8V5h27v4h-8v3h27v3h22v5H77v3H56v13H44V24H32l-4 13H17l6-15h-9L1 28z M55 16h17v3H55z',
 'M1 15h19l6 3v-6h9V7h11v5h27v3h14v-2h11v8H74v4H61l2 7-5 7H36V26h-6l-3 12H16l6-16h-8L1 31z M44 27h11v8H44z',

 'M2 16h18l5-5h18V6h8v5h21v3h13v3h13v5H78v4H59l6 12-12 4-7-16h-9l-4 12H19l5-14H12L2 29z M51 15h16v3H51z',
 'M2 12h13l6 4h6v-5h8V7h11v4h28l5 5h20v5H79l-5 4H56l7 14-12 3-8-17h-7l-5 14H19l6-16H12L2 29z M51 15h14v4H51z M68 15h4v4h-4z',
 'M1 26l20-12h11l4-5h47V6h5v3h11v9H84v5H61v4H45v-5H34l-5 14H18l4-11-18 12z M49 14h13v3H49z M66 14h11v3H66z',
 'M1 16h16l4 2h8v-6h11V9h-9V4h30v5h-8v3h22v3h24v5H76v3H56l3 10-13 3-5-13h-8l-4 15H18l5-16-22 8z M55 16h11v3H55z',
 'M1 11h17l6 5h4v-6h10l4-5h15l3 5h14v4h14v-2h8v3h3v7H74v4H63v10l-5 5H35V26h-6l-4 12H14l7-16H10L1 27z M43 8h12v3H43z M44 15h24v3H44z M41 27h16v8H41z'
]
export function gunPath(id){return profiles[firearms[id]?.base??id]??profiles[0]}

// Reserve slots 31–36 for the original melee collection. Every Ascent
// design shares an animation family and ammo pool with the base collection.
const designs=[
 ['Keepsake','Pollen','Foxglove','Panorama','Duet','Bad Omen','Grifter','Pearl','Hush Money','Boardwalk','Crater','Gavel','Copperhead','Flicker','Concord','Orchard','Census','Breakwater','Mirrors','Terminal','Black Swan','Grindstone','Riptide','Cinder','Peacemaker','Leviathan','Azimuth','Solar Flare','White Dwarf','Apogee','Supernova'],
 ['Finch','Heartbeat','Blowout','Overpass','Crossroads','Calamity','Bailout','Spare Key','Moxie','Lockstep','Gravel','Long Division','Furnace','Ritual','Parallel','Red Tide','Needlepoint','Seawall','Halves','Nassau','Diplomat','Odyssey','Night Bus','Quarry','Telescope','Vanguard','Spectrogram','Sunspot','Cataclysm','Parallax','Skyfall']
]
export const traits=['Quickstart','Glacier','Frenzy','Rewind','Mercy','Gravity']
export const traitText=['+25% damage in the first half of a magazine','Every 4th shot chills','+14% fire rate at ×3 streak','Kills grant extra Focus','Heal 2 HP per kill','+25% damage against elites and bosses']
export const additions=designs.flatMap((names,line)=>names.map((name,i)=>{
 const base=arsenal[i],v=line?1:-1,k=(i*3+line*5)%7
 const tier=Math.min(5,Math.max(1,base.tier+(line&&i%3===0?1:0)))
 const count=base.count>1?base.count+v:1
 return {...base,id:37+31*line+i,name,tier,base:i,trait:(i+line*3)%6,count,
  cap:Math.max(3,Math.round(base.cap*(1-v*(.17+k*.018)))),
  power:Math.round(base.power*(1+v*(.14+.014*k)+.098*(tier-base.tier))*base.count/count),
  interval:base.interval*(1+v*(.11+.012*k)),spread:base.spread*(1-v*(.13+k*.014)),
  load:base.load*(1-v*.13),size:base.size*(1+v*(.045+.013*k)),pitch:base.pitch*(1-v*.11),
  tint:[0x83f0db,0x875dee,0xefa443,0xe95e81,0x99ace5,0xaee499,0xfdfbf4][k]}
}))
additions.push({...arsenal[2],base:2,id:99,name:'Afterparty',type:'Grenade launcher',tier:5,cap:4,interval:.64,power:240,count:1,spread:0,radius:3.65,load:2.4,pitch:.55,tint:0xff9533,size:.63,blast:true})
// Shared reserve families keep energy weapons compatible with saved packs.
for(const [name,type,base,tier,cap,interval,power,count,spread,load,tint,pitch,pass] of [
 ['Flux','Ion pistol',0,2,16,.156,41,1,.012,.97,0x62faff,1.12,.26],
 ['Prism','Ion scattergun',2,3,7,.435,24,6,.128,1.36,0xff55c3,.81,.16],
 ['Relay','Ion repeater',1,3,38,.066,22,1,.034,1.28,0x83f8ce,1.3,.32],
 ['Halation','Ion rifle',3,4,29,.109,44,1,.015,1.4,0x63c8ff,.93,.48],
 ['Longwave','Particle lance',29,4,6,.42,174,1,.003,1.52,0xc689ff,.69,.91],
 ['Avalanche','Ion cannon',5,5,68,.081,39,1,.034,1.85,0xff5e91,.86,.65],
 ['Daybreak','Split laser',3,5,19,.157,26,3,.035,1.48,0x73ffff,1.03,.47],
 ['Event Horizon','Particle railgun',29,5,5,.59,292,1,.001,1.88,0xffcf62,.64,1]
])additions.push({...arsenal[base],id:37+additions.length,base,name,type,tier,cap,interval,power,count,spread,load,tint,pitch,ion:true,pass})
export const firearms=[...arsenal,...Array(6),...additions]
