import {strikeFor,finishFor,isKick,isThrust,isCyclone,isDualStrike} from './strikes.js'

// One phase clock for pose, contact and travel. An ordinary swing connects at
// the midpoint of its fast arc. A takedown continues that arc, winds back
// across the body and finishes on the second contact.
export const CONTACT=.34, FINISH=.63
const {sin,cos,PI,min,max}=Math
const mix=(a,b,t)=>a+(b-a)*t
export function smooth(a,b,t){
  const x=min(1,max(0,(t-a)/(b-a)))
  return x*x*(3-2*x)
}
export const advance=t=>smooth(.025,CONTACT,t)

// A finisher completes the opening stroke, then changes leads for a
// second action. Keep the two contact frames exact even during slow time.
export const CHANGE=.28
export function strokeTime(t,fin){
  if(!fin)return t
  if(t<CHANGE)return CONTACT+(1-CONTACT)*t/CHANGE
  if(t<FINISH)return CONTACT*(t-CHANGE)/(FINISH-CHANGE)
  return CONTACT+(1-CONTACT)*(t-FINISH)/(1-FINISH)
}

// Width, pitch change, hand height, trunk rotation, extension, hip drop.
// Aggressive, full-body Starkiller-inspired momentum profiles for every strike.
const paths={
 sweep:           [1.92,.06,.36,.92,.59,.09],
 return:          [1.76,.38,.52,.84,.61,.05],
 low:             [1.98,-.14,.04,.96,.55,.26],
 rising:          [1.28,-1.44,.34,.78,.58,.15],
 crossCut:        [1.58,1.02,.32,.80,.62,.11],
 chop:            [.24,1.68,.52,.36,.63,.16],
 scissor:         [1.78,.52,.40,.34,.59,.11],
 stab:            [.08,.06,.30,.52,.72,.11],
 doubleStab:      [.14,.04,.34,.22,.72,.12],
 mainSlash:       [1.94,.28,.34,.96,.63,.12],
 offReverseSlash: [1.86,-.26,.36,.92,.61,.11],
 mainStab:        [.06,.04,.28,.56,.78,.17],
 cyclone:         [1.96,.06,.34,.52,.64,.14],
 xCross:          [1.84,.44,.36,.42,.62,.14],
 reverseSweep:    [1.98,-.18,.16,.94,.60,.22],
 twinFlurry:      [1.72,.22,.38,.86,.60,.11],
 risingFlip:      [1.34,-1.48,.36,.84,.60,.16],
 spinCleave:      [1.96,.12,.34,.68,.64,.15],
 twinFinisher:    [1.88,-.34,.38,.48,.66,.18],
 jab:             [.10,.12,.54,.44,.72,.04],
 hook:            [1.54,.26,.50,.94,.56,.10],
 upper:           [.38,-1.28,.36,.62,.58,.20]
}

// Rest angle, tilt, outward sweep, lift and recoil for each defensive guard stance.
// Each weapon class has a distinct, natural protective guard silhouette.
const guards=[null,
 [.96,-.48,.92,.36,.20],   // 1: Knife — tight angled close-quarters ward
 [.12,-.28,.24,.10,.16],   // 2: Knuckles — high boxing peek-a-boo shell
 [1.10,-.44,1.16,.30,.18], // 3: Machete / Heavy — diagonal heavy brace
 [.82,-.38,.78,.48,.16],   // 4: Dual Sabers — crossed/angled twin-blade Starkiller guard
 [1.22,-.34,1.42,.46,.20], // 5: Katana / Nodachi — high chudan/jodan angled parry
 [.92,-.58,1.58,.58,.18]   // 6: Single Laser Sword — steep diagonal Soresu deflection ward
]

// Natural, athletic asymmetric Dual Saber stance:
// Right (main hand): standard forward grip poised forward-right (grip = 0).
// Left (off hand): reverse grip angled cleanly outward & back-left (grip = 1, ZERO torso clipping!).
const DUAL_IDLE={
 right:{x:-.31,y:.22,z:.36,yaw:-.34,pitch:-.16,roll:.08,grip:0},
 left: {x:.37, y:.22,z:.24,yaw:-.60,pitch:.42,roll:.22,grip:1}
}

