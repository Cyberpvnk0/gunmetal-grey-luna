import {kit,BLACK,IRON,STEEL,WOOD,GOLD,IVORY,RED,R,sides} from './venues-kit.js'

// Small nonblocking dressing for the reachable interaction anchors.
const cyan=0x60f8ed
export function evidence(m,t,venue,index){
 const {b,c,line,sign,trim,lamp,glow,shade}=kit(m,t.x,t.z)
 const action=t.action
 if(!['search','start','rush','pulse','secure'].includes(action))return false
 shade(0,0,.64,.47)
 if(action==='search'&&venue===23){
   b(0,.09,0,.87,.16,.43,IRON)
   b(0,.55,0,.68,.87,.19,0x828298)
   b(0,1.02,0,.56,.13,.18,0x9999ab)
   sign('19'+(58+index),0,.62,.102,.44,.2,IVORY,IRON,0,0)
   for(let i=0;i<3;i++)b(0,.48-i*.058,.104,.29-i*.037,.025,.01,IRON)
   c(-.24,.29,.16,.083,.23,GOLD)
   for(const d of sides){
     line(-.24,.4,.16,-.24+.08*d,.52,.19,.018,0x316945)
     c(-.24+.08*d,.55,.19,.057,.048,RED)
   }
 }else if(action==='search'&&venue===41){
   for(const d of sides)b(d*.47,.25,0,.12,.5,.4,IRON)
   for(let i=-2;i<=2;i++)b(0,.5,i*.106,1.36,.064,.095,WOOD)
   for(let i=0;i<3;i++)b(0,.63+i*.125,-.234,1.36,.1,.054,WOOD)
   c(.14,.55,.02,.069,.031,GOLD)
   b(.26,.55,.037,.15,.037,.065,cyan,1.3,-.19)
 }else if(action==='search'&&venue===12){
   b(0,.55,0,.84,1.1,.64,0xb8bdc7)
   for(const [r,z,col] of [[.34,.33,IRON],[.29,.357,STEEL],[.24,.38,BLACK]])
     c(0,.49,z,r,.03,col,0,16,r,R)
   b(0,.976,.337,.73,.146,.033,IRON)
   for(let i=0;i<4;i++)b(.08+i*.065,.99,.36,.033,.052,.02,cyan,1.2)
 }else if(action==='start'||action==='rush'||action==='search'&&venue===49){
   b(0,.55,0,.63,1.08,.43,IRON)
   b(0,.65,.225,.55,.69,.04,BLACK)
   for(let i=0;i<3;i++){
     const x=(i-1)*.142
     b(x,.7,.27,.099,.41,.06,STEEL)
     b(x,.63,.31,.081,.214,.054,RED)
     b(x,.902,.31,.083,.042,.033,cyan,1.7)
   }
   const turn=action==='rush'?-.56:.56
   for(const d of sides)line(.19*d,1.07,0,.19*d,1.29,turn*.22,.028,STEEL)
   b(0,1.29,turn*.22,.53,.08,.074,0xff9234)
 }else{
   b(0,.42,0,.72,.8,.52,IRON)
   b(0,.844,0,.84,.08,.64,BLACK)
   trim(0,.886,0,.81,.61,.023,cyan,1.35)
   if(action==='pulse'){
     b(0,.97,0,.67,.176,.45,0x4f6182)
     for(const d of sides){
       c(d*.172,1.085,-.041,.141,.055,BLACK,0,16)
       c(d*.172,1.12,-.041,.044,.023,IVORY)
     }
     line(.26,1.03,-.16,.37,1.58,-.16,.016,STEEL)
     for(let i=-2;i<=2;i++)b(i*.076,1.077,.152,.052,.023,.048,i===0?RED:cyan,1.3)
   }else if(action==='secure'){
     b(0,.929,0,.54,.092,.37,STEEL)
     b(0,1.132,-.155,.54,.34,.043,BLACK,0,0,-.18)
     b(0,1.132,-.128,.499,.28,.018,0x163944,0,0,-.18)
     for(let i=-2;i<=2;i++)b(i*.076,1.136,-.088,.047,.132+.08*Math.sin(i*4),.023,cyan,1)
   }else if(venue===15){
     c(0,.95,0,.283,.12,STEEL,0,18)
     c(0,1.025,0,.243,.03,BLACK,0,18)
     c(0,1.054,0,.096,.025,index===1?RED:cyan)
   }else{
     b(0,.927,0,.54,.082,.396,0xcd8a49,0,.19)
     b(0,.984,0,.489,.041,.316,IVORY,0,-.07)
     for(let i=-1;i<=1;i++)b(.02,1.008,i*.046,.25-i*.052,.012,.017,BLACK,0,-.07)
     b(-.176,1.013,.045,.066,.013,.119,RED)
   }
 }
 lamp(0,1.62,0,cyan,2,.42)
 glow(0,1.06,0,cyan,.66,.32)
 return true
}
