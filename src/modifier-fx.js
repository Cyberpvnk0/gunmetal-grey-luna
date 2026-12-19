// All four effects share the scene's existing two instanced quad batches.
// Each entry describes a complete burst. Its particles follow analytic paths
// in simulation time so pause, focus and long frames don't change the shape.
import {modifiers} from './mastery.js'
const {atan2,cos,hypot,min,max,sin}=Math
const tints=Object.fromEntries(modifiers.map(m=>[m.id,parseInt(m.color.slice(1),16)]))
const height=1.42
const fade=(t,life)=>max(0,1-t/life)

function flame(l,q,t,n){
 const {x,z,dx,dz,a,tx,tz,seed,length,link}=q
 const jet=fade(t,.26),burn=fade(t,.36)
 if(jet&&!link){
   // A yellow-white core splits into red tongues that peel off to the sides.
   const reach=min(length+.28,2.56+3.3*t)
   for(let i=-3;i<=3;i++){
     const b=a+i*.09+.055*sin(seed+7*i+t*31)
     const s=reach*(.47-.044*Math.abs(i)+.065*cos(seed+5*i))
     const h=s+.1+t*1.54
     l(x+sin(b)*h,height+t,z+cos(b)*h,(i?.23:.45)*(.66+.34*jet),s,b,
       i?0xff2703:0xff9d19,jet*(i?1.09:1.39),8+jet*.45)
     if(i%2)l(x+sin(b)*h*1.52,height+.12,z+cos(b)*h*1.52,.108,.62*s,
       b+sin(i+seed)*.14,0xff6321,jet*.96,8+jet*.21)
   }
   l(x+dx*.94,.12,z+dz*.94,1.28,2.68,a,0xff2e08,jet*.42)
 }
 if(jet)l(x+dx*length*.5,height,z+dz*length*.5,link?.43:.117,length*.5,a,0xff4703,jet*.74,3)
 if(burn){
   for(let i=0;i<5;i++){
     const b=a+sin(seed+i*2.4)*1.83
     const h=(.34+.173*cos(i*4.21+seed))*(1+t*2.4)
     l(tx+sin(b)*h,height+.93*t,tz+cos(b)*h,.27,h+.21,b,
       i===0?0xff9233:0xff2404,burn*1.25,8+burn*.46)
   }
 }
 // Burning flecks peel away from the stream and arc upward off the impact.
 for(let i=0;i<(link?n:n+10);i++){
   const k=sin(i*74.32+seed),c=cos(i*3.83+seed),u=fade(t,.44+.17*c)
   if(!u)continue
   const hit=i%3===0,b=a+k*(hit?1.76:.29),h=hit?.36+(.9+c*.66)*t*3:
     min(length,(.78+.5*c)*(2.38+t*14))
   const px=(hit?tx:x)+sin(b)*h,pz=(hit?tz:z)+cos(b)*h
   const y=height+.18*c+t*(1.65+k)-2.62*t*t
   l(px,y,pz,.02+.008*c,(.031+.146*u)*(1+.55*c),b,0xff8b0e,u*1.9,3)
   if(i%2===0)l(px,y,pz,.17,.19,b,0xff3300,u,2,1)
   if(i%4===0&&jet)l(px,y,pz,.21,.33,b,0xff3c04,jet*.8,8+jet*.32)
 }
}

function frost(l,d,q,t,n){
 const {x,z,dx,dz,a,tx,tz,seed,length}=q
 const gust=fade(t,.31)
 if(gust){
   l(x+dx*length*.5,height,z+dz*length*.5,.15,length*.5,a,0x02ddff,gust*.6,3)
   for(let i=-2;i<=2;i++){
     const b=a+.148*i+.063*sin(i+seed),h=min(length*.5,.61+.21*cos(i*4.34+seed)+t*2.3)
     l(x+sin(b)*h,height,z+cos(b)*h,.137,.93*h,b,0x5cecff,gust,9)
     l(x+sin(b)*h*1.43,height,z+cos(b)*h*1.43,.48,.96*h,b,0x21b4ff,gust*.32,2)
   }
 }
 // A line of vapour hangs behind the flash. Flakes catch the light as they roll.
 for(let i=0;i<n;i++){
   const k=cos(i*4.39+seed),h=(i+.55)/n*length,off=(.14+t*.51)*k
   const px=x+dx*h+dz*off,pz=z+dz*h-dx*off
   if(i%2===0)l(px,height+t*.58,pz,.32+t*.37,.48+t*.61,a,0x38c6ff,fade(t,.4)*.24)
   l(px,height+.4*t,pz,.035,.094,a+k+t*5,0xaaf6ff,fade(t,.43)*1.52,9)
 }
 // Split facets use the normal alpha layer to stay readable over bright floors.
 for(let i=0;i<n+2;i++){
   const k=sin(i*18.73+seed),s=cos(i*2.28+seed),u=fade(t,.52+.15*k)
   if(!u)continue
   const b=a+i*2.4+seed,h=(.42+2.2*t)*(1+s*.46)
   const px=tx+sin(b)*h,pz=tz+cos(b)*h,y=height+.16*k+t*(1.05+s)-4.7*t*t
   const w=(.18+.099*k)*(.53+u),rot=b+s*t*3
   d(px,y,pz,w*.31,w,rot,0x33baff,min(1,u*2.3),9)
   l(px,y+.003,pz,w*.31,w,rot,0x95fcff,u*.95,9)
   if(i%3===0)l(px,y,pz,.23,.23,b,0xd1feff,u*1.63,6,1)
 }
}

