// Each move schedules its complete damage footprint before it can resolve.
// Both the simulation and the projected warnings consume these same shapes.
const {PI,sin,cos,hypot,min,max}=Math
export const bosses=[
 ['The Ferryman','Tidal pull','Step between the waves','wake','rush','tide',0x166685],
 ['Needle','Broken record','Cross the groove after it flashes','groove','spokes','echo',0x941848],
 ['The Mourner','Six feet','Leave the marked plots','graves','halo','cross',0x78297a],
 ['High Score','Tilt','Find the open lane','lanes','bounce','grid',0x208751],
 ['Saint Static','Dead air','Get inside the quiet center','halo','sweep','spokes',0x3654ae],
 ['The Bailiff','Contempt','Wait for the charge to lock','rush','cross','graves',0x703429],
 ['The Hook','Tow line','Cut across the chain','chain','rush','lanes',0x985225],
 ['Belladonna','Night bloom','Dodge the petals, then the center','bloom','echo','tide',0x148677],
 ['Whiteout','Salt line','Follow the moving gap','grid','wake','bounce',0x8c93a9],
 ['Switchboard','Cross talk','Watch the second pulse','echo','lanes','sweep',0x2145b8],
 ['The Understudy','Curtain call','Move between the spotlights','sweep','bloom','groove',0x772148],
 ['Delia Rusk','Foreclosure','Chase the last safe lane','cross','grid','spokes',0x973029]
].map(([name,move,hint,...rest],id)=>({name,move,hint,id,color:rest[3],deck:rest.slice(0,3)}))

const summit=[
 ['The Enforcer','Vice','Move across the closing lanes','rush','wake'],
 ['Switchblade','Scissors','Get outside the crossing blades','sweep','chain'],
 ['Mother Glass','Shatter','Step through the center after the flash','halo','echo'],
 ['Iron Regent','Siege','Break sideways from the charge','grid','rush'],
 ['Brood Queen','Hatch','Leave the outer ring before it closes','bloom','graves'],
 ['The Navigator','Binary orbit','Follow the rotating gap','spokes','bounce'],
 ['Wraith','Afterimage','Move past your shadow','echo','cross'],
 ['Red Surgeon','Incision','Sidestep the alternating cuts','lanes','sweep'],
 ['Seraph Zero','Eclipse','Wait inside the halo then dash out','halo','groove'],
 ['The Architect','Collapse','Cross the grid between pulses','tide','grid']
]
export function assignBoss(g,p){
 const n=g.run?Math.floor(g.run.floor/5)-1:0
 const id=g.map.bossId??(g.run?((g.run.seed%12)+n*5)%12:11)
 p.duel={...bosses[id],phase:1,cycle:0,wait:.36,marks:[],remix:Math.floor(n/12),turn:!!(n%2)}
 if(!g.run&&g.map.bossId==null)p.duel.name='Vale'
 p.outfit='chief-'+id
 if(g.run?.mode&&g.run.floor%10===0){
   const i=(g.run.floor/10-1)%10,[name,move,hint,a,c]=summit[i]
   Object.assign(p.duel,{name,move,hint,asc:i+1,deck:['signature',a,c],remix:Math.floor((g.run.floor-1)/100)})
   p.outfit='summit-'+i
 }
 return p.duel
}
export function touches(mark,h){
 const x=h.x-mark.x,z=h.z-mark.z
 if(mark.r!=null){const d=hypot(x,z);return d<=mark.r&&d>=mark.hole}
 const t=x*sin(mark.a)+z*cos(mark.a)
 return t>=0&&t<=mark.len&&Math.abs(x*cos(mark.a)-z*sin(mark.a))<=mark.w
}

