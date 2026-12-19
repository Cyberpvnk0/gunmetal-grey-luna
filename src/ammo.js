// Each family has one shared reserve. The magazine stays with its weapon.
const pools=[
  ['Pistol',110,38],['SMG',210,70],['Shotgun',48,16],
  ['Assault rifle',160,52],['Combat rifle',70,24],['LMG',240,80]
]
// Case labels remain distinct when rendered in monochrome.
const marks=[
  ['P',0xffba49],['SMG',0x50ebff],['SG',0xff6253],
  ['AR',0x6b9fff],['CR',0xd687ff],['LMG',0xffdf45]
]
export const ammoLabel=family=>marks[family][0]
export const ammoTint=family=>marks[family][1]
export const ammoName=family=>pools[family][0]
export const ammoMax=family=>pools[family][1]
export const ammoPack=family=>pools[family][2]
export const newReserve=(bonus=0)=>pools.map(([,limit])=>Math.round(limit*.65*(1+bonus)))
