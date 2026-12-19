import {kit,sides,many,R,BLACK,DARK,STEEL,IRON,IVORY,GOLD,BRASS,RED,WOOD,LEAF,BLUE,ORANGE} from './venues-kit.js'

// Secondary fixtures are independently breakable. The clearance zone keeps
// them out of doorways, off the central runners and away from spawn points.
function fixture(g,v,type,col){
 const {b,c,o,m,block,shade,rand,roll,line,glow,lamp}=g
 const kind={lamp:'glass',garland:'plant',pot:'plant',freight:'wood',luggage:'bag',cone:'bag',speaker:'screen',bin:'metal',buoy:'metal',carton:'wood',post:'metal'}[type]
 m.fragile(kind,()=>{
   shade(0,0,.73,.62,.71)
   block(.67,.6)
   if(type==='lamp'){
     c(0,.05,0,.262,.091,BRASS)
     c(0,.64,0,.044,1.23,GOLD)
     c(0,1.36,0,.339,.46,col,1.2,12,.227)
     c(0,1.6,0,.226,.035,GOLD)
     c(0,1.626,0,.137,.024,IVORY,1.24)
     lamp(0,1.27,0,col,4.11,.93)
     glow(0,1.36,0,col,1.75,.34)
   }else if(type==='garland'||type==='pot'){
     const flowers=type==='garland'
     c(0,.32,0,.245,.61,flowers?IVORY:IRON,0,10,.324)
     c(0,.61,0,.342,.092,flowers?GOLD:BRASS)
     c(0,.662,0,.302,.025,0x392927)
     many(11,j=>{
       const angle=j*2.41,r=.23+rand()*.13,h=.79+rand()*.45,x=Math.sin(angle)*r,z=Math.cos(angle)*r
       line(0,.616,0,x,h,z,.014,LEAF)
       o(x,h,z,.078,.087,.238,roll([0x308557,0x1a523b,LEAF]),0,angle)
       if(flowers){
         o(x,h+.117,z,.09,.084,.093,j%3?col:IVORY)
         o(x,h+.196,z,.04,.039,.039,GOLD)
       }
     })
   }else if(type==='luggage'){
     b(0,.315,0,.64,.58,.454,roll([WOOD,BLUE,IRON,0x5f2341]))
     for(const s of sides){
       b(s*.2,.31,0,.049,.62,.48,DARK)
       b(s*.091,.689,0,.023,.13,.031,STEEL)
       b(s*.203,.593,.183,.051,.061,.081,BRASS)
     }
     b(0,.75,0,.225,.045,.05,BLACK)
     b(.192,.634,0,.131,.014,.18,IVORY,0,.395)
   }else if(type==='speaker'){
     b(0,.461,0,.613,.922,.52,DARK)
     for(const y of [.246,.659]){
       c(0,y,.265,.191,.021,IRON,0,12,.191,R)
       c(0,y,.286,.154,.022,BLACK,0,12,.154,R)
       c(0,y,.301,.065,.019,col,.64,10,.065,R)
     }
     for(const s of sides)b(s*.282,.929,0,.025,.02,.49,STEEL)
     b(0,.934,0,.231,.024,.106,BLACK)
     many(4,j=>b(-.09+.059*j,.95,.163,.032,.021,.021,col,1.84))
   }else if(type==='cone'){
     b(0,.042,0,.58,.082,.58,BLACK)
     c(0,.45,0,.228,.733,ORANGE,0,8,.035)
     c(0,.45,0,.151,.142,IVORY,1,8,.121)
     c(0,.682,0,.092,.073,IVORY,.64,8,.069)
   }else if(type==='buoy'||type==='post'){
     c(0,.09,0,.311,.18,IRON)
     c(0,.506,0,.158,.99,DARK)
     c(0,1.032,0,.239,.142,STEEL)
     c(0,1.11,0,.168,.043,col,1.4)
     if(type==='buoy'){
       many(7,i=>c(0,.195+i*.048,0,.265+.039*rand(),.053,BRASS))
       c(0,.726,0,.186,.168,ORANGE)
       b(0,.89,0,.68,.09,.115,STEEL)
     }else{
       c(0,.7,0,.166,.4,col,.77)
       glow(0,1.26,0,col,.91,.44)
       lamp(0,.9,0,col,3.6,.79)
     }
   }else if(type==='bin'){
     c(0,.425,0,.282,.846,IRON,0,10,.319)
     c(0,.851,0,.325,.084,STEEL)
     c(0,.9,0,.257,.035,BLACK)
     many(12,j=>b(.306*Math.sin(j*Math.PI/6),.476,.306*Math.cos(j*Math.PI/6),.038,.675,.026,DARK,0,j*Math.PI/6))
   }else{
     const paper=type==='carton'
     many(paper?3:2,j=>{
       const y=.173+.352*j,ang=.26*rand()-.13
       b(0,y,0,.65,.351,.556,paper?0xb9b197:BRASS,0,ang)
       b(0,y+.143,0,.662,.064,.578,paper?IVORY:WOOD,0,ang)
       b(0,y+.18,0,.106,.016,.581,paper?IRON:GOLD,0,ang)
       b(0,y-.012,.283,.183,.079,.038,paper?DARK:IVORY,0,ang)
     })
   }
 })
}

