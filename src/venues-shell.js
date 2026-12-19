import {kit,R,sides,many,BLACK,DARK,IRON,STEEL,IVORY,GOLD,BRASS,WOOD,TILE,VIOLET,RED,ORANGE,BLUE,LEAF} from './venues-kit.js'

// Exterior edges are part of the scene. A gap beyond the rail reveals
// neighboring towers, harbor water, or subway stock behind the playable area.
const roofs=['roof','pier','garden']
const elegant=['grand','chapel','velvet','club','gallery','glass']
const concrete=['roof','pier','mill','rail','brick','motel']
const floors={
 pier:[0x445064,.78,1],roof:[0x424a5c,.45,3],rail:[0x686765,.38,3],garden:[0x394c47,.12,1],
 mill:[0x4a4e59,.3,3],brick:[0x645155,.3,4],motel:[0x49444a,.78,1],
 grand:[0x80756c,.47,2],gallery:[0x706e76,.61,2],glass:[0x586976,.44,2],
 pool:[0x66898e,.51,3],clinic:[0x848d95,.41,3],chapel:[0x593f3a,.12,4],
 velvet:[0x542e43,.17,4],club:[0x4c3555,.55,3]
}

function promenade(m,v){
 const {w,d,level,index,style,accent:a,fill:f}=v,{b,c,o,ring,trim,sign,lamp,glow,roll,rand}=kit(m)
 const [col,wet,mat]=floors[style],outdoor=level%2===0
 m.floor(0,0,w+3,d+3,col,wet,mat)
 m.floor(0,0,w+28,d+32,0x162036,.3,1,-.04)
 // Three different finishes separate the entrance and back rooms from
 // the central court. Keep every change in material flush to the foot plane.
 if(elegant.includes(style)){
   const inset=style==='glass'?0x394852:style==='chapel'?0x852739:style==='gallery'?0x96929d:0x362039
   const width=[3.2,4.2,6.4,9][index%4],x=index%3===0?0:m.start.x*.28
   m.floor(x,0,width,d,inset,wet*.4,0,.012)
   for(const s of sides){
     b(x+s*(width*.5-.09),.028,0,.056,.013,d,GOLD,.75)
     b(x+s*(width*.5-.18),.027,0,.021,.014,d,IVORY)
     b(s*(w*.5-.18),.026,0,.21,.025,d,BRASS)
   }
   for(const z of [-d/3,0,d/3]){
     const radius=width*.44
     if(style==='club'){
       many(8,j=>many(8,k=>{
         const step=width*.111
         if((j+k+index)%4===0)return
         b(x+(j-3.5)*step,.035,z+(k-3.5)*step,step*.88,.012,step*.88,(j+k)%2?a:f,.14+rand()*.32)
       }))
     }else if(style==='glass'){
       for(const s of sides){
         b(x+s*radius*.52,.038,z,radius*1.13,.026,.042,GOLD,.9,s*.52)
         b(x+s*radius*.52,.04,z+.48,radius*1.13,.026,.042,GOLD,.9,s*.52)
       }
     }else if(style==='gallery'){
       for(const s of [.51,.72,.96])trim(x,.035,z,radius*2*s,radius*2*s,.041,s===.51?a:STEEL)
     }else{
       ring(x,.035,z,radius,.068,GOLD,.9)
       ring(x,.037,z,radius-.121,.029,BRASS)
       many(12,i=>{
         const angle=i*Math.PI/6
         b(x+Math.sin(angle)*radius,.041,z+Math.cos(angle)*radius,.09,.017,.114,IVORY,.95,angle)
       })
       sign(index===5?'NY':index===10?'O':index===2?'V&S':index===46?'$':index===14?'+':v.name.slice(0,1),x,.051,z,radius*.91,radius*.74,BRASS)
     }
   }
 }else if(concrete.includes(style)){
   const route=style==='rail'||[6,26,37].includes(index)?0:style==='brick'?m.exit.x*.34:m.start.x*.35
   m.floor(route,0,3.3,d,.5>rand()?0x424550:0x343b4d,wet,1,.01)
   for(const s of sides){
     b(s*(w*.5-.41),.032,0,.12,.02,d,style==='rail'?0xffb22d:IRON,.65)
     if(style==='rail')b(s*(w*.5-1),.022,0,.25,.036,d,0xf2c356,.88)
     else if(style==='mill')many(13,i=>b(route+s*1.62,.026,-d*.465+i*d*.076,.069,.023,d*.066,i%4===0?IVORY:BRASS,.81))
     else many(26,i=>b(route+s*1.62,.026,-d*.48+i*d*.038,.076,.023,d*.023,i%4===0?IVORY:BRASS,.81))
   }
   for(const z of [-.28*d,.23*d]){
     many(8,i=>b(route-1.445+i*.4,.036,z,.145,.02,.46,0xe4bc67,.9,-.34))
     sign(z>0?'KEEP CLEAR':v.banner,route,.043,z+.68,2.88,.46,0xf1d19a)
   }
 }else if(style==='garden'){
   m.floor(0,0,3.85,d,0x837777,.42,3,.014)
   for(const z of [-15,-6.2,8,17]){
     m.floor(0,z,w,2.02,0x786f69,.45,3,.016)
     for(const s of sides)b(0,.02,z+s*1.016,w,.018,.08,STEEL)
   }
 }else{
   for(const s of sides){
     m.floor(s*.33*w,0,.25*w,d,0x47535d,.26,3,.01)
     for(const u of [.21,.45])b(s*u*w,.03,0,.08,.02,d,f,.87)
     many(16,j=>b(s*.33*w,.031,(j-7.5)*d/16,3.9,.01,.04,IVORY))
   }
 }
 // Painted stage markings and old adhesive residue give each room a scale.
 if(index===19||index===31||index===39){
   trim(0,.041,0,w*.84,d*.76,.107,IVORY,.8)
   ring(0,.043,0,4.9,.11,RED,.93,48)
   ring(0,.044,0,1.68,.072,IVORY,1,30)
   for(const z of [-d*.26,0,d*.26])b(0,.034,z,w*.84,.02,.123,z?BLUE:RED)
 }else if(index===29){
   for(let i=-2;i<=2;i++){
     m.floor(4.4*i,0,2.74,24,0x98603b,.32,4,.026)
     for(const s of sides)b(i*4.4+s*1.32,.052,0,.133,.019,24,BLACK)
     sign(String(18+i),4.4*i,.06,10.64,.76,.42,IVORY)
   }
 }else if(index===6||index===26||index===37){
   for(const s of sides)for(let i=-5;i<=4;i++){
     const z=(i+.5)*(d-8)/9
     b(s*w*.342,.044,z,5.4,.011,.08,0xb5ab90)
     if(i!==4)sign(String((s<0?30:40)+i),s*w*.218,.064,z+.51,.54,.29,IVORY)
   }
 }
 if(outdoor||style==='pool'||style==='mill'){
   many(23,i=>{
     const x=(rand()-.5)*w*.89,z=(rand()-.5)*d*.89
     m.puddle(x,z,.32+1.59*rand(),.34+1.08*rand(),.05+i*.0002,rand()*Math.PI)
   })
 }
 // Edge grime, seam drains, paper receipts and windblown leaves.
 for(const s of sides)many(16,i=>{
   const x=s*(w/2-.45-rand()*.55),z=(i-7.6)*d/16
   const tidy=elegant.includes(style)||style==='clinic'||style==='pool'
   if(!tidy&&i%4===0){
     b(x,.045,z,.58,.045,.77,DARK)
     many(8,k=>b(x,.075,z+(k-3.5)*.084,.56,.026,.031,STEEL))
   }
   const petals=style==='garden'||index===7||index===2
   many(petals?15:tidy?2:6,j=>{
     const u=x-s*rand()*1.36,h=j*.001+.065,t=z+.78*rand()
     if(petals)b(u,h,t,.07,.015,.12,roll([LEAF,BRASS,0xb45034,a]),0,rand()*4)
     else if(j===1&&!tidy){
       b(u,h,t,.21,.012,.31,0xa3a59d,0,.35)
       b(u,h+.009,t,.148,.007,.027,IRON,0,.35)
     }else b(u,h,t,.022+.09*rand(),.014,.04,roll([IRON,TILE,STEEL,BRASS,DARK]),0,rand()*5)
   })
 })
 const title=v.name.toUpperCase()
 const x=m.start.x*.75
 sign(title,x,.084,m.start.z-1.94,Math.min(5.1,title.length*.31+.9),.65,IVORY)
 sign(v.area.toUpperCase(),x,.082,m.start.z-1.23,Math.min(v.area.length*.19,4),.31,a)
 lamp(x,1.76,m.start.z,f,5,1.18)
}