export function castMove(g,p,type,ray,h=g.hero){
 const b=p.duel,A=Math.atan2(h.x-p.x,h.z-p.z)
 const phase=b.phase,s=b.turn?1:-1
 const T=(g.easy?1.38:1.14)-.11*(phase-1)
 const length=hypot(h.x-p.x,h.z-p.z)
 const emit=(q,t=0,weight=1)=>{
    b.marks.push({...q,delay:t,life:T,total:T,weight})
 }
 const dot=(x,z,r,t=0,hole=0)=>emit({x,z,r,hole},t)
 const line=(x,z,a,w,len,t=0,charge=false)=>emit({x,z,a,w,len,charge},t,charge?1.25:1)
 const beam=(a,w=.48,t=0,len=15,charge=false)=>line(p.x,p.z,a,w,ray(g.map,p.x,p.z,sin(a),cos(a),len),t,charge)
 const cross=(x,z,a,w,t=0)=>line(x-7*sin(a),z-7*cos(a),a,w,14,t)
 const side=(off,a=A,t=0,w=.58)=>cross(h.x+off*cos(a),h.z-off*sin(a),a,w,t)
 const mark=(off,t=0,r=1.65,a=A)=>dot(h.x+off*cos(a),h.z-off*sin(a),r,t)
 const spin=b.cycle*.38+b.remix*.71
 switch(type){
  case 'signature':
   switch(b.asc){
    case 1:for(let j=0;j<=3;j++)for(const k of [-1,1])side(k*(3-j)*1.45,A,j*.26,.56);break
    case 2:for(let j=0;j<4;j++)for(const k of [-1,1])beam(A+k*(.75-j*.21),.35,j*.25);break
    case 3:mark(0,0,1.45);dot(h.x,h.z,5,.58,2);break
    case 4:beam(A,.96,0,12,true);for(const k of [-1,1])side(k*2,A,.61);break
    case 5:for(let i=0;i<8;i++)dot(h.x+3*sin(i*PI/4),h.z+3*cos(i*PI/4),1.16,.1*i);mark(0,1,2);break
    case 6:for(let i=0;i<7;i++)cross(h.x,h.z,A+i*.33*s,.42,i*.24);break
    case 7:for(let i=0;i<=phase+2;i++)dot(h.x+h.vx*.29*i,h.z+h.vz*.29*i,1.45,i*.28);break
    case 8:for(let i=0;i<6;i++)side((i-2)*1.35,A+i%2*PI/2,.16*i,.54);break
    case 9:dot(h.x,h.z,7,0,2.6);dot(h.x,h.z,3,.77);break
    case 10:for(let i=-2;i<=2;i++){side(i*2,A,.15*(2-Math.abs(i)),.4);side(i*2,A+PI/2,.61,.43)}mark(0,1.15);break
   }
   break
  case 'wake':
   for(let i=0;i<=phase+1;i++)side(i*1.65*s,A+PI/2,.32*i,.76)
   break
  case 'rush':
   beam(A,1.03,0,min(length+3,11),true)
   if(phase>1)dot(h.x,h.z,2.15,.5)
   break
  case 'tide':
   for(let i=0;i<3;i++)dot(p.x,p.z,3+i*2,.35*i,.9+i*2)
   break
  case 'groove':
   for(let i=0;i<3;i++)dot(h.x,h.z,5.5-i*1.85,i*.37,max(0,4-i*2))
   break
  case 'halo':
   dot(h.x,h.z,5.4,0,1.35)
   dot(h.x,h.z,1.6,.79)
   break
  case 'spokes':
   for(let i=0;i<phase+3;i++)beam(A+i*2*PI/(phase+3),.45)
   if(phase>=2)dot(p.x,p.z,2.17,.48)
   break
  case 'graves':
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if((i+j)%2===0)
     dot(h.x+i*2.4,h.z+j*2.4,1.3,Math.abs(j)*.3)
   break
  case 'cross':
   cross(h.x,h.z,spin,.76)
   cross(h.x,h.z,spin+PI*.5,.76,.29)
   if(phase===3)cross(h.x,h.z,spin+PI*.25,.66,.69)
   break
  case 'lanes':
   for(let i=-2;i<=2;i++)if(i!==s)side(i*1.84,A,0,.8)
   if(phase>1)side(s*1.84,A,.76,.86)
   break
  case 'grid':
   for(let i=-1;i<=1;i++){side(i*3,0,0,.63);side(i*3,PI/2,.48,.62)}
   break
  case 'bounce':
   beam(A,.66)
   cross(h.x,h.z,A+s*1.15,.57,.26)
   cross(h.x+2*s,h.z,A-s*.63,.55,.54)
   break
  case 'chain':
   for(let i=0;i<6;i++)dot(p.x+sin(A)*length*i/5,p.z+cos(A)*length*i/5,1.09,(5-i)*.12)
   beam(A,.56,.87)
   break
  case 'bloom':
   for(let i=0;i<5;i++)mark(2.96,.15,1.38,spin+2*PI*i/5)
   mark(0,.72,1.72)
   break
  case 'sweep':
   for(let i=-2;i<=2;i++)beam(A+i*.29*s,.58,(i+2)*.23)
   break
  case 'echo':
   // Two delayed snapshots allow a player to bait the following pulses.
   mark(0,0,1.65)
   for(let i=1;i<=phase;i++)emit({x:h.x,z:h.z,r:1.55,hole:0,snapshot:true},i*.4)
   break
 }
 if(b.remix>0&&phase>=2){
   // Endless encores gain an independently oriented reprise, with an
   // open angle and offset that change on each return of this headliner.
   cross(h.x,h.z,spin*1.79,.53,1.1)
   if(b.remix>1)mark(2*s,1.48,1.37,spin)
 }
 b.turn=!b.turn
 b.active=type
 b.cycle++
 p.yaw=A
 g.emit('warning',p,{phase,race:b.warlord?b.asc:undefined})
 if(b.warlord)b.salvo=1
}
export function duelStep(g,p,dt,visible,d,dmg,ray,move,h=g.hero){
 const b=p.duel,ratio=p.hp/p.maxHp
 if(!b)return false
 if(b.charge){
   const {a}=b.charge
   const n=min(b.charge.left,dt*23)
   move(g.map,p,sin(a)*n,cos(a)*n)
   if((b.charge.left-=n)<=0)b.charge=null
   return true
 }
 if(!b.marks.length){
   if(b.wait>0){b.wait-=dt;return false}
   if(!visible||d>11.5)return false
   b.phase=ratio<=.32?3:ratio<=.67?2:1
   const pattern=b.cycle===0?0:b.phase===1?b.cycle%2:b.phase===2?(b.cycle+1)%3:(b.cycle+2)%3
   castMove(g,p,b.deck[pattern],ray,h)
 }
 p.vx=p.vz=0
 let sounded=false
 for(const m of b.marks){
   if(m.delay>0){
     m.delay-=dt
     if(m.delay<=0&&m.snapshot){m.x=h.x;m.z=h.z}
     continue
   }
   const was=m.life
   m.life-=dt
   if(was>0&&m.life<=0){
     if(g.party){
       for(const ally of g.party)if(!ally.dead&&touches(m,ally))g.hit(ally,dmg*m.weight,p.yaw)
     }else if(touches(m,h))g.hit(h,dmg*m.weight,p.yaw)
     if(m.charge)b.charge={a:m.a,left:max(0,m.len-.52)}
     if(!sounded){
       if(b.salvo){
         b.salvo=0
         const n=9+b.asc+b.phase
         for(let j=0;j<n;j++)g.volley(p,0,5+b.asc*.46,dmg*.6,Math.PI*2*(j+.5)/n+b.cycle*.23,j>0)
       }
       p.recoil=1
       sounded=true
       g.emit('discharge',p)
       g.emit('spark',m.r?m:p)
     }
   }
 }
 for(let i=b.marks.length-1;i>=0;i--)if(b.marks[i].life<-.17)b.marks.splice(i,1)
 if(!b.marks.length)b.wait=(1.05-.19*b.phase)*(1-.65*(g.difficulty?.heat||0))
 return true
}