const DUAL_MOVES=new Set([
 'mainSlash','offReverseSlash','mainStab','cyclone',
 'xCross','reverseSweep','twinFlurry','risingFlip','spinCleave','twinFinisher'
])

// The first contact pose is identical on either side of a takedown roll.
export function closePose(out,t,p,lift=0,left=false){
  const k=p.bladeKind||(p.counterMove?2:5),paired=k===2||k===4
  const hand=left?1:-1,fin=p.finisher||0
  const last=!!fin&&t>=CHANGE
  const side=(p.slashSide??1)*(last?-1:1)
  const move=last?finishFor(p):strikeFor(p)
  const phase=min(1,strokeTime(t,fin))
  const kick=isKick(move),thrust=isThrust(move),cyclone=isCyclone(move)
  const both=isDualStrike(move)
  const dualMove=k===4&&DUAL_MOVES.has(move)
  const leadHand=(move==='mainSlash'||move==='mainStab'||move==='risingFlip')?-1:
    (move==='offReverseSlash'||move==='reverseSweep')?1:
    move==='hook'?-side:side
  const active=!paired||both||hand===leadHand
  const load=smooth(0,.15,phase),release=smooth(cyclone?.84:.60,1,phase)
  const flow=load*(1-release)
  const cut=smooth(.11,.55,phase)
  const sweep=1-2*cut
  const push=smooth(thrust?.15:.055,CONTACT,phase)*(1-smooth(thrust?.56:CONTACT,.82,phase))
  const carry=fin?smooth(0,.26,t)*(1-smooth(.7,1,t)):0
  const [arc,slope,height,torso,reach,drop]=paths[move]||paths.jab
  const restSide=paired?hand:side*sweep
  const lead=paired?hand:side
  const swing=lead*sweep
  const strike=active&&!kick?flow:0
  const guardHand=flow-strike
  const upright=move==='chop',up=move==='rising'||move==='upper'||move==='risingFlip'
  const low=move==='low'||move==='reverseSweep',punch=k===2
  const wind=flow*(1-push)
  const arcWidth=min(1.42,arc*(punch?.48:k===1?.86:k>=5?.74:.76))

  out.spin=0
  out.gripFlip=k===4&&left?1:0
  out.reverseGrip=out.gripFlip>.5
  // Full-body athletic momentum across all melee weapons: torso twist, lunge & weight transfer.
  out.turn=side*mix(.22*sweep,sweep*torso,flow)
  out.turn+=leadHand*push*(thrust||punch?-.46:-.16)
  out.force=push
  out.weight=flow*(.42+.58*push)
  out.step=side*flow*1.12
  out.bank=swing*.18*flow*(paired?hand*side:1)
  out.drop=drop*(up?flow*(1-cut):upright?flow*cut:flow)+.065*carry+(k===4?.065*(1-flow):.045*(1-flow))
  out.lean=(thrust?.32*push:up?flow*sweep*.26:upright?-.22*sweep*flow:low?.26*flow:.12*push)+(k===4?.08*(1-flow):.06*(1-flow))
  out.shift=side*(thrust?-.088*push:.064*sweep*flow)
  out.yaw=mix(restSide*(paired?.28:.84),swing*arcWidth,strike)
  out.pitch=mix(punch?-.35:-.22,-slope*sweep*(punch?.62:.82),strike)
  out.roll=(swing*.36+slope*.48)*strike
  const restX=paired?hand*.27:restSide*.18-.04
  const arcX=paired?(both?.24:.21):.32
  out.x=mix(restX,(paired?hand*.18:-.04)+swing*arcX*min(1,arc),strike)
  out.y=lift+mix(punch?.44:.24,height+sweep*slope*.245,strike)
  out.z=mix(.36,mix(thrust||punch?.26:.38,max(.44,reach),push),strike)

  // Single-blade spinning cleave for Katana / Machete / Laser Sword (non-dual spinCleave)
  if(!dualMove&&move==='spinCleave'){
    const spinT=smooth(.06,.88,phase)
    const flare=smooth(0,.16,phase)*(1-smooth(.76,1,phase))
    out.spin=-PI*2*spinT
    out.turn=mix(out.turn,0,flare)
    out.bank=mix(out.bank,-.22,flare)
    out.drop=mix(out.drop,.15,flare)
    out.lean=mix(out.lean,.20,flare)
    out.force=mix(out.force,.84,flare)
    out.weight=mix(out.weight,.92,flare)
    out.x=mix(out.x,-.38,flare)
    out.y=mix(out.y,lift+.32,flare)
    out.z=mix(out.z,.36,flare)
    out.yaw=mix(out.yaw,-1.35,flare)
    out.pitch=mix(out.pitch,-.06,flare)
  }

  // Free-flowing, natural 10-stage Dual Saber hack-and-slash choreography!
  // Right hand stays cleanly in forward grip (gripFlip = 0); Left hand stays cleanly in reverse grip (gripFlip = 1).
  // Every left-hand reverse-grip strike sweeps through yaw ≈ -PI (pointing strictly outward/+Z away from the player)
  // so no blade EVER passes through the player's torso, neck, or shoulders.
  if(dualMove){
    const idle=left?DUAL_IDLE.left:DUAL_IDLE.right
    const idleX=idle.x,idleY=lift+idle.y,idleZ=idle.z
    const idleYaw=idle.yaw,idlePitch=idle.pitch,idleRoll=idle.roll
    const idleTurn=.14,idleDrop=.065,idleLean=.08
    const relax=1-flow
    out.gripFlip=left?1:0

    if(move==='mainSlash'){
      // Stage 1: Crisp, wide main-hand forward-grip horizontal cleave right-to-left (100% forward-outward).
      const wnd=smooth(0,.15,phase),sl=smooth(.13,.54,phase),rec=smooth(.64,1,phase)
      const act=wnd*(1-rec),sw=1-2*sl
      out.turn=mix(idleTurn,-sw*.92,act)
      out.bank=-sw*.20*act
      out.drop=mix(idleDrop,.12,act)
      out.lean=mix(idleLean,.18*push+.06*act,act)
      out.shift=-.07*sw*act
      out.weight=.86*act
      if(!left){
        out.x=mix(idleX,-.26-sw*.16,act)
        out.y=mix(idleY,lift+.34+.10*sw,act)
        out.z=mix(idleZ,.44+.26*sin(PI*sl),act)
        out.yaw=mix(idleYaw,-sw*1.38,act)
        out.pitch=mix(idlePitch,-.18*sw-.06,act)
        out.roll=mix(idleRoll,-sw*.36,act)
      }else{
        out.x=mix(idleX,.42,act)
        out.y=mix(idleY,lift+.26,act)
        out.z=mix(idleZ,.18,act)
        out.yaw=mix(idleYaw,-.78,act)
        out.pitch=mix(idlePitch,.38,act)
        out.roll=mix(idleRoll,.26,act)
      }
    }else if(move==='offReverseSlash'){
      // Stage 2: Fluid off-hand reverse-grip forward slash sweeping wide OUTSIDE-FRONT around -PI toward enemies.
      const wnd=smooth(0,.15,phase),sl=smooth(.13,.54,phase),rec=smooth(.64,1,phase)
      const act=wnd*(1-rec),sw=1-2*sl
      out.turn=mix(idleTurn,sw*.90,act)
      out.bank=sw*.20*act
      out.drop=mix(idleDrop,.12,act)
      out.lean=mix(idleLean,.18*push+.06*act,act)
      out.shift=.068*sw*act
      out.weight=.86*act
      if(left){
        out.x=mix(idleX,.44-sl*.32,act)
        out.y=mix(idleY,lift+.36-.08*sw,act)
        out.z=mix(idleZ,.44+.28*sin(PI*sl),act)
        out.yaw=mix(idleYaw,-1.72-sl*2.58,act)
        out.pitch=mix(idlePitch,-.04+.12*sw,act)
        out.roll=mix(idleRoll,sw*.36,act)
      }else{
        out.x=mix(idleX,-.38,act)
        out.y=mix(idleY,lift+.24,act)
        out.z=mix(idleZ,.28,act)
        out.yaw=mix(idleYaw,-.72,act)
        out.pitch=mix(idlePitch,-.14,act)
        out.roll=mix(idleRoll,.16,act)
      }
    }else if(move==='mainStab'){
      // Stage 3: Explosive main-hand forward-grip lunge stab straight forward toward enemies.
      const coil=smooth(0,.18,phase)*(1-smooth(.18,.32,phase))
      const lunge=smooth(.16,.32,phase)*(1-smooth(.64,.96,phase))
      const act=max(coil,lunge)
      out.turn=mix(idleTurn,-.52*coil+.44*lunge,act)
      out.bank=.11*lunge-.07*coil
      out.drop=mix(idleDrop,.18*lunge+.09*coil,act)
      out.lean=mix(idleLean,.34*lunge-.05*coil,act)
      out.shift=-.075*lunge
      out.force=lunge
      out.weight=.95*lunge
      if(!left){
        out.x=mix(idleX,-.14-.14*coil,act)
        out.y=mix(idleY,lift+.30-.04*coil,act)
        out.z=mix(idleZ,.28*coil+.80*lunge,act)
        out.yaw=mix(idleYaw,-.14*coil+.02*lunge,act)
        out.pitch=mix(idlePitch,.02*lunge,act)
        out.roll=mix(idleRoll,-.18*lunge,act)
      }else{
        out.x=mix(idleX,.42,act)
        out.y=mix(idleY,lift+.24,act)
        out.z=mix(idleZ,.14,act)
        out.yaw=mix(idleYaw,-.84,act)
        out.pitch=mix(idlePitch,.36,act)
        out.roll=mix(idleRoll,.32,act)
      }
    }else if(cyclone){
      // Stage 4: Iconic 2x consecutive clockwise 360-degree twin horizontal cyclone slashes extending fully outward!
      const spins=p.cycloneSpins||2
      const spinT=smooth(.04,.94,phase)
      const flare=smooth(0,.13,phase)*(1-smooth(.84,1,phase))
      out.spin=-PI*2*spins*spinT
      out.turn=mix(idleTurn,0,flare)
      out.bank=-.16*flare
      out.drop=mix(idleDrop,.14,flare)
      out.lean=mix(idleLean,.14,flare)
      out.shift=0
      out.force=.88*flare
      out.weight=.92*flare
      if(!left){
        // Main forward-grip blade extended fully outward right-front
        out.x=mix(idleX,-.44,flare)
        out.y=mix(idleY,lift+.34,flare)
        out.z=mix(idleZ,.24,flare)
        out.yaw=mix(idleYaw,-1.42,flare)
        out.pitch=mix(idlePitch,-.02,flare)
        out.roll=mix(idleRoll,-.28,flare)
      }else{
        // Off-hand reverse-grip blade extended fully outward left-front (yaw -1.72 -> +X, +Z)
        out.x=mix(idleX,.44,flare)
        out.y=mix(idleY,lift+.34,flare)
        out.z=mix(idleZ,.18,flare)
        out.yaw=mix(idleYaw,-1.72,flare)
        out.pitch=mix(idlePitch,.02,flare)
        out.roll=mix(idleRoll,.28,flare)
      }
    }else if(move==='xCross'){
      // Stage 5: Twin scissor X-rend strictly in front of chest pointing forward toward enemies, ripping wide outward!
      const chamber=smooth(0,.17,phase)*(1-smooth(.17,.33,phase))
      const rip=smooth(.15,.52,phase),rec=smooth(.62,1,phase)
      const act=smooth(0,.15,phase)*(1-rec)
      const open=smooth(.17,.52,phase)
      out.turn=mix(idleTurn,0,act)
      out.bank=0
      out.drop=mix(idleDrop,.15*open+.06*chamber,act)
      out.lean=mix(idleLean,.26*open-.06*chamber,act)
      out.force=sin(PI*open)
      out.weight=.92*act
      if(!left){
        out.x=mix(idleX,-.16-.30*open,act)
        out.y=mix(idleY,lift+.42-.14*open,act)
        out.z=mix(idleZ,.54-.06*open+.10*sin(PI*rip),act)
        out.yaw=mix(idleYaw,.58-1.94*open,act)
        out.pitch=mix(idlePitch,-.20+.22*open,act)
        out.roll=mix(idleRoll,-.34+.68*open,act)
      }else{
        out.x=mix(idleX,.16+.30*open,act)
        out.y=mix(idleY,lift+.42-.14*open,act)
        out.z=mix(idleZ,.54-.06*open+.10*sin(PI*rip),act)
        out.yaw=mix(idleYaw,-3.72+1.92*open,act)
        out.pitch=mix(idlePitch,.16-.18*open,act)
        out.roll=mix(idleRoll,.36-.72*open,act)
      }
    }else if(move==='reverseSweep'){
      // Stage 6: Low crouched off-hand reverse-grip horizontal sweep strictly outward-front around -PI!
      const wnd=smooth(0,.15,phase),sl=smooth(.13,.55,phase),rec=smooth(.65,1,phase)
      const act=wnd*(1-rec),sw=1-2*sl
      out.turn=mix(idleTurn,sw*1.0,act)
      out.bank=sw*.22*act
      out.drop=mix(idleDrop,.24,act)
      out.lean=mix(idleLean,.28,act)
      out.shift=.075*sw*act
      out.force=sin(PI*sl)
      out.weight=.94*act
      if(left){
        out.x=mix(idleX,.44-sl*.32,act)
        out.y=mix(idleY,lift+.18,act)
        out.z=mix(idleZ,.44+.28*sin(PI*sl),act)
        out.yaw=mix(idleYaw,-1.74-sl*2.58,act)
        out.pitch=mix(idlePitch,-.04,act)
        out.roll=mix(idleRoll,sw*.44,act)
      }else{
        out.x=mix(idleX,-.40,act)
        out.y=mix(idleY,lift+.26,act)
        out.z=mix(idleZ,.28,act)
        out.yaw=mix(idleYaw,-.82,act)
        out.pitch=mix(idlePitch,-.14,act)
        out.roll=mix(idleRoll,.20,act)
      }
    }else if(move==='twinFlurry'){
      // Stage 7: Rapid alternating 1-2 twin-blade flurry — both sweeps strictly outward-front!
      const s1=smooth(.06,.40,phase),s2=smooth(.34,.70,phase),rec=smooth(.75,1,phase)
      const act=smooth(0,.10,phase)*(1-rec)
      const sw1=1-2*s1,sw2=1-2*s2
      out.turn=mix(idleTurn,(sw1*.60-sw2*.76),act)
      out.bank=(sw1*.14-sw2*.16)*act
      out.drop=mix(idleDrop,.12,act)
      out.lean=mix(idleLean,.22,act)
      out.force=max(sin(PI*s1),sin(PI*s2))
      out.weight=.88*act
      if(left){
        out.x=mix(idleX,.44-s1*.32,act)
        out.y=mix(idleY,lift+.36-.08*sw1,act)
        out.z=mix(idleZ,.44+.26*sin(PI*s1),act)
        out.yaw=mix(idleYaw,-1.72-s1*2.48,act)
        out.pitch=mix(idlePitch,-.02+.12*sw1,act)
        out.roll=mix(idleRoll,sw1*.36,act)
      }else{
        out.x=mix(idleX,-.42+s2*.30,act)
        out.y=mix(idleY,lift+.34+.10*sw2,act)
        out.z=mix(idleZ,.44+.26*sin(PI*s2),act)
        out.yaw=mix(idleYaw,-1.32+s2*2.64,act)
        out.pitch=mix(idlePitch,-.16*sw2,act)
        out.roll=mix(idleRoll,-sw2*.34,act)
      }
    }else if(move==='risingFlip'){
      // Stage 8: Soaring main-hand forward-grip rising uppercut slash extending forward & up.
      const wnd=smooth(0,.16,phase),rise=smooth(.14,.56,phase),rec=smooth(.66,1,phase)
      const act=wnd*(1-rec),sw=1-2*rise
      out.turn=mix(idleTurn,-sw*.84,act)
      out.bank=-sw*.18*act
      out.drop=mix(idleDrop,.18*(1-rise)+.03*rise,act)
      out.lean=mix(idleLean,.22*(1-rise)-.16*rise,act)
      out.force=sin(PI*rise)
      out.weight=.90*act
      if(!left){
        out.x=mix(idleX,-.26-sw*.16,act)
        out.y=mix(idleY,lift+.16+.46*rise,act)
        out.z=mix(idleZ,.44+.24*sin(PI*rise),act)
        out.yaw=mix(idleYaw,-.36-sw*.78,act)
        out.pitch=mix(idlePitch,.48-1.56*rise,act)
        out.roll=mix(idleRoll,-sw*.30,act)
      }else{
        out.x=mix(idleX,.42,act)
        out.y=mix(idleY,lift+.22,act)
        out.z=mix(idleZ,.16,act)
        out.yaw=mix(idleYaw,-.80,act)
        out.pitch=mix(idlePitch,.42,act)
        out.roll=mix(idleRoll,.26,act)
      }
    }else if(move==='spinCleave'){
      // Stage 9: High-torque 360-degree counter-clockwise twin whirlwind cleave extending fully outward.
      const spinT=smooth(.05,.86,phase)
      const flare=smooth(0,.14,phase)*(1-smooth(.78,1,phase))
      out.spin=PI*2*spinT
      out.turn=mix(idleTurn,0,flare)
      out.bank=.18*flare
      out.drop=mix(idleDrop,.15,flare)
      out.lean=mix(idleLean,.18,flare)
      out.force=.88*flare
      out.weight=.94*flare
      if(!left){
        out.x=mix(idleX,-.44,flare)
        out.y=mix(idleY,lift+.34,flare)
        out.z=mix(idleZ,.24,flare)
        out.yaw=mix(idleYaw,-1.40,flare)
        out.pitch=mix(idlePitch,-.04,flare)
        out.roll=mix(idleRoll,-.32,flare)
      }else{
        out.x=mix(idleX,.44,flare)
        out.y=mix(idleY,lift+.34,flare)
        out.z=mix(idleZ,.18,flare)
        out.yaw=mix(idleYaw,-1.74,flare)
        out.pitch=mix(idlePitch,.04,flare)
        out.roll=mix(idleRoll,.32,flare)
      }
    }else if(move==='twinFinisher'){
      // Stage 10: Explosive twin execution rend — forward lunge into wide twin outward cleave!
      const coil=smooth(0,.20,phase)*(1-smooth(.20,.34,phase))
      const strikeT=smooth(.18,.56,phase),rec=smooth(.68,1,phase)
      const act=smooth(0,.15,phase)*(1-rec)
      out.turn=mix(idleTurn,-.28*coil+.16*strikeT,act)
      out.bank=.12*sin(PI*strikeT)
      out.drop=mix(idleDrop,.20*coil+.12*(1-strikeT)+.05,act)
      out.lean=mix(idleLean,-.08*coil+.34*sin(PI*strikeT),act)
      out.force=sin(PI*strikeT)
      out.weight=1*act
      if(!left){
        out.x=mix(idleX,-.16-.30*strikeT,act)
        out.y=mix(idleY,lift+.40-.08*strikeT,act)
        out.z=mix(idleZ,.44+.34*sin(PI*strikeT)+.08*strikeT,act)
        out.yaw=mix(idleYaw,.56-1.94*strikeT,act)
        out.pitch=mix(idlePitch,-.24+.28*strikeT,act)
        out.roll=mix(idleRoll,-.36*strikeT,act)
      }else{
        out.x=mix(idleX,.16+.30*strikeT,act)
        out.y=mix(idleY,lift+.40-.08*strikeT,act)
        out.z=mix(idleZ,.44+.34*sin(PI*strikeT)+.08*strikeT,act)
        out.yaw=mix(idleYaw,-3.70+1.92*strikeT,act)
        out.pitch=mix(idlePitch,.18-.18*strikeT,act)
        out.roll=mix(idleRoll,.38*strikeT,act)
      }
    }

    if(relax>0&&!cyclone&&move!=='spinCleave'){
      out.x=mix(out.x,idleX,relax*.4)
      out.y=mix(out.y,idleY,relax*.4)
    }
  }else{
    if(move==='hook')out.x+=hand*.22*wind*(active?1:0)
    if(move==='upper'&&active)out.y-=.10*flow*sweep
    if(thrust&&active)out.x+=lead*.15*wind
    if(upright)out.z-=.14*wind*(1-cut)
    if(both)out.y+=hand*.072*flow
    // Draw the free hand back athletically on alternating paired attacks without dipping behind torso.
    out.z-=guardHand*.08
    out.y+=guardHand*.08
    if(paired)out.x=hand*max(.14,hand*out.x)
  }

  // Chamber, extend, retract and plant. These are ankle targets relative
  // to the hips. The two-link solver preserves the thigh and shin lengths.
  out.kick=out.leg=out.footX=out.footY=out.footZ=out.toe=out.pivot=0
  if(kick&&phase>0&&phase<1){
    const round=move==='roundhouse',high=move==='highKick'
    const leg=high?-side:side
    const rise=smooth(0,.21,phase)*(1-smooth(.61,1,phase))
    const snap=smooth(.135,CONTACT,phase)*(1-smooth(.46,.74,phase))
    const angle=round?leg*1.27*(1-2*smooth(.11,.57,phase)):0
    const radius=mix(.24,high?.56:.85,snap)
    out.kick=rise
    out.leg=leg*rise
    out.footX=leg*.106+sin(angle)*radius
    out.footY=mix(-.38,high?.69:round?.42:.16,snap)
    out.footZ=cos(angle)*radius
    out.toe=-(high?1.17:round?.48:.16)*snap
    out.pivot=round?leg*1.16*rise:leg*.38*rise
    out.lean=-(high?.62:round?.39:.34)*snap
    out.shift=-leg*.13*rise
    out.bank=leg*(round?.57:.23)*rise
    out.turn=mix(out.turn,leg*(round?.98*sweep:-.44),rise)
    out.step=out.drop=0
    out.force=0
    out.weight=.22*rise
    out.x=mix(out.x,hand*(.25+(round?.32:.14)*snap),rise)
    out.y=mix(out.y,.48+.095*leg*hand,rise)
    out.z=mix(out.z,.34-.12*snap*(hand===leg?1:.39),rise)
    out.yaw=mix(out.yaw,hand*(punch?.37:1.18),rise)
  }
  if(fin){
    // Stay low through the change of lead and cut across the opponent.
    out.shift+=(p.slashSide||1)*[0,-.09,0,.104][fin]*carry
    out.bank+=.14*(fin-2)*carry
    out.turn+=.22*(fin-2)*carry
    if(last){
      const coil=flow*(1-cut),drive=flow*cut
      if(up){
        out.drop+=.14*coil
        out.y+=.26*drive
        out.lean-=.28*drive
      }else if(upright){
        out.y+=.27*coil
        out.drop+=.14*drive
        out.lean+=.24*drive
      }else if(thrust){
        out.z-=.10*coil*(1-push)
        out.lean+=.21*push
        out.step*=1.46
      }else if(!kick&&!cyclone){
        out.turn+=side*.36*sweep*flow
        out.y+=flow*(low?-.04:.13)
        out.yaw=max(-1.42,min(1.42,out.yaw+lead*.28*sweep*strike))
      }
    }
  }
  // Idle & movement stance for heavier and dual blades.
  if(k>=4&&!dualMove){
    const relax=1-flow
    const idle=left?DUAL_IDLE.left:DUAL_IDLE.right
    out.x=mix(out.x,k===4?idle.x:-.28,relax)
    out.y=mix(out.y,lift+(k===4?idle.y:.14),relax)
    out.z=mix(out.z,k===4?idle.z:.42,relax)
    out.yaw=mix(out.yaw,k===4?idle.yaw:k===5?-.96:-.82,relax)
    out.pitch=mix(out.pitch,k===4?idle.pitch:k===5?.18:-.28,relax)
    out.roll=mix(out.roll,k===4?idle.roll:0,relax)
    out.turn=mix(out.turn,k===4?.14:.16,relax)
    if(k===4)out.gripFlip=mix(out.gripFlip,left?1:0,relax)
  }
  if(k>=5){out.z+=.08*flow;out.lean+=.16*push;out.x+=.058*swing*strike}
  if(p.counterMove){
    const catchPhase=1-smooth(.095,.34,t)
    out.turn+=.52*side*catchPhase
    out.bank+=side*.22*catchPhase
    out.x=mix(out.x,hand*.24,catchPhase)
    out.y=mix(out.y,.54,catchPhase)
    out.z=mix(out.z,.44,catchPhase)
    out.yaw=mix(out.yaw,-hand*.84,catchPhase)
    out.pitch=mix(out.pitch,-.44,catchPhase)
  }
  // Smooth defensive blocking stance (Hold V) — unique silhouette per weapon class!
  const age=1-(p.deflect||0),direction=p.deflectSide||1
  const snap=smooth(0,.23,age)*(1-smooth(.24,1,age))
  const guard=max(p.guardBlend||0,snap)
  if(guard>0){
    const [yaw,pitch,width,liftG,recoil]=guards[k]
    const follow=snap*(paired&&direction!==hand?.28:1)
    const swingG=direction*follow
    out.spin*=1-guard
    out.kick*=1-guard;out.leg*=1-guard;out.pivot*=1-guard
    out.drop=mix(out.drop,.10+.04*snap,guard)
    out.lean=mix(out.lean,.08-.10*snap,guard)
    out.shift*=1-guard
    if(k===4){
      // Dual Saber defensive guard: both blades cleanly in front/outside torso (zero self-clipping!).
      out.gripFlip=mix(out.gripFlip,left?1:0,guard)
      out.x=mix(out.x,left?.30+follow*.08:-.26-follow*.08,guard)
      out.y=mix(out.y,lift+(left?.44:.36)+follow*liftG*.34,guard)
      out.z=mix(out.z,(left?.44:.46)+recoil*follow,guard)
      out.yaw=mix(out.yaw,(left?-2.25:.84)-width*swingG*.45,guard)
      out.pitch=mix(out.pitch,(left?.38:-.46)-liftG*follow*.4,guard)
      out.roll=mix(out.roll,left?.32:-.32,guard)
    }else{
      out.x=mix(out.x,paired?hand*(.20+follow*.09):-.16+.24*swingG,guard)
      out.y=mix(out.y,(k===2?.54:.38)+follow*liftG*.4,guard)
      out.z=mix(out.z,.44+recoil*follow,guard)
      out.yaw=mix(out.yaw,max(-1.28,min(1.28,(paired?-hand:1)*yaw-width*swingG)),guard)
      out.pitch=mix(out.pitch,pitch-liftG*follow,guard)
    }
    out.turn=mix(out.turn,.14+.38*direction*snap,guard)
    out.bank=mix(out.bank,.15*direction*snap,guard)
    out.weight=mix(out.weight,.36+.34*snap,guard)
    out.force=mix(out.force,.16+.32*snap,guard)
  }
  out.reverseGrip=out.gripFlip>.5
  if(k!==2)enforceOutwardBlade(out,left,paired)
  return out
}