function horizon(m,v,side){
 const {w,d,style,accent:a,fill:f}=v
 const x=side*w/2,{b,c,line,sign,lamp,glow,rand,roll}=kit(m)
 const pier=style==='pier'
 if(pier){
   m.floor(x+side*5,0,9.3,d+14,0x133254,.98,1,.015)
   many(95,i=>b(x+side*(.51+rand()*8.9),.036,(rand()-.5)*d,.12+rand()*.76,.012,.037,i%6?0x305470:a,.47,rand()*.62))
   for(const z of [-d*.32,d*.22]){
     const h=kit(m,x+side*4.7,z,side>0?Math.PI:0)
     h.b(0,.3,0,3.58,1.2,12,IRON)
     h.b(0,.95,0,3.44,.17,11.75,STEEL)
     h.b(0,1.65,-1.55,2.86,1.36,6.52,IVORY)
     h.b(0,2.13,-1.55,2.91,.64,6.58,BLACK)
     h.b(0,2.5,-1.55,3.11,.16,6.83,DARK)
     h.c(0,3.28,-2.1,.56,1.6,RED)
     h.c(0,4.03,-2.1,.6,.33,BLACK)
     for(const s of sides)many(8,i=>{
       h.b(s*1.462,2.15,-4.45+i*.82,.025,.4,.59,i%3?f:IVORY,.9)
       h.b(s*1.763,1.38,-5.5+i*1.54,.047,.71,.047,STEEL)
     })
     h.sign('NYC',0,2.595,.02,1.98,.76,IVORY)
   }
 }else if(style==='garden'){
   m.floor(x+side*4,0,8,d+4,0x1d4541,.15,1,.012)
   many(27,k=>{
     const px=x+side*(1.67+rand()*5.5),z=(k-13)*d/25
     const h=1.5+rand()*3.2
     c(px,h/2,z,.22,h,WOOD,0,6,.095)
     for(const s of sides)line(px,h*.64,z,px+s*.64,h,z+.31,.085,WOOD)
     many(4,i=>m.ball(px+(rand()-.5)*1.5,h+rand()*.78,z+rand(),1.28,.87,1.21,roll([0x12302b,0x164745,0x326255])))
   })
 }else{
   many(13,i=>{
     const u=x+side*(3.95+rand()*1.88),z=(i-6)*5.9,h=rand()*10-1
     b(u,h-8,z,5.4,16,5.79,roll([0x2a2845,0x1e2438,0x292941,0x172130]))
     b(u,h,z,5.5,.33,5.79,IRON)
     b(u,h+.55,z,2.01,1.13,2.98,STEEL)
     many(6,j=>many(5,k=>{
       if(rand()<.42)return
       b(u-side*2.72,h-1.4-j*2.5,z+(k-2)*1.04,.022,1.26,.62,roll([0xffbd68,f,0x7baef9]),rand()*.91+.32)
     }))
   })
 }
 many(16,i=>{
   const z=(i-7.5)*d/16
   b(x+side*.14,.31,z,.28,.62,d/16-.016,IRON)
   b(x,.67,z,.056,.059,d/16+ .01,STEEL)
   b(x,.98,z,.083,.072,d/16+.01,i%4===0?a:STEEL,i%4===0?1.3:0)
   b(x,.59,z-d/32,.104,1.12,.11,STEEL)
   if(i%3===0){
     c(x+side*.36,1.59,z,.081,3.12,DARK)
     line(x+side*.36,2.6,z,x,3,z,.09,STEEL)
     b(x,3.12,z,.54,.24,.59,IRON)
     b(x,2.99,z,.47,.056,.46,IVORY,1.4)
     glow(x,2.96,z,IVORY,1.66,.54)
   }
 })
}

