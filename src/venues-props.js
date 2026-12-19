import {kit,many,sides,R,STEEL,GOLD,IVORY,BLACK,DARK,WOOD,IRON,BRASS,RED,BLUE,LEAF} from './venues-kit.js'
import {random} from './build.js'
import {factory} from './venues-factory.js'
import {parlor} from './venues-parlor.js'
import {grounds} from './venues-grounds.js'

// Placement uses local coordinates. Every model supplies its own footprint
// matching its visible extent whether placed lengthwise or across the aisle.
function set(g,v,key){
 const {m,block,shade,b,c,line,sign,trim,roll,rand,lamp,glow}=g
 const {accent:a,fill:f}=v
 g.base=(w,d,kind,paint)=>{
   const p=m.fragile(kind,()=>{
     block(w,d)
     shade(0,0,w*.77,d*.9,.69)
     paint()
   })
   p.model=key
 }
 g.bottle=(x,h,z,color=roll([LEAF,BLUE,BRASS,0x892753]))=>m.fragile('glass',()=>{
   c(x,h+.085,z,.056,.17,color,0,7)
   c(x,h+.211,z,.025,.106,color,0,7)
   c(x,h+.267,z,.028,.017,GOLD)
   c(x,h+.08,z,.058,.056,IVORY,0,7)
 })
 g.linen=(x,h,z,col=IVORY)=>{
   many(4,i=>{
     b(x,h+.03+i*.061,z,.39,.06,.31,col,0,i*.052)
     b(x,h+.03+i*.061,z+.154,.29,.012,.019,BRASS)
   })
 }
 g.docs=(x,h,z)=>{
   many(5,i=>{
     const t=rand()-.5
     b(x,h+.009*i,z,.23,.009,.349,i%2?0xd3b991:0xb4bccc,0,t)
     if(i===4)many(5,j=>b(x,h+.043,z-.098+j*.036,.148,.007,.01,IRON))
   })
 }
 g.boxes=(x,h,z,color=BRASS,s=.5)=>{
   b(x,h+s*.44,z,s,s*.88,s*.89,color)
   b(x,h+s*.447,z,s*.152,s*.907,s*.91,0xd4bf8e)
   b(x+s*.24,h+s*.889,z,s*.24,.009,s*.32,IVORY)
   b(x+s*.23,h+s*.7,z+s*.45,s*.21,s*.17,.017,BLACK)
 }
 g.dial=(x,y,z,col=f)=>{
   c(x,y,z,.103,.034,STEEL,0,12,.103,R)
   c(x,y,z+.025,.083,.018,BLACK,0,12,.083,R)
   b(x,y,z+.041,.018,.124,.013,col,1.3,0,0,.435)
 }
 g.panel=(x,y,z,w,d,col)=>{
   b(x,y,z,w,.035,d,BLACK)
   trim(x,y+.025,z,w-.05,d-.05,.021,STEEL)
   many(4,i=>b(x+w*.21,y+.024,z+(i-1.5)*d*.157,w*.248,.017,d*.055,i%2?IVORY:col,.91))
   b(x-w*.211,y+.026,z,w*.26,.014,d*.53,col,1.18)
 }
 g.monitor=(x,y,z,col=f)=>m.fragile('screen',()=>{
   b(x,y+.34,z,.64,.42,.1,DARK,0,0,-.21)
   b(x,y+.34,z+.051,.559,.356,.014,col,.755,0,-.21)
   b(x,y+.094,z,.106,.19,.098,STEEL)
   b(x,y+.024,z,.317,.048,.239,IRON)
   b(x,y+.023,z+.305,.425,.038,.132,DARK)
   many(4,i=>b(x+.055,y+.41-i*.035,z+.066+i*.009,.333,.013,.012,BLACK))
 })
 g.gilt=(x,y,z,h)=>{
   c(x,y+h*.5,z,.065,h,GOLD,0,10)
   c(x,y+h*.19,z,.071,h*.073,IVORY,.97)
   c(x,y+h,z,.051,.043,IVORY,1.57)
   glow(x,y+h+.03,z,0xffae44,.58,.53)
 }
 g.tabletop=(y,w,d,top=WOOD)=>{
   b(0,y-.078,0,w,.152,d,top)
   b(0,y-.16,0,w*.96,.062,d*.94,IRON)
   for(const i of sides)for(const k of sides)b(i*(w*.5-.12),y*.42,k*(d*.5-.12),.118,y*.84,.118,IRON)
 }
 g.till=(x,y,z)=>{
   b(x,y+.115,z,.4,.226,.373,IRON)
   b(x,y+.234,z,.349,.069,.237,BLACK,0,0,.15)
   b(x,y+.279,z-.118,.266,.061,.065,f,1.39)
   many(5,i=>b(x-.123+.062*i,y+.285,z+.046,.039,.014,.105,IVORY))
 }
 g.hot=(x,y,z,col=a,size=1)=>{
   lamp(x,y,z,col,size*4.15,1.1)
   glow(x,y,z,col,size*1.42,.32)
 }
 const args=[key,g,v]
 if(!factory(...args)&&!parlor(...args)&&!grounds(...args))throw new Error('Unknown model '+key)
}

