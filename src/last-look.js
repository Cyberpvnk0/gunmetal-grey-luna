// Private-room inserts run entirely on the dialogue clock. No simulation
// damage, loot, or state is attached to the two portrait doubles.
const step=(t,a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)}
const pulse=(t,d)=>t<0?0:Math.exp(-t/d)
const insert=(kind,beats,width,lens,height,turn=0)=>({kind,beats,width,lens,height,turn,cut:beats.at(-1)+(kind==='glass'?.71:kind==='hands'?.23:.32)})
export const inserts={
 sinclair:{...insert('report',[1.31],1.54,-.38,1.56),hold:1.2,cut:4.14},
 firth:insert('report',[.87,1.16],1.83,.75,1.08),
 ortiz:{...insert('blade',[1.07],1.56,-.72,1.47),cut:2.69},
 russo:insert('report',[1.19],1.38,.98,1.84,1.33),
 scar:insert('hands',[.79,1.22,1.64,2.21],1.4,-.38,1.32),
 cole:insert('glass',[1.13],1.01,-.89,1.48),
 pike:insert('report',[.72,1,1.35],1.54,-1.28,1.71),
 kent:insert('report',[1.57],1.74,.49,1.49,2.88),
 shaw:insert('blade',[.81,1.16],1.08,.56,2.01),
 vincent:insert('report',[1.83],1.48,1.04,1.37),
 gabriel:insert('report',[1.22,1.88],1.91,-.92,1.66)
}