function platform(m,v,side){
 const {w,d,accent:a,index}=v
 const x=side*(w/2+.3),{b,sign,lamp,glow}=kit(m)
 const bus=index===43
 b(x+side*.2,.02,0,.65,.11,d,BRASS)
 for(const s of sides)b(x+side*2.7+s*.84,.15,0,.118,.19,d+19,STEEL)
   many(65,i=>b(x+side*2.7,.024,(i-32),3.14,.18,.28,IRON))
 if(index!==27||side>0)many(4,j=>{
   const p=kit(m,x+side*2.73,(j-1.5)*(bus?14:16)+side*2.4)
   const L=bus?11.2:15.7
   p.b(0,1.428,0,2.95,2.518,L,STEEL)
   p.b(0,1.937,0,3.02,.854,L-.05,DARK)
   p.b(0,1.24,0,3,.157,L-.03,bus?BLUE:a,.85)
   p.b(0,2.72,0,2.75,.325,L-.09,0x8895a5)
   for(const u of sides){
     p.b(0,2.92,u*3,1.67,.23,2.61,IRON)
     for(let i=-4;i<=4;i++)p.b(0,3.044,u*3+i*.211,1.43,.016,.07,BLACK)
   }
   many(11,i=>{
     const z=(i-5)*L/11
     p.b(-1.524*side,1.929,z,.025,.587,L/11-.14,i%3===2?IRON:IVORY,i%3===2?0:.94)
     if(i%3===2)p.b(-1.508*side,.89,z,.056,1.32,1.12,IRON)
   })
   p.sign(bus?'77':'F',0,2.49,L/2+.029,.45,.46,IVORY,ORANGE,0,0)
 })
}