function arc(l,x,z,tx,tz,alpha,weight){
 const a=atan2(tx-x,tz-z),w=hypot(tx-x,tz-z)*.5+.013
 x=(x+tx)*.5;z=(z+tz)*.5
 l(x,height,z,weight*.19,w,a,0x6221ff,.79*alpha,3)
 l(x,height,z,weight*.039,w,a,0xccabff,alpha*1.72,3)
}
function lightning(l,q,t,n){
 const {x,z,dx,dz,tx,tz,seed,length,link}=q
 const strength=fade(t,.26)
 if(!strength)return
 const count=min(4+n,Math.ceil(length*2.7)+2)
 // Keep the arc anchored to both endpoints. Two quick restrikes change
 // the intermediate kinks without crawling over the scene every frame.
 const phase=seed+min(2,Math.floor(t*20))*1.72
 const alpha=strength*(.87+.19*cos(t*101))
 let lastX=x,lastZ=z
 for(let i=1;i<=count;i++){
   const f=i/count,h=i===count?length:(i+.31*cos(i*16.2+phase))*length/count
   const offset=i===count?0:sin(phase+i*i*8.93)*min(.29,length*.16)*(.54+.46*sin(f*3.14))
   const px=x+dx*h+dz*offset,pz=z+dz*h-dx*offset
   arc(l,lastX,lastZ,px,pz,alpha,1)
   if(i%5===2&&i<count-1){
     const side=offset>0?1:-1
     const mx=px+.32*dx+dz*side*.32,mz=pz+.32*dz-dx*side*.32
     arc(l,px,pz,mx,mz,alpha*.66,.62)
     arc(l,mx,mz,mx+.26*dx-dz*side*.07,mz+.26*dz+dx*side*.07,alpha*.48,.51)
   }
   lastX=px;lastZ=pz
 }
 for(let i=0;i<(link?3:5);i++){
   const b=phase+i*2.4,s=.34+sin(i*21.4+seed)*.13
   const px=i<3?tx:x,pz=i<3?tz:z
   const u=px+sin(b)*s,v=pz+cos(b)*s
   arc(l,px,pz,u,v,alpha,.76)
   arc(l,u,v,u+sin(b+.92)*s,v+cos(b+.92)*s,alpha*.82,.64)
 }
}

function lance(l,q,t,n){
 const {x,z,dx,dz,a,tx,tz,seed,length,link}=q
 const u=fade(t,.227)
 if(u){
   // Twin outriders separate from the white streak. Their leading edges
   // peel into swept-back pressure waves at the muzzle and the far end.
   const h=length*.5+.72*(1-u)
   const px=x+dx*h,pz=z+dz*h
   l(px,height,pz,.23,h,a,0xff003a,u,3)
   l(px,height,pz,.045,h,a,0xffd4e9,u*1.9,3)
   for(let side=-1;side<=1;side+=2){
     const d=side*(.088+.51*t)
     l(px+dz*d,height,pz-dx*d,.023,.84*h,a,0xff2456,u*1.5,3)
   }
   const ring=.42+t*2.88
   if(!link)l(x+dx*ring,height,z+dz*ring,ring,ring*.51,a,0xff1742,u*1.75,10)
   l(tx+dx*ring,height,tz+dz*ring,ring*1.17,ring*.53,a,0xff316e,u*1.82,10)
 }
 for(let i=0;i<n;i++){
   const b=a+sin(i*18.42+seed)*.55,c=cos(i*43.8+seed)
   const h=(.35+t*5.6)*(1+.55*c),k=fade(t,.34+.088*c)
   l(tx+sin(b)*h,height+t*c,tz+cos(b)*h,.027,.051+.36*k,b,
     i%3?0xff1748:0xff967c,k*1.7,3)
 }
}

export class ModifierFX{
 constructor(){this.bursts=[]}
 reset(){this.bursts.length=0}
 emit(kind,x,z,dx,dz,tx,tz,link=false){
   if(!Object.hasOwn(tints,kind))return
   // A point-blank impact can fall behind the muzzle. Leave the flash
   // facing forward and omit the connecting beam in that case.
   const length=(tx-x)*dx+(tz-z)*dz<0?0:hypot(tx-x,tz-z)
   if(!Number.isFinite(length+dx+dz))return
   if(length>.001){dx=(tx-x)/length;dz=(tz-z)/length}
   const color=tints[kind],a=atan2(dx,dz)
   if(this.bursts.length===7)this.bursts.shift()
   this.bursts.push({kind,x,z,dx,dz,tx,tz,a,color,length,link,age:0,seed:(x*32.7+tz*11.9)%6.28})
   return color
 }
 draw(l,d,dt,quality){
   const list=this.bursts,n=6+quality*2
   let kept=0
   for(const q of list){
     const {x,z,tx,tz,a,color,age:t,kind,link}=q
     const fire=kind==='fire',cold=kind==='cold',electric=kind==='electric'
     const flash=fade(t,.19),impact=fade(t,fire||cold?.38:.25)
     if(!link&&flash){
       l(x,height,z,1.13,1.13,a,color,flash,2,1)
       l(x,height,z,.83,.83,a,color,flash*1.7,6,1)
     }
     if(impact){
       l(tx,.109,tz,1.53,1.79,a,color,impact*.66)
       l(tx,height+.14,tz,1.68,1.68,a,color,impact*1.14,2,1)
       l(tx,height+.19,tz,.87,1.1,a,0xfffbff,impact*1.55,6,1)
     }
     if(fire)flame(l,q,t,n)
     else if(cold)frost(l,d,q,t,min(12,n))
     else if(electric)lightning(l,q,t,n)
     else lance(l,q,t,n)
     q.age+=dt
     if(q.age<(fire?.62:cold?.67:electric?.26:.43))list[kept++]=q
   }
   list.length=kept
 }
}
