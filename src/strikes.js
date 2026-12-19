// Shared attack names keep the animation, impact, audio and victim in sync.
// Pairs of horizontal cuts reverse with the lead side. No attack is picked
// at random until the player actually lands a strike.
// Every melee weapon class chains through 10 distinct, fluidly transitioning animations.
export const chains=[null,
 // 1: Knife / Tactical Dagger (10-stage close-quarters assassin chain)
 ['stab','bodyKick','crossCut','roundhouse','rising','highKick','low','return','reverseSweep','xCross'],
 // 2: Brass Knuckles / Unarmed Brawler (10-stage ferocious martial chain)
 ['jab','bodyKick','hook','roundhouse','upper','highKick','crossCut','doubleStab','twinFlurry','twinFinisher'],
 // 3: Machete / Heavy Cleaver / Maul (10-stage brutal momentum chain)
 ['sweep','return','chop','low','rising','stab','crossCut','reverseSweep','spinCleave','twinFinisher'],
 // 4: Dual Sabers / Dual Blades (10-stage Starkiller-inspired assassin chain:
 //    preserves opening 4 stages -> 6 aggressive follow-ups)
 ['mainSlash','offReverseSlash','mainStab','cyclone','xCross','reverseSweep','twinFlurry','risingFlip','spinCleave','twinFinisher'],
 // 5: Katana / Nodachi / Pike (10-stage disciplined lethal iaido chain)
 ['sweep','return','stab','rising','chop','low','crossCut','reverseSweep','spinCleave','risingFlip'],
 // 6: Single Laser Sword / Plasma Saber (10-stage aggressive Form V/VII chain)
 ['rising','stab','sweep','return','low','chop','crossCut','risingFlip','spinCleave','twinFinisher']
]

// The finishing action follows the attack that made contact. Its spacing,
// path around the target and timing are independent of the opening strike.
export const endings=[null,
 ['stab','highKick','crossCut'],
 ['upper','roundhouse','bodyKick'],
 ['chop','low','rising'],
 ['cyclone','mainStab','twinFinisher'],
 ['sweep','stab','chop'],
 ['rising','chop','spinCleave']]

export const isKick=m=>m==='roundhouse'||m==='bodyKick'||m==='highKick'
export const isThrust=m=>m==='stab'||m==='doubleStab'||m==='mainStab'
export const isCyclone=m=>m==='cyclone'
export const isSpinAttack=m=>m==='cyclone'||m==='spinCleave'
export const isDualStrike=m=>m==='scissor'||m==='doubleStab'||m==='cyclone'||m==='xCross'||m==='twinFlurry'||m==='twinFinisher'
export const strikeFor=p=>p.linkMove||chains[p.bladeKind||5][(p.swingIndex??0)%chains[p.bladeKind||5].length]
export const finishFor=p=>p.counterMove||endings[p.bladeKind||5][p.finisher-1]
// Three counter actions for every firearm type and every individual blade.
const firearmCounters={
 Sidearm:['jab','bodyKick','hook'],
 Pistol:['hook','highKick','upper'],
 'Heavy pistol':['upper','chop','bodyKick'],
 'Twin pistols':['scissor','roundhouse','doubleStab'],
 'Machine pistol':['jab','hook','roundhouse'],
 SMG:['bodyKick','return','upper'],
 Scattergun:['chop','bodyKick','sweep'],
 Shotgun:['sweep','upper','chop'],
 Carbine:['return','highKick','jab'],
 'Assault rifle':['jab','rising','sweep'],
 'Combat rifle':['chop','return','roundhouse'],
 'Grenade launcher':['bodyKick','chop','return'],
 'Ion pistol':['highKick','jab','return'],
 'Ion scattergun':['chop','roundhouse','sweep'],
 'Ion repeater':['bodyKick','jab','upper'],
 'Ion rifle':['rising','sweep','return'],
 'Particle lance':['jab','highKick','chop'],
 'Ion cannon':['upper','chop','bodyKick'],
 'Split laser':['return','sweep','roundhouse'],
 'Particle railgun':['sweep','chop','jab'],
 LMG:['sweep','bodyKick','chop']
}
const meleeCounters=[null,
 ['crossCut','stab','roundhouse'],['hook','highKick','upper'],
 ['rising','chop','sweep'],['mainStab','xCross','offReverseSlash'],
 ['return','rising','stab'],['low','sweep','chop']]
export function counterMove(w,variant){
  return (w.melee?meleeCounters[w.melee]:firearmCounters[w.type]||meleeCounters[2])[variant-1]
}
export const WINDUP=1,COUNTER_RANGE=2.2
export const counterReady=p=>p.brawl>0&&p.brawl<=WINDUP

// Hip drop, torso pitch, lateral bend, twist, neck pitch, arm spread,
// displacement, sideways bias, contact height, lift into the fall.
export const responses={
 jab:            [.025,-.17,.08,.21,-.33,.08,.09,.15,1.54,.1],
 hook:           [.052,-.12,.32,.59,-.16,.16,.15,.75,1.55,.25],
 upper:          [-.04,-.43,.05,.15,-.42,.24,.16,.12,1.56,1.28],
 bodyKick:       [.16,.61,.04,.08,.22,-.12,.32,.04,1.09,-.32],
 highKick:       [.01,-.56,.1,.24,-.44,.27,.28,.13,1.62,1.06],
 roundhouse:     [.09,-.23,.45,.75,-.26,.24,.29,.94,1.38,.58],
 stab:           [.115,.49,.08,.15,.29,-.15,.1,.06,1.21,-.42],
 doubleStab:     [.14,.54,.02,.04,.32,-.16,.14,0,1.23,-.54],
 mainSlash:      [.095,.14,.32,.74,-.14,.22,.17,.84,1.34,.14],
 offReverseSlash:[.075,-.18,.30,.68,-.24,.20,.16,.80,1.42,.26],
 mainStab:       [.155,.58,.05,.14,.36,-.19,.24,.04,1.22,-.50],
 cyclone:        [.12,-.30,.40,.88,-.30,.36,.25,.94,1.36,.68],
 xCross:         [.13,-.26,.08,.16,-.28,.34,.21,0,1.34,.42],
 reverseSweep:   [.22,.28,.40,.52,.18,.30,.18,.68,.90,-.58],
 twinFlurry:     [.06,-.14,.28,.64,-.18,.24,.16,.72,1.38,.22],
 risingFlip:     [-.03,-.44,.26,.48,-.34,.26,.20,.46,1.42,1.18],
 spinCleave:     [.14,.18,.42,.92,-.20,.32,.26,.92,1.28,.48],
 twinFinisher:   [.18,-.34,.14,.24,-.36,.38,.28,0,1.36,.86],
 sweep:          [.074,.08,.26,.63,-.1,.19,.13,.76,1.34,.07],
 return:         [.045,-.18,.21,.56,-.22,.14,.13,.69,1.49,.25],
 crossCut:       [.122,.34,.28,.58,.19,.13,.15,.55,1.27,-.28],
 scissor:        [.11,-.24,.05,.1,-.25,.31,.17,0,1.38,.37],
 rising:         [-.02,-.39,.24,.42,-.31,.23,.17,.42,1.35,1.11],
 chop:           [.24,.57,.12,.14,.37,.08,.13,.14,1.53,-1.18],
 low:            [.21,.24,.37,.42,.15,.28,.12,.58,.83,-.66]
}
export function react(p,move,side,yaw){
  p.flinch=move
  p.flinchSide=side
  p.flinchYaw=yaw
  p.flinchTime=1
}