export function lastLook(shot,cam,elapsed){
 const [alex,guest]=shot.cast,id=guest.variant
 const scene=shot.insert=inserts[id]||inserts.sinclair
 const {kind,beats,width,lens,height,turn,cut}=scene
 // Only the host stamps the release time. Spectators sample the same cut.
 const release=shot.beat.release
 const waiting=scene.hold!=null&&release==null
 const t=shot.elapsed=scene.hold==null?elapsed:waiting?Math.min(elapsed,scene.hold):
   beats[0]+Math.max(0,elapsed-release)
 shot.waiting=waiting&&elapsed>=scene.hold
 const arm=alex.dialogue,other=guest.dialogue
 const first=beats[0],last=beats.at(-1),finish=step(t,last,last+.38)
 const hit=beats.reduce((n,b)=>n+pulse(t-b,.106),0)
 const near=step(t,first-.48,first)
 const wide=Math.max(1,1.62/cam.aspect)
 const reach=beats.map(b=>step(t,b-.21,b)*(1-step(t,b+.03,b+.24)))
 const thrust=Math.max(...reach)
 const push=kind==='glass',fight=kind==='hands'
 alex.x=-width*.5;guest.x=width*.5
 alex.z=guest.z=0
 alex.yaw=1.55;guest.yaw=-1.52+turn*near
 alex.speaking=guest.speaking=false
 arm.talking=other.talking=false
 other.mood=fight?'angry':'tense'
 other.blink=Math.min(1,hit+finish)
 other.open=hit*.53
 other.snap=hit;other.fold=finish
 other.stain=kind==='blade'||kind==='report'&&!['sinclair','kent'].includes(id)?step(t,first,first+.49):0
 shot.flash=0
 if(kind==='report'){
   const high=id==='sinclair'||id==='kent'
   if(id!=='sinclair'){
     const index=Math.max(0,beats.findLastIndex(b=>b<=t))
     shot.impact=t-beats[index]
     shot.spray={x:guest.x+(id==='pike'?.38:0)-.09,y:high||id==='gabriel'&&index===1?1.67:1.37,z:id==='firth'?-.09:.12}
   }
   arm.raise=step(t,first-(id==='vincent'?1.61:.86),first-.26)
   arm.height=high?.64:.4
   arm.kick=hit
   shot.flash=hit
   if(id==='pike')guest.x+=.38*step(t,0,.82)
   if(id==='firth')guest.z=-.18*near
   if(id==='gabriel')arm.height+=.24*step(t,first+.14,last-.14)
 }else if(id==='ortiz'){
   // Catch, pull, impact, separation. The guest folds a beat after the recoil.
   const close=step(t,.08,.74),pull=step(t,.55,.94),back=step(t,1.31,1.86)
   const strike=step(t,.87,1.09)*(1-step(t,1.31,1.54))
   const stagger=step(t,1.07,1.39),drop=step(t,1.57,2.37)
   arm.knife=true;arm.grab=step(t,.24,.67)*(1-step(t,1.22,1.55))
   arm.reach=strike;arm.gestureScale=0
   alex.x+=.622*close+.068*strike-.31*back
   alex.z=.075*close
   alex.yaw+=.24*pull-.21*strike
   guest.x+=-.206*pull+.26*stagger+.16*drop
   guest.yaw+=.16*pull-.42*stagger
   other.clutch=step(t,1.12,1.53)
   other.fold=.26*stagger+1.31*drop
   other.snap=hit*.78
   other.open=.41*stagger*(1-drop)
   shot.impact=t-first
   shot.spray={x:.45,y:1.26,z:.15}
   const track=step(t,0,1.25),shake=shot.steady?0:.048*hit
   cam.position.set(lens+.91*track,height-.27*track-.17*drop+shake,wide*(2.39-.74*track+.48*back)-shake)
   cam.lookAt(.28*track,1.39-.087*track-.63*drop,0)
   shot.focus=cam.position.distanceTo({x:.28*track,y:1.39-.087*track-.63*drop,z:.08})
   shot.aperture=2.7
   return
 }else if(push){
   // Track the figures to the window, then let the empty frame linger.
   const grapple=step(t,.16,.55),drive=step(t,.48,1.21)
   alex.x+=.44*grapple+.89*drive
   guest.x+=.91*drive+2.34*step(t,first,first+.63)
   arm.reach=grapple*(1-step(t,1.19,1.61))
   arm.both=true;arm.push=true
   other.fall=step(t,first-.08,first+.61)
   other.fold=0
   shot.flash=hit*.5
 }else{
   const move=step(t,first-.54,first-.04)
   if(id==='shaw'){
     shot.impact=t-(t>=last?last:first)
     shot.spray={x:.4,y:1.27,z:.14}
   }
   arm.knife=!fight
   arm.alternate=fight?Math.max(reach[1],reach[3]):0
   arm.reach=thrust*move
   alex.x+=(width-(fight?.69:.6))*move-.095*finish
   if(fight){
     alex.x+=.11*thrust
     guest.x+=.12*hit
     guest.yaw+=.56*Math.sin(8*t)*hit
     other.reach=.64*step(t,.43,.67)*(1-step(t,.79,1.32))
     other.both=true
   }
 }
 if(id==='sinclair'){
   const age=t-first
   shot.impact=age
   arm.gaze=0;arm.mood='neutral';arm.gestureScale=0
   if(age>=.53){
     // Stay on the same side of the line. Hold his eyes as the arm drops.
     const move=step(age,.53,2.88),dist=(1.1-.17*move)*wide
     arm.raise=1-step(age,.6,1.42)
     arm.down=-.002*step(age,.75,1.66)
     cam.position.set(alex.x+dist*.913,1.679-.022*move,dist*.408)
     cam.lookAt(alex.x+.068,1.637+.026*move,-.028)
     shot.focus=dist-.136
     shot.aperture=3.8
     return
   }
   guest.x+=.18*step(age,0,.4)
 }
 const dolly=step(t,0,cut)
 const pan=push?1.32*step(t,.47,1.55):kind==='blade'?.19*near:fight?.31*near:0
 const depth=(kind==='report'?2.33:push?2.52:2.17)-.27*dolly
 const tremor=shot.steady?0:(fight?.057:id==='sinclair'?.055:.017)*hit
 const x=lens*(1-.38*dolly)+pan
 cam.position.set(x,height+tremor*Math.sin(54*t),depth*wide-(id==='sinclair'&&!shot.steady?.092*hit:0))
 cam.lookAt(pan,1.45-.14*finish+(id==='sinclair'?.06:0),0)
 shot.focus=Math.hypot(depth*wide,x-pan)
 shot.aperture=3.15
}
