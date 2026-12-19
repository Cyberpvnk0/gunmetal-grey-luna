const color=n=>'#'+n.toString(16).padStart(6,'0')
const spokes=['M-4 14L0 -14 4 14 0 8Z','M0 14L-9 0 0 -14 9 0Z','M-12 -8L0 12 12 -8 0 0Z','M-12 0A12 12 0 1 0 12 0A12 12 0 1 0 -12 0','M-10 -9L0 12 10 -9M0 12V-14','M-12 6L-3 -9 4 9 12 -7','M-15 0L0 -5 15 0 0 5Z','M-10 11L0 4 10 11M-10 3L0 -4 10 3M-10 -5L0 -12 10 -5','M-10 -10L10 10M-10 10L10 -10','M0 -12L11 8H-11ZM0 12L11 -8H-11Z']
export function sigil(w){
 return '<svg class="gun" viewBox="-46 -25 92 50" style="color:'+color(w.tint)+'" aria-hidden="true"><g stroke="currentColor" fill="none"><circle r="20" stroke-width="2" stroke-dasharray="'+(5+w.mode)+' 4"/><circle r="17" opacity=".38"/><path d="M-37 0H-23M23 0H37"/><path stroke-width="2.2" d="'+spokes[w.shape]+'"/></g></svg>'
}
export function drawFields(c,v,g){
 const pool=g.fieldFX??=[]
 for(const e of g.events)if(e.type==='field')pool.push({...e,start:g.time})
 while(pool.length>38||pool.length&&g.time-pool[0].start>.40)pool.shift()
 const hasBolts=g.spellBolts?.length>0
 if(!pool.length&&!g.hero.boost&&!hasBolts)return
 c.save();c.globalCompositeOperation='lighter'
 // Ground zones are rendered organically in 3D via GPU-instanced particles in fx.js
 // (eliminating oversized flat 2D concentric rings/ellipses over the battlefield).

 // Render live travelling Mage spell projectiles and Weaver projected blade waves
 if(hasBolts){
   for(const b of g.spellBolts){
     const p=v.project(b,1.05)
     const tailLen=Math.min(1.45,b.speed*.068)
     const tail=v.project({x:b.x-Math.sin(b.yaw)*tailLen,z:b.z-Math.cos(b.yaw)*tailLen},1.05)
     const col=color(b.tint||0x66e8ff)
     const dx=p.x-tail.x,dy=p.y-tail.y,ang=Math.atan2(dy,dx)
     const unit=Math.max(12,Math.abs(v.project({x:b.x+1,z:b.z},1.05).x-p.x))
     c.save()
     if(b.wave){
       // Sleek razor-thin projected blade wave (no heavy opaque fill)
       const r=Math.max(15,(b.r||.85)*unit*1.05)
       c.translate(p.x,p.y);c.rotate(ang)
       c.strokeStyle=col;c.lineCap='round';c.lineWidth=4.5;c.globalAlpha=.34
       c.beginPath();c.arc(0,0,r,-.88,.88,false);c.stroke()
       c.strokeStyle=col;c.lineWidth=2.2;c.globalAlpha=.78
       c.beginPath();c.arc(0,0,r*.98,-.82,.82,false);c.stroke()
       c.strokeStyle='#ffffff';c.lineWidth=1.3;c.globalAlpha=.92
       c.beginPath();c.arc(0,0,r*1.01,-.68,.68,false);c.stroke()
     }else{
       const r=Math.max(5.5,(b.r||.32)*unit*.68)
       const grad=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r*1.9)
       grad.addColorStop(0,'#ffffff');grad.addColorStop(.30,col+'cc');grad.addColorStop(1,col+'00')
       c.fillStyle=grad;c.globalAlpha=.86
       c.fillRect(p.x-r*1.9,p.y-r*1.9,r*3.8,r*3.8)
       // Tapered comet core streak
       const streak=c.createLinearGradient(tail.x,tail.y,p.x,p.y)
       streak.addColorStop(0,col+'00');streak.addColorStop(.6,col+'99');streak.addColorStop(1,'#ffffff')
       c.strokeStyle=streak;c.lineCap='round';c.lineWidth=Math.max(2.6,r*.52);c.globalAlpha=.85
       c.beginPath();c.moveTo(tail.x,tail.y);c.lineTo(p.x,p.y);c.stroke()
     }
     c.restore()
   }
 }
 if(g.hero.boost){
   const grad=c.createRadialGradient(v.w/2,v.h/2,v.h*.30,v.w/2,v.h/2,v.w*.60)
   grad.addColorStop(0,'#2454ff00');grad.addColorStop(1,'#2bdfff2c')
   c.fillStyle=grad;c.fillRect(0,0,v.w,v.h)
   if(g.party){
     c.strokeStyle='#74f9ff55';c.lineWidth=1.6;c.beginPath()
     for(const p of g.shots){
       const a=v.project(p,1),b=v.project({x:p.x-.68*Math.sin(p.yaw),z:p.z-.68*Math.cos(p.yaw)},1)
       c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)
     }
     c.stroke()
   }
 }
 for(const e of pool){
   const dur=e.shape===17?.38:e.shape===13||e.shape===16?.24:.34
   const t=Math.min(1,(g.time-e.start)/dur)
   if(t>=1)continue
   const k=1-(1-t)**4,s=e.shape,m=e.mode||0
   const from=v.project(e,s===10?.75:s===14?.93:1.22),end=v.project({x:e.tx??e.x,z:e.tz??e.z},s===12?1:.92)
   const size=Math.abs(v.project({x:e.x+1,z:e.z},1.22).x-from.x),r=Math.min(e.area*size,190)
   const x=end.x-from.x,y=end.y-from.y,d=Math.hypot(x,y)
   c.save();c.translate(from.x,from.y);c.rotate(Math.atan2(y,x))
   const col=color(e.tint)
   c.strokeStyle=col;c.fillStyle=col;c.lineJoin='round';c.lineCap='round'
   function stroke(w=2.4){
     c.globalAlpha=.20*(1-t);c.lineWidth=w*2.6*(1-t*.4);c.stroke()
     c.globalAlpha=.82*(1-t);c.lineWidth=w;c.stroke()
     c.strokeStyle='#fff';c.lineWidth=Math.max(1,w*.42);c.stroke();c.strokeStyle=col
   }
   function glow(u,l,opacity){
     if(l<=1)return
     const clamped=Math.min(l,84)
     const gradient=c.createRadialGradient(u,0,0,u,0,clamped)
     gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.24,col+'cc');gradient.addColorStop(1,col+'00')
     c.fillStyle=gradient;c.globalAlpha=opacity*(1-t)
     c.fillRect(u-clamped,-clamped,clamped*2,clamped*2);c.fillStyle=col
   }
   function burst(u,l,progress=k){
     const cap=Math.min(l,96)
     glow(u,cap*(.26+.28*progress),.56)
     c.save();c.translate(u,0)
     const amount=m===6?8:12
     for(let i=0;i<amount;i++){
       c.rotate(2.39996)
       const travel=cap*(.22+.64*((i*17)%23)/23)*(m===4||m===9?1-progress:progress)
       const length=3+(i%4)*2.2
       c.globalAlpha=(1-t)**1.2*(.86-i%3*.16)
       c.beginPath()
       if(m===0||m===2||m===4||m===9){
         // Sharp directional lightning / energy needles
         c.moveTo(travel,0);c.lineTo(travel+length*.6,-length*.45);c.lineTo(travel+length*1.35,length*.2)
         c.lineWidth=1.4;c.stroke()
       }else if(m===1||m===6){
         // Faceted frost / stone shards
         c.moveTo(travel+length,0);c.lineTo(travel,-2.2);c.lineTo(travel-4.5,0);c.lineTo(travel,2.2);c.closePath();c.fill()
       }else if(m===5||m===8){
         // Droplet streaks
         c.ellipse(travel,0,length*.42,1.5,0,0,6.29);c.fill()
       }else{
         // Crisp glowing sparks
         c.moveTo(travel,0);c.lineTo(travel+length*1.4,0)
         c.lineWidth=1.7;c.stroke()
       }
     }
     c.restore()
   }
   if(s!==13&&s!==14&&s!==15&&s!==16&&s!==17)glow(0,12+6*(1-k),.62)
   c.beginPath()
   if(s===15){
     // Implosion pull filaments (Void/Force) — clean inward streaks, no solid ring
     c.translate(d,0)
     const stage=Math.min(1,t/.82)
     for(let j=0;j<14;j++){
       c.rotate(2.39996)
       const a=Math.min(r,110)*(1-stage)*(.42+.44*Math.sin(j*7))
       c.moveTo(a,0);c.quadraticCurveTo(a*.78,-a*.26,a*.48,-a*.16)
     }
     stroke(1.9)
     glow(0,Math.min(r,90)*(t>.8?.52:.16),.8)
   }else if(s===13){
     // Sculpted stylized melee crescent slash trail (sleek tapered plasma/steel crescent + bright edge + sparks)
     const dir=e.side>=0?1:-1
     const arcSpan=Math.min(e.arc||2.0,2.35)
     const a0=-arcSpan*.48*dir
     const head=a0+arcSpan*dir*Math.min(1,(t*4.2)**.52)
     const tail=a0+arcSpan*dir*Math.max(0,(t-.10)/.90)*.74
     const outerR=Math.min(r,112)*(.86+.10*k)
     const innerR=outerR*(.62+.18*t)
     const fade=(1-t)**1.25
     const drawCrescent=(rOut,rIn,tA,hA,alphaMult)=>{
       const segs=12
       c.beginPath()
       for(let i=0;i<=segs;i++){
         const f=i/segs,ang=tA+(hA-tA)*f
         const rad=rIn+(rOut-rIn)*(0.35+0.65*Math.sin(f*Math.PI*.85))
         const px=Math.cos(ang)*rad,py=Math.sin(ang)*rad
         if(i===0)c.moveTo(px,py);else c.lineTo(px,py)
       }
       for(let i=segs;i>=0;i--){
         const f=i/segs,ang=tA+(hA-tA)*f
         const taper=Math.sin(f*Math.PI)
         const rad=rOut-(rOut-rIn)*taper*(.78-.22*f)
         c.lineTo(Math.cos(ang)*rad,Math.sin(ang)*rad)
       }
       c.closePath()
       const grad=c.createRadialGradient(0,0,rIn*.75,0,0,rOut*1.04)
       grad.addColorStop(0,col+'00')
       grad.addColorStop(.52,col+'aa')
       grad.addColorStop(.86,col+'ee')
       grad.addColorStop(1,'#ffffff')
       c.fillStyle=grad;c.globalAlpha=(e.energy?.68:.50)*fade*alphaMult;c.fill()
       const aMin=Math.min(tA,hA),aMax=Math.max(tA,hA)
       c.beginPath();c.arc(0,0,rOut*.98,aMin,aMax)
       c.strokeStyle=col;c.lineWidth=Math.max(2.2,6.5*(1-t));c.globalAlpha=(e.energy?.52:.36)*fade*alphaMult;c.stroke()
       c.strokeStyle='#ffffff';c.lineWidth=Math.max(1.2,2.8*(1-t));c.globalAlpha=(e.energy?.92:.78)*fade*alphaMult;c.stroke()
     }
     drawCrescent(outerR,innerR,tail,head,1)
     if(e.cross)drawCrescent(outerR*.88,innerR*.88,-tail,-head,.85)
     for(let i=0;i<7;i++){
       const f=.16+.80*(i/6),ang=tail+(head-tail)*f
       const sr=outerR*(.84+.20*((i*11)%5)/5+t*.18)
       const px=Math.cos(ang)*sr,py=Math.sin(ang)*sr
       const len=(8+11*(1-t))*dir
       c.strokeStyle=i%2?'#ffffff':col;c.lineWidth=1.6;c.globalAlpha=.86*fade
       c.beginPath();c.moveTo(px,py);c.lineTo(px-Math.sin(ang)*len,py+Math.cos(ang)*len);c.stroke()
     }
   }else if(s===16){
     // High-impact piercing stab lance (tapered plasma/steel spear + shockwave chevrons + tip flash)
     const len=Math.min(Math.max(d,r*1.08),136)*Math.min(1,t*4.8)
     const fade=(1-t)**1.25
     const w=(8+6*(1-t))*(1-t*.5)
     const grad=c.createLinearGradient(0,0,len*1.08,0)
     grad.addColorStop(0,col+'00');grad.addColorStop(.45,col+'cc');grad.addColorStop(.82,col+'ff');grad.addColorStop(1,'#ffffff')
     c.fillStyle=grad;c.globalAlpha=.74*fade
     c.beginPath()
     c.moveTo(len*.08,0);c.lineTo(len*.76,-w);c.lineTo(len*1.10,0);c.lineTo(len*.76,w);c.closePath();c.fill()
     c.strokeStyle='#ffffff';c.lineWidth=Math.max(1.4,2.8*(1-t));c.globalAlpha=.96*fade
     c.beginPath();c.moveTo(len*.20,0);c.lineTo(len*1.12,0);c.stroke()
     for(const cx of [.62,.88])for(const sign of [-1,1]){
       c.strokeStyle=cx>.8?'#ffffff':col;c.lineWidth=cx>.8?2.0:1.5;c.globalAlpha=.76*fade
       c.beginPath();c.moveTo(len*cx,0);c.lineTo(len*(cx-.26),sign*(10+14*k));c.stroke()
     }
     glow(len,Math.min(r*.34,38),.85)
   }else if(s===17){
     // Signature 360° 2x Cyclone / Spin Cleave: vivid twin sculpted sweeping energy vortex blades + sparks!
     const spins=e.spins||2
     const rot=t*Math.PI*2*spins
     const outerR=Math.min(r,124)*(.86+.14*k)
     const fade=(1-t)**1.15
     for(let arm=0;arm<2;arm++){
       const head=rot+arm*Math.PI
       const span=2.05
       const rOut=outerR*(arm===0?1.0:.84)
       const rIn=rOut*(.64+.14*t)
       const segs=14
       c.beginPath()
       for(let i=0;i<=segs;i++){
         const f=i/segs,ang=head-span*(1-f)
         const rad=rIn+(rOut-rIn)*(.28+.72*f)
         const px=Math.cos(ang)*rad,py=Math.sin(ang)*rad
         if(i===0)c.moveTo(px,py);else c.lineTo(px,py)
       }
       for(let i=segs;i>=0;i--){
         const f=i/segs,ang=head-span*(1-f)
         const rad=rOut-(rOut-rIn)*(1-f*.82)*(.75*Math.sin(f*Math.PI))
         c.lineTo(Math.cos(ang)*rad,Math.sin(ang)*rad)
       }
       c.closePath()
       const grad=c.createRadialGradient(0,0,rIn*.7,0,0,rOut*1.04)
       grad.addColorStop(0,col+'00')
       grad.addColorStop(.55,col+'bb')
       grad.addColorStop(.88,col+'ff')
       grad.addColorStop(1,'#ffffff')
       c.fillStyle=grad;c.globalAlpha=(e.energy?.72:.54)*fade;c.fill()
       c.beginPath();c.arc(0,0,rOut*.99,head-span*.92,head)
       c.strokeStyle=col;c.lineWidth=Math.max(2.4,6.4*(1-t));c.globalAlpha=.56*fade;c.stroke()
       c.strokeStyle='#ffffff';c.lineWidth=Math.max(1.4,2.8*(1-t));c.globalAlpha=.94*fade;c.stroke()
       glow(Math.cos(head)*rOut,18,.55)
     }
     for(let i=0;i<10;i++){
       const a=rot*1.18+i*(Math.PI*2/10)
       const sr=outerR*(.72+.34*((i*7)%5)/5+t*.18)
       c.strokeStyle=i%2?'#ffffff':col;c.lineWidth=1.6;c.globalAlpha=.86*fade
       c.beginPath();c.moveTo(Math.cos(a)*sr,Math.sin(a)*sr)
       c.lineTo(Math.cos(a+.20)*(sr+11),Math.sin(a+.20)*(sr+11));c.stroke()
     }
   }else if(s===0||s===4||s===5||s===10){
     for(const dir of s===4?[-1,0,1]:[0]){
       c.moveTo(0,0)
       for(let i=1;i<=12;i++){
         const j=i/12
         c.lineTo(d*j,dir*.38*d*j+((m===2||s===5)&&i<12?Math.sin(i*17+t*9)*8:s===10?Math.sin(j*6.28)*Math.min(r,60)*.5:0))
       }
     }
     stroke(2.2)
   }else if(s===2||s===11){
     // Wind / Force Blast directional kinetic filaments (clean, non-obstructive)
     for(let i=1;i<=15;i++){
       const a=Math.sin(i*37)*.68,front=d*k*(.34+.64*((i*7)%23)/23)
       const offset=a*Math.min(r,110)*front/Math.max(d,1),tail=front*(.60+.30*t)
       c.moveTo(tail,offset*.61)
       c.quadraticCurveTo((tail+front)*.5,offset*.81+Math.cos(i)*6,front,offset)
     }
     stroke(2.0);glow(d*k*.46,Math.min(48,r*.38),.30)
   }else if(s===1){
     const travel=Math.min(1,t*5.5)
     for(let i=3;i>=0;i--)glow(d*travel-i*Math.min(d*travel/4,6),Math.max(4,size*.42-i*2.5),.82-i*.18)
     if(travel===1)burst(d,r*.78,1-(1-(t-1/5.5)*1.22)**5)
   }else if(s===6||s===8){
     const rr=Math.min(r,84)
     for(const f of s===8?[-.62,.62]:[0]){c.moveTo(d-rr*f,-rr*(f?.66:.88));c.lineTo(d+rr*f,rr*(f?.66:.88))}
     stroke(2.2)
   }else if(s===7){
     for(let j=1;j<=3;j++)burst(j*d/3,r*.72)
   }else if(s===12){
     // Exosuit shield hit: tight shimmering hexagonal ward shards around actor (no giant circle!)
     const rr=Math.min(size*.88,46)
     for(let i=0;i<6;i++){
       const a=i*Math.PI/3+t*.4
       c.globalAlpha=.55*(1-t)
       c.beginPath()
       c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)
       c.lineTo(Math.cos(a+.75)*rr,Math.sin(a+.75)*rr)
       c.lineWidth=2.0;c.stroke()
     }
     burst(0,rr*.85)
   }else burst(d,r*.76)
   if(s===0||s===4||s===5||s===6||s===8)burst(d,Math.min(34,r*.72))
   c.restore()
 }
 c.restore()
}