// Compute exact world-local blade direction & minimum horizontal clearance from player torso center (0, 0).
export function bladeClearance(pose,bladeLen=1.34){
  const s=cos((pose.gripFlip??(pose.reverseGrip?1:0))*PI)
  const cp=cos(pose.pitch||0)
  const dx=s*sin(pose.yaw||0)*cp
  const dy=-s*sin(pose.pitch||0)
  const dz=s*cos(pose.yaw||0)*cp
  const lenXZ2=dx*dx+dz*dz
  let sStar=0
  if(lenXZ2>1e-6){
    sStar=max(0,min(bladeLen,-((pose.x||0)*dx+(pose.z||0)*dz)/lenXZ2))
  }
  const cx=(pose.x||0)+dx*sStar
  const cz=(pose.z||0)+dz*sStar
  const minDist=Math.hypot(cx,cz)
  const tipX=(pose.x||0)+dx*bladeLen
  const tipZ=(pose.z||0)+dz*bladeLen
  return {dx,dy,dz,sStar,minDist,tipX,tipZ}
}

// Universal geometric safety pass: guarantees no blade segment ever cuts through the player's torso/neck cylinder.
function enforceOutwardBlade(out,left,paired=false){
  const c=bladeClearance(out,1.34)
  const safeR=.28
  if(c.minDist>=safeR)return
  // Smoothly project the grip outward along the perpendicular away from torso (preferring +Z forward toward enemies).
  const deficit=safeR-c.minDist
  const sideSign=left?1:-1
  const nx=c.sStar>1e-3?(out.x+c.dx*c.sStar):out.x
  const nz=c.sStar>1e-3?(out.z+c.dz*c.sStar):out.z
  const nLen=Math.hypot(nx,nz)
  if(nLen>1e-3){
    out.x+=(nx/nLen)*deficit*1.08
    out.z+=max(0,(nz/nLen))*deficit*1.08
    if(nz<0)out.z+=deficit*.95
  }else{
    out.x+=sideSign*deficit
    out.z+=deficit
  }
  if(paired)out.x=left?max(.10,out.x):min(-.10,out.x)
}