function divider(m,v,x,z,w,d,vertical,glass){
 const g=kit(m,x,z,vertical?R:0)
 const {b,sign,block,glow,lamp}=g
 const col=v.level%2?v.style==='mill'?IRON:WOOD:0x43505d
 const cap=v.level%2?GOLD:STEEL
 const h=glass?1.32:1.07
 const side=Math.max(2,Math.ceil(w/1.3))
 function paint(){
   block(w,d)
   b(0,h*.5,0,w,h,d,glass?0x456a8f:col)
   b(0,.093,0,w+.02,.178,d+.037,DARK)
   b(0,h+.052,0,w+.025,.107,d+.044,cap)
   for(let i=0;i<side;i++){
     const u=w/side,x=(i+.5)*u-w*.5
     b(x,h*.57,d*.5+.012,u-.076,h*.69,.029,glass?v.fill:BLACK,glass?.47:0)
     b(x,h+.115,0,u-.081,.036,.072,glass?v.accent:IVORY,.81)
     b(x+u*.5-.03,h*.5,0,.057,h,d+.09,cap)
     if(glass)b(x,h*.61,d*.5+.03,.065,.629,.013,v.fill,.79,0,0,-.64)
   }
   if(!glass&&w>4.1){
     sign(v.banner,0,h+.151,0,3.45,.43,v.fill,BLACK)
     lamp(0,h+.43,.6,v.accent,3.9,.93)
   }
 }
 if(glass)m.fragile('window',paint)
 else paint()
}

const fixedSets=new Set(['row','bench','pew','jury','casket','rack','vault','belt','pool','booth','billiard','lane','ice','washer','container','press','treadmill','bed','ring','organ','desk','lift'])
const looseSets=new Set(['box','palm','orchid','wreath','grave','bag','stool','arcade','claw','barber','reel','tire','drum','kiosk','vending','candle','table','ballrack','case','game','jukebox','salt'])
export function fitout(m,v){
 const {w,d,rows,accent:a,fill:f}=v,dx=w/5,dz=(d-8)/rows.length
 const jitter=random(v.index*4317+13319)
 let k=0
 for(const [i,row] of rows.entries())for(let j=0;j<5;j++){
    const s=row[j],x=(j-2)*dx,z=((rows.length-1)/2-i)*dz
    if(s==='.')continue
    if(s==='-'||s==='+'){
      let end=j
      if(s==='-')while(row[end+1]===s)end++
      const width=dx*(end-j+1)
      divider(m,v,x+(end-j)*dx*.5,z,width,.554,false,s==='+')
      j=end
    }else if(s==='|'){
      if(rows[i-1]?.[j]==='|')continue
      let end=i
      while(rows[end+1]?.[j]==='|')end++
      divider(m,v,x,z-(end-i)*dz*.5,dz*(end-i+1),.65,true,false)
    }else if(s==='#'){
      const {b,c,lamp,glow,block}=kit(m,x,z)
      block(1.18,1.18)
      c(0,1.18,0,.61,2.36,IRON,0,8)
      for(const y of [.12,1.93,2.37])c(0,y,0,.646,.14,BLACK,0,8)
      for(const y of [1.82,2.24])c(0,y,0,.624,.046,a,1.39,8)
      b(0,2.425,0,.32,.067,.32,f,1.51)
      lamp(0,2,.134,a,5.7,1.2)
      glow(0,2.47,0,f,1.5,.36)
    }else{
      const code=s.toLowerCase(),key=v.furniture['abcd'.indexOf(code)]
      const angular=code===s?0:j<2?R:-R
      // Confine loose furniture inside its authored bay. Keep straight
      // architectural lines in auditoriums, banks, factories and stations.
      const fixed=fixedSets.has(key),slim=looseSets.has(key),car=key==='car'
      const u=fixed?0:(jitter()-.5)*Math.max(.16,Math.min(1.9,dx-(slim?3.54:3.94)))
      const t=fixed?0:(jitter()-.5)*Math.max(.18,Math.min(2,dz-(car?5.54:angular?3.98:3.46)))
      const turn=fixed?0:car?(jitter()<.38?2*R:0)+(jitter()-.5)*.17:(jitter()-.5)*(slim?.469:.151)
      const g=kit(m,x+u,z+t,angular+turn)
      set(g,v,key)
      if(k++%3===0)g.lamp(0,2.12,.57,i%2?a:f,5.36,.98)
    }
 }
}
