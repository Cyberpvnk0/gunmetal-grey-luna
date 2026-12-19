export const DARK=0x171724,BLACK=0x0e111d,IRON=0x344454,STEEL=0x99acbf,
  IVORY=0xffe9bf,GOLD=0xcb9246,BRASS=0x946635,VIOLET=0x30264a,WOOD=0x6e3e30,
  TILE=0x625669,RED=0xd4294e,ORANGE=0xfe772b,BLUE=0x3262a6,LEAF=0x23785e
export const R=Math.PI/2,sides=[-1,1]
export function many(n,f){for(let i=0;i<n;i++)f(i)}
export function kit(m,x=0,z=0,yaw=0){
 const co=Math.cos(yaw),si=Math.sin(yaw)
 const X=(u,v)=>x+u*co+v*si,Z=(u,v)=>z+v*co-u*si
 const mat=(c,e)=>e?m.neon(c,e):c===STEEL||c===GOLD||c===IRON?m.metal(c):c
 const b=(u,y,v,w,h,d,c,e=0,a=0,p=0,l=0)=>m.box(X(u,v),y,Z(u,v),w,h,d,mat(c,e),yaw+a,p,l)
 const c=(u,y,v,r,h,col,e=0,n=10,top=r,p=0,l=0)=>m.cyl(X(u,v),y,Z(u,v),r,h,mat(col,e),n,top,yaw,p,l)
 const o=(u,y,v,a,h,d,col,e=0,angle=0)=>m.ball(X(u,v),y,Z(u,v),a,h,d,mat(col,e),yaw+angle)
 const line=(u,y,v,U,Y,V,r,col,e=0)=>m.rod(X(u,v),y,Z(u,v),X(U,V),Y,Z(U,V),r,mat(col,e),6)
 const sign=(text,u,y,v,w,h,ink,bg=null,a=0,p=-R)=>m.sign(text,X(u,v),y,Z(u,v),w,h,ink,bg,yaw+a,p)
 const lamp=(u,y,v,col,r=4,i=1)=>m.light(X(u,v),y,Z(u,v),col,r,i)
 const glow=(u,y,v,col,r=1,i=.5)=>m.glow(X(u,v),y,Z(u,v),col,r,i)
 const block=(w,d)=>m.block(x,z,Math.abs(co*w)+Math.abs(si*d),Math.abs(si*w)+Math.abs(co*d))
 const shade=(u,v,w,d,opacity=.54)=>m.shadow(X(u,v),Z(u,v),w,d,opacity,.025,yaw)
 const roll=a=>a[Math.floor(m.rand()*a.length)]
 function ring(u,y,v,r,t,col,e=0,n=24){
  many(n,i=>{
   const a=i*Math.PI*2/n
   b(u+r*Math.sin(a),y,v+r*Math.cos(a),(r+t/2)*2*Math.tan(Math.PI/n),.019,t,col,e,a)
  })
 }
 function trim(u,y,v,w,d,t,col,e=0){
   for(const s of sides){
     b(u+s*w/2,y,v,t,.018,d+t,col,e)
     b(u,y,v+s*d/2,w,.018,t,col,e)
   }
 }
 return {m,b,c,o,line,sign,lamp,glow,block,shade,roll,ring,trim,rand:m.rand}
}