const dressing={
 pier:'buoy freight bin',roof:'post cone freight',rail:'bin luggage post',garden:'post garland pot',
 mill:'cone freight bin',brick:'bin freight post',motel:'pot luggage cone',grand:'pot lamp carton',
 gallery:'pot lamp post',glass:'pot lamp garland',pool:'pot post bin',clinic:'bin carton pot',
 chapel:'garland lamp pot',velvet:'lamp speaker pot',club:'post speaker bin'
}
const exceptions={
 0:'buoy luggage bin',2:'garland lamp',5:'carton lamp',7:'pot garland',10:'lamp carton speaker',
 12:'bin luggage post',13:'pot bin lamp',17:'buoy freight',19:'speaker bin post',21:'carton post lamp',
 24:'pot bin lamp',28:'speaker carton',32:'carton bin',37:'cone bin post',38:'freight garland',
 39:'bin speaker pot',42:'bin lamp pot',44:'carton bin',45:'lamp garland pot'
}

// Small clusters tell different stories on the pavement. They sit below
// foot height so a loose paper or record never catches a moving character.
function scatter(g,v,type){
 const {b,c,o,ring,rand,roll,line,shade}=g
 const col=roll([v.accent,v.fill,IVORY])
 if(type==='record'){
   b(-.136,.069,.062,.324,.013,.325,col,0,.29)
   c(0,.083,0,.169,.012,BLACK,0,16)
   c(0,.095,0,.065,.017,RED,0,12)
   c(0,.105,0,.013,.008,IVORY,0,7)
 }else if(type==='petals'){
   many(17,j=>{
     const x=(rand()-.5)*1.21,z=(rand()-.5)*.97
     o(x,.064+rand()*.01,z,.033,.022,.083,roll([LEAF,GOLD,col,RED,0x9a4627]),0,rand()*6.2)
   })
 }else if(type==='cable'){
   ring(0,.066,0,.341,.041,BLACK,0,13)
   ring(-.08,.079,.105,.268,.035,IRON,0,12)
   line(.31,.072,.156,.56,.063,-.349,.024,BLACK)
   b(.574,.079,-.382,.073,.058,.139,BRASS,0,-.424)
 }else if(type==='cards'){
   many(3,i=>{
     b(i*.14,.07+i*.003,0,.11,.01,.174,IVORY,0,i*.326)
     b(i*.14,.082+i*.003,0,.043,.011,.046,i%2?BLACK:RED,0,.74)
   })
   many(7,j=>c(rand()*.67,.083,rand()*.34,.043,.03,roll([GOLD,RED,BLUE]),0,7))
 }else if(type==='paper'){
   const h=.073+rand()*.003
   b(.091,h-.014,.055,.347,.009,.441,0xa5978d,0,.672)
   b(0,h,0,.347,.009,.441,0xc7c1ba)
   b(0,h+.009,-.168,.301,.008,.053,IRON)
   b(-.075,h+.008,-.051,.135,.009,.132,col)
   many(6,j=>b(.073,h+.009,-.096+j*.05,.119,.008,.017,IRON))
   many(3,j=>b(-.075,h+.009,.05+j*.046,.127,.008,.013,DARK))
 }else if(type==='can'){
   shade(0,0,.18,.13,.64)
   c(0,.091,0,.066,.218,col,0,8,.066,R)
   for(const z of [-.11,.11])c(0,.091,z,.069,.021,STEEL,0,8,.069,R)
   c(0,.091,0,.068,.064,DARK,0,8,.068,R)
   for(const s of sides)b(s*.238,.06,.06,.055,.014,.121,IVORY,0,rand()*6)
 }else{
   many(8,i=>{
     const x=(rand()-.5)*1.17,z=(rand()-.5)*.72
     b(x,.061+i*.003,z,.045+rand()*.114,.043,.115,roll([STEEL,DARK,IRON,BRASS]),0,rand()*5)
   })
   if(type==='tool'){
     b(0,.083,0,.079,.061,.534,STEEL)
     c(0,.087,-.243,.086,.064,STEEL,0,6)
     c(0,.133,-.243,.053,.021,BLACK,0,6)
     b(0,.114,.153,.084,.035,.268,RED)
   }
 }
}

