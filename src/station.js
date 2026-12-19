import {Builder} from './build.js'
import {routeFor} from './routes.js'
import {extend} from './operations.js'
import {storyVenues} from './venues.js'

// Hale's private office. The perimeter hides the service rooms in the
// overhead cutaway. All furniture in the playable space has a footprint.
export function station(s){
 const b=new Builder(1),B=b.box.bind(b),C=b.cyl.bind(b),R=b.rod.bind(b)
 b.bounds(19,14,0,4.65,0,6)
 b.venueName='The Perch'
 const leg=routeFor(s,-1)[s.prep||0]
 b.perch={next:s.next,prep:s.prep||0,name:leg?.name??'Black Tie',layout:extend(storyVenues[leg?.venue??50])}
 const ink=0x0c1019,steel=b.metal(0x485364),gold=b.metal(0xb28b54),oak=0x54332a
 const hide=0x632b22,ivory=0xffd6a1,warm=b.neon(ivory,1.15),ice=b.neon(0x59ddff,1.1)
 function solid(x,z,w,h,d,c){
   B(x,h/2,z,w,h,d,c);b.block(x,z,w,d)
 }
 function lamp(x,y,z){
   C(x,y+.02,z,.17,.04,gold);C(x,y+.33,z,.022,.64,gold)
   C(x,y+.61,z,.28,.33,warm,24,.19)
   b.glow(x,y+.61,z,ivory,1.4,.48)
   b.light(x,y+.66,z,0xffab58,3.7,1.37)
 }
 function plant(x,z){
   C(x,.36,z,.33,.72,ink,18,.41);b.block(x,z,.75,.75)
   C(x,.69,z,.414,.027,gold,18)
   for(let i=0;i<23;i++){
     const t=2.4*i,r=.21+.55*b.rand(),dx=r*Math.sin(t),dz=r*Math.cos(t),y=2.46-r*1.52
     R(x,.64,z,x+dx,y,z+dz,.018,0x4b7164,4)
     B(x+dx*.79,y-.1,z+dz*.79,.19,.052,.7,i%2?0x245344:0x426957,t,-.52)
   }
 }
 function folio(x,y,z){
   for(let i=0;i<5;i++)B(x+i*.012,y+.017*i,z,.44,.014,.57,i===0?hide:0xc7b9a1,.04*i)
   for(let i=0;i<5;i++)B(x+.03, y+.079,z-.13+i*.049,.29,.005,.014,ink,.2)
 }
 function computer(x,z,y){
   B(x,y+.21,z-.14,.73,.44,.046,ink,0,-.23)
   B(x,y+.21,z-.11,.67,.37,.018,0x113658,0,-.23)
   for(let i=0;i<12;i++)B(x-.29+i*.052,y+.204,z-.093,.03,.03+b.rand()*.23,.017,i%4?ice:warm,0,-.23)
   B(x,y+.018,z+.16,.74,.036,.45,steel)
   for(let i=0;i<4;i++)B(x,y+.041,z+.02+.057*i,.66,.009,.035,ink)
 }
 // Walnut, dark stone and brass thresholds.
 b.floor(0,0,19,14,0x533a33,.26,4)
 b.floor(0,-4.15,19,5.69,0x232536,.48,2,.012)
 b.floor(0,2.84,6.8,8.24,0x111e2d,.03,0,.016)
 for(const x of [-3.39,3.39])B(x,.025,2.83,.032,.014,8.23,gold)
 B(0,.025,-1.28,19,.016,.036,gold)
 for(const side of [-1,1]){
   const x=side*9.52
   B(x,1.82,0,.2,3.64,14,ink)
   B(side*16,1.51,.01,12.92,3.02,14,0x060812)
   for(let j=0;j<65;j++)B(side*9.36,1.79,-6.8+j*.213,.12,3.58,.092,j%13?oak:gold)
   B(side*9.22,.16,0,.055,.036,13.7,warm)
   plant(side*8.46,-3.58);plant(side*8.45,5.73)
 }
 B(0,0,10,52,.1,6,0x060812)
 B(0,.06,6.97,19,.12,.12,steel)
 for(let i=-5;i<=5;i++){
   B(i*1.89,2.44,-6.93,.083,4.88,.13,ink)
   B(i*1.89+.039,2.44,-6.86,.014,4.88,.016,steel)
 }
 B(0,.13,-6.94,19,.26,.14,ink);B(0,.28,-6.87,19,.023,.06,warm)
 B(0,4.84,-6.94,19,.13,.13,ink)
 // Executive desk, brass task lights and Harry's unfinished chess game.
 solid(0,-4.99,4.44,.82,1.24,ink)
 B(0,.85,-4.99,4.62,.06,1.39,gold)
 B(0,.935,-4.99,4.67,.11,1.42,oak)
 for(let i=-15;i<=15;i++)B(i*.137,.47,-4.36,.065,.62,.06,oak)
 for(const x of [-1.95,1.95])lamp(x,1,-5.13)
 solid(0,-6.18,1,.49,.83,ink)
 B(0,.91,-6.55,1.03,1.01,.21,hide,0,-.12)
 for(const x of [-.46,.46])B(x,.68,-6.16,.12,.28,.77,hide)
 computer(-1.12,-5.02,1);folio(1.1,1,-4.98)
 for(let i=0;i<64;i++){
   const x=(i%8-3.5)*.132,z=-4.98+((i>>3)-3.5)*.132
   B(x,1.01,z,.132,.027,.132,(i+(i>>3))%2?ivory:ink)
   if(![0,7,10,12,17,25,29,37,42,47,52,55,57,63].includes(i)||s.next>=7&&i===29)continue
   const c=i<32?gold:ink
   C(x,1.09,z,.049,.135,c,8,.024);b.ball(x,1.175,z,.042,.042,.042,c)
 }
 b.light(0,2.9,-5.61,0x87baff,6,1.36)
 // Recessed equipment cabinet and opposing bank of evidence displays.
 for(const side of [-1,1]){
   const x=5.82*side
   solid(x,-5.51,4.12,.94,1.52,ink)
   B(x,.97,-5.51,4.19,.069,1.55,steel)
   B(x,1.97,-5.87,4.01,2.2,.23,ink)
   for(const a of [-1,1])B(x+a*1.955,1.94,-5.51,.094,2.2,.913,oak)
   B(x,3.02,-5.54,4.06,.13,.98,oak);B(x,2.934,-5.1,3.9,.035,.05,side<0?warm:ice)
   for(let i=-2;i<=2;i++){
     B(x+i*.8,.5,-4.736,.778,.79,.041,oak)
     B(x+i*.8,.71,-4.702,.32,.029,.033,gold)
   }
   b.light(x,2.13,-4.4,side<0?0xffae60:0x52beff,5,1.44)
 }
 for(let i=-2;i<=2;i++){
   const x=-5.82+i*.71
   B(x,1.99,-5.695,.65,1.69,.09,0x242732)
   for(let j=0;j<4;j++)B(x,1.34+j*.409,-5.53,.64,.033,.36,steel)
   for(let j=0;j<3;j++){
     B(x,1.528+j*.409,-5.48,.5,.262,.25,ink)
     B(x,1.556+j*.409,-5.35,.473,.024,.017,steel)
     B(x,1.54+j*.409,-5.33,.13,.082,.03,j+i*3+6<s.guns.length?ice:gold)
   }
 }
 for(const a of [-1,1]){
   B(-5.82+a*1.18,1.097,-5.076,.93,.18,.54,ink)
   for(const sign of [-1,1])B(-5.82+a*1.18+sign*.28,1.19,-5.076,.068,.025,.54,steel)
   folio(5.82+a*1.39,1.01,-5.11)
 }
 // Lounge with a low stone table and a reading lamp.
 b.floor(-6.79,1.24,4.65,6.58,0x39202b,.01,0,.021)
 for(const x of [-8.99,-4.61])B(x,.033,1.24,.033,.011,6.34,gold)
 solid(-8.3,1.39,1.46,.34,4.4,ink)
 for(let i=-1;i<=1;i++){
   const z=1.39+i*1.34
   B(-8.21,.469,z,1.19,.29,1.31,hide)
   B(-8.85,.79,z,.29,1.03,1.32,hide,0,0,.096)
   B(-8.57,.726,z,.32,.37,.84,0x955d43,0,0,.22)
 }
 for(const z of [-.8,3.58])B(-8.27,.61,z,1.44,.65,.28,hide)
 solid(-6.36,1.46,1.1,.38,2.63,ink)
 B(-6.36,.439,1.46,1.16,.08,2.69,0x987d69);folio(-6.39,.488,1)
 C(-6.34,.52,2.14,.34,.059,gold,24)
 for(const i of [-1,1])C(-6.32,.678,2.14+i*.16,.091,.249,0xd4ba90)
 lamp(-8.32,1.02,-1.55);solid(-8.32,-1.55,.61,1.03,.61,oak)
 b.light(-6.35,2,2.4,0xff9956,5,1.17)
 // Operations bay. Twin analyst desks back onto a column of rack servers.
 for(let i=-1;i<=1;i++){
   const z=1.42+i*1.41
   solid(8.64,z,1.12,2.36,1.32,ink)
   for(let j=0;j<11;j++){
     const y=.24+.183*j
     B(8.06,y,z,.09,.143,1.19,steel)
     B(8.002,y,z,.04,.108,1.13,ink)
     for(let k=0;k<3;k++)B(7.971,y,z+.46-.096*k,.029,.038,.048,b.rand()<.83?ice:warm)
   }
   B(8.64,2.39,z,1.05,.053,1.24,steel)
   for(let j=-3;j<=3;j++)B(8.62,2.427,z+j*.14,.72,.03,.077,ink)
 }
 for(const z of [-1.62,4.42]){
   solid(6.46,z,3.7,.81,1.04,oak)
   B(6.46,.85,z,3.77,.089,1.12,ink)
   if(z<0){
     for(const x of [5.62,7.24]){
       B(x,1.16,z-.26,.08,.52,.08,steel)
       B(x,1.47,z-.22,1.56,.82,.08,ink,0,-.28)
       B(x,1.47,z-.17,1.48,.73,.025,0x0a3253,0,-.28)
       for(let i=0;i<21;i++)B(x-.67+i*.067,1.46,z-.14,.036,.053+b.rand()*.49,.009,i%4?ice:warm,0,-.28)
       B(x,.94,z+.19,.93,.05,.32,ink)
       for(let i=0;i<4;i++)B(x,.972,z+.084+i*.07,.81,.01,.035,steel)
     }
   }else{
     computer(6.12,z,.9);folio(5.09,.91,z)
     for(let i=0;i<3;i++){
       B(7.54,.94+i*.086,z,.96,.081,.69,i%2?oak:ink,i*.07)
       B(7.53,.94+i*.086,z+.369,.36,.03,.016,ivory,i*.07)
     }
     C(6.87,1.036,z,.123,.26,ivory);C(6.87,1.171,z,.101,.012,oak)
   }
   b.light(6.77,1.7,z,0x449bff,4,1.1)
 }
 b.light(6.75,1.8,1.4,0x317edf,5,1.12)
 // Flush planning glass on a cantilevered plinth.
 B(0,.085,1.32,4.42,.17,2.34,ink)
 B(0,.201,1.32,4.33,.056,2.3,ice)
 B(0,.52,1.32,3.86,.6,1.86,ink)
 for(const x of [-1.72,1.72])B(x,.53,1.32,.12,.59,1.96,gold)
 B(0,.846,1.32,4.47,.081,2.42,steel)
 B(0,.931,1.32,4.54,.137,2.49,ink)
 B(0,1.006,1.32,4.13,.021,2.11,ice)
 for(const x of [-2.16,2.16])for(let j=0;j<6;j++)B(x,1.016,.56+.28*j,.075,.021,.18,j+(x<0?0:6)<s.next?warm:steel)
 b.light(0,1.69,1.32,0x58cbff,4.1,1.05)
 b.light(0,3,5.31,0xffb87b,6,.81)
 b.shadow(0,1.32,3,1.7,.71)
 b.block(0,1.32,4.54,2.49)
 return b
}