// World-space trajectories, projected through the gameplay camera. The
// bright leading edge and retracting ticks distinguish timing without color.
export function drawDanger(c,v,p){
 const b=p.duel
 if(!b)return
 c.save()
 for(const m of b.marks){
   if(m.delay>0)continue
   const t=min(1,1-m.life/m.total),burst=m.life<=0
   const point=(x,z,start)=>{const q=v.project({x,z},.115);if(start)c.moveTo(q.x,q.y);else c.lineTo(q.x,q.y)}
   const circle=r=>{
     for(let i=0;i<=52;i++){const a=2*PI*i/52;point(m.x+r*sin(a),m.z+r*cos(a),!i)}
     c.closePath()
   }
   const box=(from,end)=>{
     for(const [i,j] of [[from,-1],[end,-1],[end,1],[from,1]]){
       point(m.x+i*sin(m.a)+j*m.w*cos(m.a),m.z+i*cos(m.a)-j*m.w*sin(m.a),i===from&&j===-1)
     }
     c.closePath()
   }
   c.beginPath()
   if(m.r){circle(m.r);if(m.hole)circle(m.hole)}else box(0,m.len)
   c.fillStyle=burst?'rgba(255,207,138,.56)':'rgba(255,31,70,'+(.12+t*.14)+')'
   c.strokeStyle=burst?'#fff1d7':t>.74?'#ffe483':'#ff5564'
   c.lineWidth=burst?3:1.7;c.fill('evenodd');c.stroke()
   if(!burst){
     if(m.special){
       // Anchor the timer just above the danger zone, clear of the player's feet.
       const at=m.special==='bomb'?{x:m.x,z:m.z-m.r}:m
       const q=v.project(at,m.special==='bomb'?.22:2.35)
       c.save();c.textAlign='center';c.font='bold 13px monospace'
       const label=({nova:'360°',beam:'BEAM',bomb:'BLAST'})[m.special]+' '+(Math.ceil(m.life*10)/10).toFixed(1)
       c.fillStyle='#0a0916e6';c.fillRect(q.x-43,q.y-15,86,21)
       c.fillStyle=t>.68?'#ffe263':m.special==='beam'?'#ff76ef':'#ff9194'
       c.fillText(label,q.x,q.y);c.restore()
     }
     c.beginPath()
     if(m.r)circle(m.hole+(m.r-m.hole)*t)
     else box(0,m.len*t)
     c.setLineDash([6,5]);c.lineWidth=1;c.strokeStyle='#ffdfce';c.stroke();c.setLineDash([])
   }
 }
 c.restore()
}
