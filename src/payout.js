// Reserve the whole reward on kill so crossing the door during a pickup
// cannot lose currency. Individual notes then unroll the visible balance.
export function scatterCash(g,victim,value,yaw){
 const count=value>=100?4:value>=20?2:1
 const seed=(victim.id*.6180339+g.time*.067)%1
 for(let i=0;i<count;i++){
   const a=yaw+seed*6.28+i*2.399
   const reach=.34+.38*((seed+i*.36)%1)
   const x=victim.x,z=victim.z
   const cash=Math.floor(value*(i+1)/count)-Math.floor(value*i/count)
   g.bills.push({x,z,cash,a,dx:Math.sin(a)*reach,dz:Math.cos(a)*reach,
     high:.4+((seed+i*.43)%1)*.4,t:0,duration:.52+.045*i+seed*.078,first:i===0,
     scale:.57,gold:value>=100&&i===0,px:x,py:.52,pz:z,roll:0})
 }
 g.inFlight+=value
}
export function pullCash(g,dt){
 const h=g.hero
 for(let i=g.bills.length-1;i>=0;i--){
   const b=g.bills[i]
   b.t+=dt/b.duration
   if(b.t>=1){
     g.inFlight-=b.cash
     g.emit('cash',h,{cash:b.cash,first:b.first})
     g.bills.splice(i,1)
     continue
   }
   const fly=Math.min(1,b.t/.4),burst=1-(1-fly)**3
   const bend=Math.max(0,(b.t-.34)/.66)
   const pull=bend*bend*(2-bend),curl=Math.sin(bend*Math.PI)
   b.px=b.x+(h.x-b.x)*pull+b.dx*burst*(1-pull)+b.dz*.37*curl
   b.pz=b.z+(h.z-b.z)*pull+b.dz*burst*(1-pull)-b.dx*.37*curl
   b.py=.52+Math.sin(fly*2.78)*b.high*(1-pull)+curl*.18-.21*pull
   b.roll=b.a+burst*.9+b.t*1.45
   b.scale=(.57+.43*burst)*(1-pull**3)
 }
}