function litter(v){
 if([1,28,30].includes(v.index))return ['record','paper','can']
 if([2,7,14,23,41,45].includes(v.index))return ['petals']
 if([3,18,35,46].includes(v.index))return ['cards','can']
 if([4,9,20,36,49].includes(v.index))return ['scrap','cable','tool']
 if([6,26,37].includes(v.index))return ['can','tool','scrap']
 if([5,10,15,21,25,32,44].includes(v.index))return ['paper']
 return ['paper','can','scrap']
}
export function details(m,v){
 const {w,d,style,index,accent:a,fill:f}=v
 const {rand,roll}=kit(m)
 const choices=(exceptions[index]||dressing[style]).split(' ')
 const materials=litter(v)
 const clear=(x,z,gap)=>m.walls.every(q=>x<q.l-gap||x>q.r+gap||z<q.t-gap||z>q.b+gap)
 const formal=['gallery','grand','chapel','glass','pool','clinic'].includes(style)
 // Scatter props in short segments to avoid creating an additional grid.
 for(const s of sides)for(let i=0;i<7;i++){
   for(let j=0;j<22;j++){
     const x=s*(w*.5-1.77-rand()*w*.206),z=((i+.18+.64*rand())/7-.5)*(d-6)
     if(!clear(x,z,1.72)||Math.hypot(m.start.x-x,m.start.z-z)<4||Math.hypot(m.exit.x-x,m.exit.z-z)<3)continue
     const angle=rand()*.58-.29
     fixture(kit(m,x,z,angle),v,roll(choices),i%2?a:f)
     break
   }
 }
 for(let i=0;i<(formal?18:44);i++){
   const x=(rand()-.5)*w*.89,z=(rand()-.5)*(d-9)
   if(!clear(x,z,.33)||formal&&Math.abs(x)<3.5)continue
   scatter(kit(m,x,z,rand()*2*R),v,roll(materials))
 }
 // Broad, low bounce in deeper central rooms. Keep colored sources local
 // so the two halves of a combat space stay visually distinct.
 for(let i=0;i<5;i++)m.light((rand()-.5)*w*.23,2.43,(i-2)*d/5,i%2?f:a,6.24,.72)
}