function enclosure(m,v){
 const {w,d,accent:a,fill:f,style,banner,index}=v
 const classy=elegant.includes(style)
 const satin=style==='velvet'||style==='club',glass=style==='glass'||style==='gallery'
 const mill=style==='mill'||style==='rail',outdoor=roofs.includes(style)
 const wall=glass?0x8297a3:satin?0x4d1438:classy?0x695456:mill?0x505761:style==='brick'?0x593338:0x41495d
 const trim=classy?GOLD:STEEL
 const {b,c,sign,lamp,line,glow}=kit(m)
 for(const s of sides){
   const x=w/2*s
   if(outdoor)horizon(m,v,s)
   else if(style==='rail')platform(m,v,s)
   else{
     const bays=10,len=d/bays
     many(bays,j=>{
       const z=(j-4.5)*len,q=kit(m,x,z,-R*s)
       q.b(0,1.56,-.43,len+.018,3.5,.69,wall)
       q.b(0,3.35,-.43,len+.021,.22,.85,DARK)
       q.b(0,3.45,-.44,len,.067,.68,trim)
       q.b(0,.13,-.032,len,.25,.12,BLACK)
       q.b(-len/2,1.64,-.23,.34,3.42,.55,DARK)
       if(satin){
         many(15,i=>q.c((i-7)*len/16,1.74,-.204,.205,3.16,i%2?0x771336:0x601239,0,7))
         q.b(0,1.05,.013,len,.053,.054,GOLD)
         q.b(0,3.06,.025,len,.065,.073,f,1.3)
       }else if(mill){
         many(18,i=>q.b((i-8.5)*len/18,1.71,-.076,.069,2.99,.09,IRON))
         for(const y of [.3,2.63,2.92]){
           q.line(-len/2,y,.062,len*.5,y,.062,.088,y>2.8?a:STEEL)
           for(const px of [-1,1])q.b(px,y,.085,.079,.27,.237,DARK)
         }
         q.b(0,1.67,-.016,len*.64,1.65,.103,IRON)
         many(13,i=>q.b(0,.954+i*.119,.045,len*.56,.052,.087,STEEL))
       }else if(style==='chapel'){
         q.b(0,1.82,-.026,1.68,2.523,.15,BLACK)
         many(5,i=>many(8,k=>q.b((i-2)*.31,.8+.284*k,.062,.255,.235,.059,q.roll([a,f,BLUE,RED,IVORY]),1.06)))
         q.c(-1.31,1.66,-.06,.18,3.21,GOLD)
         q.c(1.31,1.66,-.06,.18,3.21,GOLD)
       }else if(style==='clinic'||style==='pool'){
         for(let t=0;t<6;t++)q.b(0,.231+t*.528,-.025,len-.2,.452,.116,t===2?f:0xbabbb8,t===2?.8:0)
         many(9,i=>q.b((i-4)*len/10,1.63,.033,.02,3.16,.014,IRON))
       }else{
         q.b(0,1.65,-.019,len-.83,2.22,.16,DARK)
         for(let i=-2;i<=2;i++)for(const k of sides){
           q.b(i*(len-1)/5,1.65+k*.525,.063,(len-1.3)/5,.996,.05,glass?(k===1?0x356382:0x203646):q.rand()<.71?0x172033:0xa2764f,glass?.96:.88)
         }
         if(style==='brick'||style==='motel'){
           q.b(0,3.01,.033,len-.12,.41,.13,BLACK)
           q.sign(j%2?banner:v.name.toUpperCase(),0,3.043,.117,len-.27,.39,j%2?a:f,null,0,0)
           many(13,i=>q.b((i-6)*(len-.53)/13,2.674,.124,(len-.554)/13,.047,.43,i%2?a:BLACK,.8,0,.19))
         }
         for(const y of [.46,2.82])q.b(0,y,.053,len-.62,.07,.177,trim)
       }
       if(j%2===0){
         q.b(0,3.475,-.409,len-.74,.027,.052,s<0?a:f,1.46)
         q.glow(0,3.47,-.425,s<0?a:f,2.46,.52)
       }
     })
   }
   many(8,j=>{
     const z=(j-3.5)*d/8,col=(j+(s===1?1:0))%3===0?IVORY:s<0?a:f
     lamp(x-s*.92,1.93,z,col,6.95,1.47)
     glow(x,1.57,z,col,1.67,.36)
     if(!outdoor)b(x,1.63,z,.086,1.21,.104,col,1.78)
   })
 }
 // A low parapet at the camera side keeps the entrance unobscured.
 b(0,.21,d/2+.44,w+.9,.48,.86,wall)
 b(0,.474,d/2+.52,w+.96,.07,.64,trim)
 const {x}=m.exit,z=-d/2
 b(0,1.88,z-.56,w+1.75,4.12,1.02,wall)
 for(const y of [.3,2.81,3.91])b(0,y,z-.023,w,.089,.13,trim)
 many(Math.floor(w/1.5),i=>{
   const px=1.5*i-w*.5+.75
   if(Math.abs(px-x)<2.64)return
   b(px,1.63,z-.016,1.33,2.18,.091,BLACK)
   b(px,1.61,z+.048,1.17,2,.051,IRON)
   b(px,2.55,z+.096,1.076,.077,.046,i%2?a:f,1.39)
 })
 b(x,1.45,z+.05,3.8,2.94,.25,DARK)
 for(const s of sides){
   b(x+s*.763,1.375,z+.229,1.489,2.65,.126,IRON)
   b(x+s*.763,1.771,z+.313,1.295,.531,.061,BLACK)
   b(x+s*.762,1.769,z+.353,1.19,.429,.032,0x77ffe1,.96)
   b(x+s*.224,1.07,z+.41,.096,.54,.096,trim)
   b(x+s*1.613,1.419,z+.228,.071,2.791,.056,0x50ffe6,1.54)
   glow(x+s*1.59,2.59,z+.239,0x50ffe6,1.169,.66)
 }
 b(x,3.26,z+.119,4.09,.719,.32,BLACK)
 sign('EXIT',x,3.285,z+.293,1.89,.577,0x67ffe3,null,0,0)
 lamp(x,1.29,z+1.16,0x44ffc4,5.6,1.72)
 const titleX=x>=0?-w*.294:w*.294
 sign(banner,titleX,3.28,z+.134,5.79,.65,f,BLACK,0,0)
 lamp(titleX,2.1,z+1,a,5.9,1.83)
}

export function shell(m,v){
 promenade(m,v)
 enclosure(m,v)
}
