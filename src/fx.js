import {responses,isKick,isThrust} from './strikes.js'
import * as T from 'three'
import {billEmitter} from './bills.js'
import {Debris} from './debris.js'
import {firearms as arsenal} from './arsenal.js'
import {runGear} from './melee.js'
import {ammoTint,ammoLabel,ammoMax} from './ammo.js'
import {random} from './build.js'
import {clamp} from './game.js'
import {fallTime} from './actors.js'
import {ModifierFX} from './modifier-fx.js'
import {WoundFX} from './wounds.js'
import {drawMotes,deathAge} from './death-fx.js'

const {PI,sin,cos,abs,min,max}=Math,turn=2*PI
// Packed quads give street mist, surface decals and bursts three draws total.
function field(scene,add,maxCount,order,reserve){
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const capacity=maxCount+reserve
 const packed=new T.InstancedInterleavedBuffer(new Float32Array(capacity*12),12)
 packed.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('place',new T.InterleavedBufferAttribute(packed,4,0))
 geo.setAttribute('size',new T.InterleavedBufferAttribute(packed,4,4))
 geo.setAttribute('tone',new T.InterleavedBufferAttribute(packed,4,8))
 const mat=new T.ShaderMaterial({blending:add?T.AdditiveBlending:T.NormalBlending,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`
 attribute vec4 place,size,tone;
 varying vec4 vC;varying vec2 U;varying float mode;
 void main(){
   vC=tone;mode=size.z;U=position.xy;
   vec2 q=U*size.xy;
   float c=cos(place.w),s=sin(place.w);
   vec2 offset=vec2(c*q.x+s*q.y,c*q.y-s*q.x);
   vec4 m=viewMatrix*vec4(place.xyz,1.);
   if(size.w>0.)m.xy+=offset;else m+=viewMatrix*vec4(offset.x,.0,offset.y,0.);
   gl_Position=projectionMatrix*m;
 }`,
 fragmentShader:`
 varying vec4 vC;varying vec2 U;varying float mode;
 void main(){
   float d=length(U),k=1.;
   if(mode<.5)k=smoothstep(0.,.92,1.-d);
   else if(mode<1.5)k=clamp(1.85*(1.-d),0.,1.);
   else if(mode<2.5)k=pow(max(0.,1.-d),3.);
   else if(mode<3.5)k=(1.-abs(U.x))*(.8+.2*U.y);
   else if(mode<4.5){
     float a=atan(U.y,U.x);
     k=1.-smoothstep(.79,.91,d+.081*cos(9.*a)+.062*sin(17.*a));
   }else if(mode<5.5){
     k=(1.-smoothstep(.01,.085,abs(d-.84)))*.72;
   }else if(mode<6.5){
     k=pow(max(0.,1.-d),2.)*(.18+.82*pow(cos(3.*atan(U.y,U.x)),14.));
   }else if(mode<7.5)k=.7;
   else if(mode<8.5){
     // Forward = +Y in a burst's local plane. Stretch the plume toward
     // the tip and roll its two edges out of phase as it burns away.
     float t=mode-8.,v=.5+.5*U.y;
     float x=U.x+.19*sin(9.*v+11.*t)*v;
     float edge=abs(x)+v*v+.11*sin(21.*v+x*5.-15.*t);
     float heat=1.-smoothstep(.15,1.02,edge);
     k=heat*smoothstep(0.,.24,v);
   }else if(mode<9.5){
     float edge=abs(U.x)+abs(U.y);
     float facet=step(U.x,.25*U.y);
     k=(1.-smoothstep(.84,1.,edge))*(.55+.45*facet-.27*step(U.y,0.));
   }else if(mode<10.5){
     float arc=abs(U.y+.16+1.5*U.x*U.x);
     k=(1.-smoothstep(.045,.32,arc))*(1.-smoothstep(.4,.84,abs(U.x)));
   }else if(mode<11.5){
     float bead=length(vec2(U.x*(1.33-.58*U.y),U.y));
     k=(1.-smoothstep(.56,1.,bead))*(.78+.22*U.y);
   }else if(mode<12.5){
     float a=atan(U.y,U.x);
     float rim=d+.083*sin(a*3.+.48)+.052*cos(a*7.)+.019*sin(a*17.+.6);
     k=(1.-smoothstep(.795,.845,rim))*(.95-.18*rim);
   }else{
     float edge=length(vec2(U.x*(1.02+.21*U.y),U.y));
     k=1.-smoothstep(.7,.97,edge+.049*sin(U.x*12.+U.y*13.));
   }
   vec3 rgb=vC.rgb;
   if(mode>11.5){
     // Thin, broken reflections along wet edges.
     float glint=smoothstep(.56,.8,d)*max(0.,-U.y)*(.62+.38*sin(19.*U.x+4.*U.y));
     rgb*=.78+.22*d;
     rgb+=glint*vec3(.17,.14,.18);
   }
   gl_FragColor=vec4(rgb,vC.a*k);
 }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.renderOrder=order;scene.add(mesh)
 let count=0,limit=maxCount
 return {
   useReserve(){limit=capacity},
   add(x,y,z,w,d,angle,color,alpha,mode=0,face=0){
     if(count>=limit)return
     const a=packed.array
     let i=count++*12
     a[i++]=x;a[i++]=y;a[i++]=z;a[i++]=angle;a[i++]=w;a[i++]=d;a[i++]=mode;a[i++]=face
     a[i++]=((color>>16)&255)/255;a[i++]=((color>>8)&255)/255;a[i++]=(color&255)/255;a[i]=alpha
   },
   flush(){
     geo.instanceCount=count
     if(count){packed.clearUpdateRanges();packed.addUpdateRange(0,count*12);packed.needsUpdate=true}
     count=0;limit=maxCount
   }
 }
}
function rain(scene){
 const r=random(811),pos=[]
 for(let i=0;i<2800;i++){
   const x=r(),y=r(),z=r()
   pos.push(x,y,z,0,x,y,z,.11+.34*r())
 }
 const geo=new T.BufferGeometry(),a=new T.InterleavedBuffer(new Float32Array(pos),4)
 geo.setAttribute('position',new T.InterleavedBufferAttribute(a,3,0));geo.setAttribute('tail',new T.InterleavedBufferAttribute(a,1,3))
 const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{time:{value:0},focus:{value:new T.Vector2()}},
   vertexShader:`attribute float tail;uniform float time;uniform vec2 focus;varying float opacity;
   void main(){
    vec3 p=position*vec3(32.,11.,34.);
    p.y=mod(p.y-time*(14.+position.x*3.),11.);
    p.xz=mod(p.xz-focus+vec2(-p.y*.125+time*1.1,0.),vec2(32.,34.))+focus-vec2(16.,17.);
    p.y+=tail;p.x-=tail*.125;
    opacity=(.055+position.z*.17)*(1.-smoothstep(7.,11.,p.y));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`varying float opacity;void main(){gl_FragColor=vec4(.56,.76,1.,opacity);}`})
 const m=new T.LineSegments(geo,mat);m.frustumCulled=false;scene.add(m);m.renderOrder=5
 return m
}
function beams(scene){
 const geom=new T.CylinderGeometry(.08,1,1,20,1,true)
 geom.translate(0,-.5,0)
 const objects=[]
 for(let i=0;i<8;i++){
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{color:{value:new T.Color([0x38aaff,0xff1044,0x712cff,0xff269f][i%4])}},
    vertexShader:`varying vec3 N,V;varying float Y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);V=-p.xyz;N=normalMatrix*normal;Y=uv.y;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform vec3 color;varying float Y;varying vec3 N,V;void main(){gl_FragColor=vec4(color,.18*(.18+Y)*pow(abs(dot(normalize(N),normalize(V))),.68));}`})
   const mesh=new T.Mesh(geom,mat);mesh.renderOrder=3;scene.add(mesh);objects.push(mesh)
 }
 return objects
}
// A single shared, self-lit mesh keeps the green cartridge legible even
// in unlit alleys. The profile sweeps along X with a highlight on top.
function stimModel(){
 const pos=[],colors=[],tri=[],dye=new T.Color(),steps=14
 function point(x,y,z,k,light=1){
   pos.push(x,y,z)
   dye.set(k)
   colors.push(dye.r*light,dye.g*light,dye.b*light)
 }
 function band(a,b,r,s,color){
   const base=pos.length/3
   for(let i=0;i<steps;i++){
     const theta=turn*i/steps,y=cos(theta),z=sin(theta)
     const light=.28+.57*max(0,y+.18*z)+.34*max(0,y-.38*z)**16
     point(a,y*r,z*r,color,light);point(b,y*s,z*s,color,light)
     const l=base+i*2,n=base+((i+1)%steps)*2
     tri.push(l,l+1,n,n,l+1,n+1)
   }
 }
 function badge(x,z,w,d,k,y){
   const i=pos.length/3
   point(x-w,y,z-d,k);point(x+w,y,z-d,k);point(x+w,y,z+d,k);point(x-w,y,z+d,k)
   tri.push(i,i+1,i+2,i,i+2,i+3)
 }
 const dark=0x0a2324,chrome=0xacc8c4,green=0x21ff71
 band(-.246,.246,.115,.115,green)
 band(-.119,.119,.124,.124,dark)
 for(const sign of [-1,1]){
   band(sign*.232,sign*.266,.118,.138,chrome)
   band(sign*.266,sign*.328,.138,.138,dark)
   band(sign*.328,sign*.35,.138,.095,chrome)
   band(sign*.35,sign*.35,0,.095,dark)
   band(sign*.35,sign*.355,.063,.061,green)
   band(sign*.355,sign*.355,0,.061,green)
   band(sign*.281,sign*.306,.14,.14,green)
   badge(sign*.176,-.042,.046,.012,0xcaffdc,.117)
 }
 badge(0,0,.088,.034,0xd9fff1,.126)
 badge(0,0,.034,.088,0xd9fff1,.127)
 const geo=new T.BufferGeometry()
 geo.setIndex(tri)
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}
// Cut-metal marks in an 8x8 grid, with 5x7 stencil lettering. Both sit on
// the lid itself, keeping each family legible without an extra HUD layer.
const emblems=[
 [[2,0,6,0,7,1,7,5,1,5,1,1],[1,6,7,6,7,8,1,8]],
 [[0,7,1.5,1,3.5,1,2,7],[2.8,7,4.3,1,6.3,1,4.8,7],[5.6,7,7.1,1,9.1,1,7.6,7]],
 [[0,1,3.3,1,3.3,7,0,7],[4.7,1,8,1,8,7,4.7,7]],
 [[0,2.3,4,0,8,2.3,8,4.5,4,2.4,0,4.5],[0,6,4,3.7,8,6,8,8,4,6,0,8]],
 [[4,0,8,4,4,8,0,4]],
 [[0,0,8,0,8,2,0,2],[0,3,8,3,8,5,0,5],[0,6,8,6,8,8,0,8]]
]
const lettering={
 P:[0,7,0,0,4,0,5,1,5,4,4,5,1.5,5,1.5,7],
 S:[0,7,0,5.5,3.5,5.5,3.5,4.2,1,4.2,0,3.2,0,1,1,0,5,0,5,1.5,1.5,1.5,1.5,2.8,4,2.8,5,3.8,5,6,4,7],
 M:[0,7,0,0,1.4,0,2.5,2.2,3.6,0,5,0,5,7,3.6,7,3.6,3.1,2.5,5,1.4,3.1,1.4,7],
 G:[1,0,5,0,5,1.5,1.5,1.5,1.5,5.5,3.5,5.5,3.5,4.2,2.5,4.2,2.5,2.9,5,2.9,5,7,1,7,0,6,0,1],
 A:[0,7,0,2,1.5,0,3.5,0,5,2,5,7,3.5,7,3.5,5,1.5,5,1.5,7],
 R:[0,7,0,0,4,0,5,1,5,3.7,4,4.7,5,7,3.3,7,2.4,4.8,1.5,4.8,1.5,7],
 C:[1,0,5,0,5,1.5,1.5,1.5,1.5,5.5,5,5.5,5,7,1,7,0,6,0,1],
 L:[0,0,1.5,0,1.5,5.5,5,5.5,5,7,0,7]
}
export function supplyModel(family){
 const pos=[],colors=[],indices=[],dye=new T.Color()
 function block(x,y,z,w,h,d,tint){
   const start=pos.length/3
   for(const [lift,width,shade] of [[-.5,.89,.46],[-.38,1,.72],[.37,1,.87],[.5,.9,1]]){
     dye.set(tint).multiplyScalar(shade)
     for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
       pos.push(x+u*w*width*.5,y+lift*h,z+v*d*width*.5)
       colors.push(dye.r,dye.g,dye.b)
     }
   }
   for(let row=0;row<3;row++)for(let k=0;k<4;k++){
     const a=start+row*4+k,b=start+row*4+(k+1)%4
     indices.push(a,b,a+4,b,b+4,a+4)
   }
   for(const i of [start,start+12])indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 const tint=ammoTint(family),ink=0x10111d
 block(0,0,0,.91,.27,.49,0x262536)
 block(0,.089,0,.954,.092,.514,tint)
 block(0,.132,0,.895,.05,.448,ink)
 for(const side of [-1,1]){
   block(.417*side,.016,0,.06,.294,.529,tint)
   block(.417*side,-.012,.259,.075,.1,.035,ink)
 }
 function inlay(path,x,z,w,h,color,raised=false){
   const start=pos.length/3,ring=[]
   dye.set(color)
   for(let i=0;i<path.length;i+=2){
     const u=x+path[i]*w,v=z+path[i+1]*h
     ring.push(new T.Vector2(u,v))
     pos.push(u,raised?.17:.163,v)
     colors.push(dye.r,dye.g,dye.b)
   }
   for(const face of T.ShapeUtils.triangulateShape(ring,[]))indices.push(start+face[0],start+face[1],start+face[2])
 }
 const label=ammoLabel(family),n=label.length
 for(const shape of emblems[family])inlay(shape,-.349,-.131,family===1?.024:.029,.03275,tint)
 if(family===4)inlay([4,2.4,5.6,4,4,5.6,2.4,4],-.349,-.131,.029,.03275,ink,true)
 const width=n===3?.026:.034
 for(let i=0;i<n;i++){
   const letter=label[i],x=.132+(i*6-(6*n-1)/2)*width
   inlay(lettering[letter],x,-.12,width,.0343,0xfff9e7)
   if('PRA'.includes(letter))inlay([1.5,1.5,3.5,1.5,3.5,3.45,1.5,3.45],x,-.12,width,.0343,ink,true)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(indices)
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}
const down=new T.Vector3(0,-1,0),direction=new T.Vector3()
export class Effects{
 constructor(view){
   this.view=view;const scene=view.scene
   // Leave room for seven overlapping bursts, even with full rain and debris.
   this.dark=field(scene,false,1700,2,120);this.glow=field(scene,true,700,6,512);this.drizzle=rain(scene);this.spots=beams(scene)
   this.debris=new Debris(scene)
   this.modifiers=new ModifierFX()
   this.wounds=new WoundFX()
   this.stims=[];this.supplies=[];this.supplyTypes=[]
   this.reset()
 }
 reset(){this.debris.reset();this.modifiers.reset();this.wounds.reset();this.aftermath=[];this.fx=[];this.marks=[];this.stain=0;this.random=random(579);this.landings=new Set()}
 modifier(type,x,z,dx,dz,endX,endZ,link=false){
   return this.modifiers.emit(type,x,z,dx,dz,endX,endZ,link)
 }
 // Elemental death: the burst fires once; motes play while the corpse lasts.
 deathFx(p,x,z,h,r,l,d){
  const fx=p.deathFx,a=p.age-fx.born
  if(!fx.spent&&a>=fx.burstAt){
   fx.spent=true
   if(fx.burst==='ring')this.blast(x,z,p.fall,14,false,1,fx.color)
   else if(fx.burst==='shards')this.debris.burst(x,1.1,z,p.fall,fx.shard,16,r)
  }
  if(abs(z-h.z)<17)drawMotes(fx,x,z,a,l,d)
 }
 blast(x,z,angle,n,blood,height=1.25,tint=0){
   const r=this.random
   // Enforce strict particle pool cap for silky horde performance
   if(this.fx.length>420)return
   const count=this.fx.length>320?Math.max(1,Math.ceil(n*.5)):n
   for(let i=0;i<count;i++){
     const yaw=angle+(r()-.5)*(blood?1.78:turn),speed=(blood?1.1:2.4)+r()*(blood?4.1:5.2)
     this.fx.push({x,z,y:height,vx:sin(yaw)*speed,vz:cos(yaw)*speed,vy:(r()-.24)*4.3,life:.20+r()*.42,blood,tint,size:(blood?.019:.011)*(1+r()*1.9),yaw})
   }
 }
 mark(x,z,w,d,a,color,alpha,grow=0,mode=4){
   this.marks.push({x,z,w,d,a,color,alpha,grow,mode,t:0})
   if(this.marks.length>1020)this.marks.shift()
 }
 // Every floor mark is blood except the brass casings.
 bloodAt(x,z){
   for(const s of this.marks){
     if(s.color===0xe6ac55)continue
     const r=Math.max(s.w,s.d)*.5,dx=x-s.x,dz=z-s.z
     if(dx*dx+dz*dz<r*r)return true
   }
   return false
 }
 propImpact(e,p){
   if(!p)return
   const r=this.random,k=e.kind??p.kind,heavy=e.stage===2
   const glass=k==='window'||k==='glass'||k==='china'||k==='screen'
   const metal=k==='metal'||k==='car'||k==='screen'
   const yaw=(e.yaw??0)+PI
   const x=(e.px??p.x)+sin(yaw)*.041,z=(e.pz??p.z)+cos(yaw)*.041
   const y=min(1.44,p.y+.08)
   if(metal)this.blast(x,z,yaw,heavy?6:3,false,y)
   if(glass){
     // Fine radial fractures glint briefly before the damaged mesh shows.
     const size=(heavy?1:.68)*min(.41,max(p.w,p.d)*.38)
     this.fx.push({fracture:true,x,y,z,size,life:.31,yaw:r()*turn})
   }
   if(!metal&&!glass){
     const color=k==='wood'?0xd09b6c:k==='plant'?0x92bd6c:0xb6a99f
     this.fx.push({dust:true,x,y,z,color,life:.43,yaw,size:heavy?.52:.36})
   }
   const color=glass?0xc2f6ff:metal?0x8696a8:k==='wood'?0xb07840:k==='plant'?0x75ad62:0xb6a99f
   for(let i=0;i<(heavy?7:4);i++){
     const a=yaw+(r()-.5)*2.9,s=.75+r()*2.18
     this.fx.push({chip:true,x,y,z,vx:sin(a)*s,vz:cos(a)*s,vy:.45+r()*2.3,
       yaw:a,life:.74,size:.012+r()*.028,color})
   }
 }
 draw(g,dt,settings,title){
   const r=this.random,d=this.dark.add,l=this.glow.add,v=this.view
   const h=g.hero,t=g.time,gore=settings.blood
   if(g.bills?.length&&!this.notes)this.notes=billEmitter(v.scene)
   this.notes?.(g.bills,l)
   const wet=!(g.level%2)
   for(const p of g.props)if(p.solid&&p.life>0&&abs(p.z-h.z)<17){
     d(p.x,.068,p.z,p.w*.86,p.d*.86,0,0x03040b,.82,0)
     if(p.life<p.hp*.64&&p.kind==='car'){
       const phase=(t*1.2+p.id)%1
       d(p.x,p.y+.34+phase,p.z,.81*phase,.91*phase,t,0x100e18,.76*(1-phase),0,1)
       l(p.x,p.y,p.z,1.4,1.4,0,0xff5b1e,.57+.19*cos(29*t),2,1)
     }
   }
   this.debris.draw(g,dt,gore,this)
   this.drizzle.visible=wet
   this.drizzle.material.uniforms.time.value=t;this.drizzle.material.uniforms.focus.value.set(h.x,h.z)
   for(const [i,m] of this.spots.entries()){
     m.visible=g.level===5
     if(!m.visible)continue
     const side=i%2===0?1:-1,b=i<4?1:-17.5
     m.position.set(side*4.4,5.65,b+((i>>1)%2===0?-4:4))
     const x=4.3*sin(t*1.41+i*4),z=b+3.65*cos(t*1.86+2*i)
     direction.set(x,.1,z).sub(m.position)
     const w=1.04+.18*sin(i+t*13)
     m.scale.set(w,direction.length(),w);m.quaternion.setFromUnitVectors(down,direction.normalize())
     l(x,.094,z,w*2,w*2,0,[0x198bff,0xff0f6e,0x701cff,0xff459e][i%4],.67,0)
   }
   if(wet){
     for(let i=0;i<68;i++){
       const p=(t*1.29+i*.618)%1
       l(sin(i*111)*9,.076,cos(i*771)*26,.21*p,.21*p,0,0xabeaff,(1-p)*.26,5)
     }
     for(let i=0;i<54;i++){
       const p=(t*.27+i*.311)%1,a=i%3
       l((a===1?-1:1)*(5.6+.48*sin(i*123))+.33*p,2.7*p,19.2-a*15+.56*cos(i*123),.54+p*.91,.43+p*.79,i*7+t*.21,0xa7cff5,.09*sin(3.14*p),0,1)
     }
   }
   // Render active elemental ground zones organically in 3D (subtle floor glow + rising embers/shards,
   // ZERO giant flat 2D circles or wireframe rings obscuring combat!).
   if(g.groundZones?.length){
     const zTint={burn:0xff6424,frost:0x5ce8ff,shock:0x6eb6ff,acid:0x7cf03c,void:0xa85eff}
     const zHot={burn:0xffc66e,frost:0xd8faff,shock:0xd6f0ff,acid:0xd0ff88,void:0xe2b8ff}
     for(const zn of g.groundZones){
       const life=min(1,zn.life/.55),rad=zn.r
       const col=zTint[zn.kind]||0x66d8ff,hot=zHot[zn.kind]||0xffffff
       // Soft, non-obstructive ground-hugging surface tint (strictly on pavement, no harsh outline)
       l(zn.x,.082,zn.z,rad*.92,rad*.92,0,col,.22*life,2)
       // Organic rising/swirling 3D elemental particles within the zone radius
       const motes=zn.kind==='void'?7:6
       for(let j=0;j<motes;j++){
         const ph=(t*(zn.kind==='shock'?2.2:1.15)+j*.618+(zn.x+zn.z)*.17)%1
         const ang=j*2.39996+(zn.kind==='void'?t*2.4+ph*3.2:zn.kind==='shock'?t*6:ph*.8)
         const rr=rad*(.18+.72*((j*13)%11)/11)*(zn.kind==='void'?1-ph*.55:1)
         const px=zn.x+sin(ang)*rr,pz=zn.z+cos(ang)*rr
         const py=.12+(zn.kind==='frost'?.65*(1-ph):.95*ph)
         const fade=sin(ph*PI)*life
         if(zn.kind==='frost')l(px,py,pz,.045,.085,ang,j%2?hot:col,.82*fade,9,1)
         else if(zn.kind==='shock')l(px,py,pz,.022,.16,ang+t*9,j%2?hot:col,.95*fade,3,1)
         else if(zn.kind==='burn')l(px,py,pz,.035,.075,0,j%2?hot:col,.92*fade,1,1)
         else if(zn.kind==='acid')l(px,py*.55,pz,.048,.048,0,j%2?hot:col,.78*fade,1,1)
         else l(px,py,pz,.042,.082,ang,j%2?hot:col,.84*fade,6,1)
       }
     }
   }
   let used=0,boxes=0
   if(!title)for(const p of g.items)if(!p.taken){
     if(p.kind==='ammo'){
       const family=p.family,shape=this.supplyTypes[family]??=supplyModel(family)
       if(!this.supplies[boxes]){
         const box=shape.clone()
         v.scene.add(box);this.supplies.push(box)
       }
       const m=this.supplies[boxes++],phase=3*t+p.x+p.z
       const full=g.reserve?.[family]>=ammoMax(family),tint=ammoTint(family)
       const y=full?.267:.326+.037*sin(phase),a=.025*cos(phase*.54)
       // Taken cases compact the pool, so a slot may change family.
       m.geometry=shape.geometry
       m.visible=true
       m.position.set(p.x,y,p.z)
       m.rotation.set(.48,a,0,'YXZ')
       d(p.x,.077,p.z,.64,.37,a,0x13101c,.92)
       l(p.x,.089,p.z,1.08,.76,a,tint,full?.12:.62+.14*cos(phase))
       if(!full){
         const u=(t*.72+p.x*.31+10)%1
         l(p.x+.438,y+.21+u*.32,p.z,.056,.088,0,tint,sin(u*PI),6,1)
       }
       continue
     }
     if(p.kind==='stim'){
       if(!this.stims[used]){
         const m=used?this.stims[0].clone():stimModel()
         v.scene.add(m);this.stims.push(m)
       }
       const m=this.stims[used++],phase=3.5*t+p.x+p.z
       const y=.374+.066*sin(phase),pulse=.84+.15*cos(phase)
       m.visible=true
       m.position.set(p.x,y,p.z)
       m.rotation.set(.35,-.49+.092*sin(phase*.42),.048*cos(phase),'YXZ')
       d(p.x,.082,p.z,.46,.21,-.49,0x061714,.86)
       l(p.x,.088,p.z,.94,.68,-.49,0x10ff69,pulse*.61)
       l(p.x,y,p.z,.72,.44,0,0x12ff80,pulse*.55,2,1)
       for(let j=0;j<4;j++){
         const u=(t*.81+j*.25)%1
         l(p.x+sin(phase*.4+j*4)*.28,y+.57*u,p.z+cos(j*2.3)*.13,.02,.05,0,0x8effbc,sin(u*PI)*1.4,1,1)
       }
       continue
     }
     if(g.run)continue
     const med=p.kind==='med',item=arsenal[p.kind]
     const k=med?0x73ffbb:0xffd678,y=.27+.043*sin(t*3.6+p.x)
     l(p.x,.067,p.z,.62,.55,0,k,.59,2)
     d(p.x,y,p.z,.304,.213,-.19,0x151925,1,7)
     if(med){
       d(p.x,y+.01,p.z,.13,.041,-.19,k,1,7);d(p.x,y+.01,p.z,.041,.13,-.19,k,1,7)
     }else{
       const long=item?.model===2||item?.model===3
       const extent=long?.357:.235
       d(p.x,y+.01,p.z-.04,extent,.051,-.19,k,1,7)
       d(p.x-.14,y+.01,p.z+.036,.051,.1,.26,k,1,7)
       if(long)d(p.x-.287,y+.01,p.z-.073,.074,.075,-.19,k,1,7)
       if(item?.type==='LMG'||item?.type==='SMG')d(p.x+.056,y+.01,p.z+.039,item.type==='LMG'?.084:.034,.071,-.19,k,1,7)
       if(item?.model===4)d(p.x+.13,y+.01,p.z+.068,.16,.037,-.19,k,1,7)
     }
     l(p.x,y+.04,p.z,.31,.34,0,k,.37,2,1)
   }
   for(let i=used;i<this.stims.length;i++)this.stims[i].visible=false
   for(let i=boxes;i<this.supplies.length;i++)this.supplies[i].visible=false
   for(const p of g.actors){
     const {dead,fall:a}=p,age=deathAge(p)
     const {x,z}=p.rag?.center??p
     if(p.deathFx)this.deathFx(p,x,z,h,r,l,d)
     if(dead&&!p.rideCar&&!this.landings.has(p.id)&&age>fallTime(p.style)){
       const nodes=p.rag?.nodes
       const grounded=nodes?min(nodes[1].p.y,nodes[3].p.y)<.254:
         !p.rideWound||p.rideWound.y<.54
       if(grounded||age>1.26){
         this.landings.add(p.id)
         if(gore){
           const chest=nodes?.[1].p,other=nodes?.[3].p,k=.55+.6*(p.impactScale??.75)
           const xx=chest?(chest.x+other.x)*.5:p.rideWound?.x??x+.56*sin(a)
           const zz=chest?(chest.z+other.z)*.5:p.rideWound?.z??z+.56*cos(a)
           const grow=p.bleedTime??1
           this.mark(xx,zz,(.54+r()*.19)*k,(.7+r()*.25)*k,a,0x560414,.98,grow,12)
           this.mark(xx+.17*k,zz+.12*k,.37*k,.39*k,r()*turn,0x72081a,.78,grow*.56,12)
           this.blast(xx,zz,a,Math.round(10*k*k),true,.18)
         }
       }
     }
     const u=dead?clamp(age*2.2,0,1):0
     d(x,.088,z,.56+.1*u,.48+.76*u,a,0x01020a,.71,0)
     d(x+.17,.089,z+.14,.38+.15*u,.61+.47*u,dead?a:1,0x010218,.52,0)
     if(!dead&&p.chilledUntil>t&&abs(z-h.z)<14&&abs(x-h.x)<18){
       // Residual frost falls off the slowing actor's clothing.
       const chill=min(1,(p.chilledUntil-t)*3.3)
       l(x,.93,z,.85,1.04,0,0x29bbff,.47*chill,2,1)
       for(let i=0;i<4;i++){
         const s=(t*1.66+i*.25+p.id*.47)%1
         l(x+.36*sin(i*4.1+t)-p.vx*s*.32,1.48-s,z+.3*cos(i*5.33)-p.vz*s*.32,
           .038,.078,.39+s*2,0x68f4ff,chill*sin(s*PI),9,1)
       }
     }
     if(g.story&&p.dash&&!dead){
       // Lay a short pair of fading scuffs along the actual route. Only
       // advance on contact, so a slide against a wall leaves no tail.
       const dx=x-(p.skidX??x),dz=z-(p.skidZ??z),length=Math.hypot(dx,dz)
       if(p.skidX==null||length>=.12){
         if(length>0&&length<1.6)this.fx.push({skid:true,x:x-dx*.5,z:z-dz*.5,yaw:Math.atan2(dx,dz),size:length*.64,life:.235})
         p.skidX=x;p.skidZ=z
       }
     }else if(p.skidX!=null)p.skidX=p.skidZ=undefined
     if(!dead&&p.tell>0&&!title){
       const c=1-p.tell
       l(x+sin(p.yaw)*.72,1.39,z+cos(p.yaw)*.72,.29,.29,0,0xff3606,.35+c*.86,2,1)
     }
   }
   // Footfalls spread a wake on rain-soaked pavement. Mist off the
   // last shot hangs near its origin while the player keeps moving.
   if(wet&&!title&&settings.weather!==false){
     for(const p of g.actors){
       if(p.dead||p.z<h.z-14||p.z>h.z+10)continue
       const speed=Math.hypot(p.vx,p.vz)
       if(speed<1)continue
       p.stride=(p.stride||0)+Math.min(7,speed)*dt
       if(p.stride<(p.dash?.28:1.2))continue
       p.stride=0;p.left=!p.left
       const a=p.dash?p.slide:p.yaw,side=p.left?.12:-.12
       const x=p.x+cos(a)*side,z=p.z-sin(a)*side
       this.fx.push({ripple:true,x,z,life:.44})
       if(p===h||p.kind==='runner'){
         for(let i=0;i<(p.dash?5:3);i++)this.fx.push({drop:true,x,y:.09,z,vx:r()*2-1-.18*p.vx,vz:r()*2-1-.18*p.vz,vy:1+r()*1.42,life:.43,yaw:r()*turn,size:.011+r()*.014})
       }
     }
   }
   // Stepping in floor blood leaves a bloody print that fades over 3s.
   // The stride arms by distance, then fires on the first frame a foot is over
   // blood, so narrow pools are not skipped between sparse step samples.
   if(gore&&!title){
     for(const p of g.actors){
       // Stride counts real movement, so a body pressed against a wall leaves no prints.
       const moved=Math.hypot(p.x-(p.bloodX??p.x),p.z-(p.bloodZ??p.z))
       p.bloodX=p.x;p.bloodZ=p.z
       if(p.dead||p.z<h.z-14||p.z>h.z+10)continue
       const speed=Math.hypot(p.vx,p.vz)
       if(speed<1)continue
       p.bloodStride=(p.bloodStride||0)+moved
       if(p.bloodStride<(p.dash?.28:1.2))continue
       const a=p.dash?p.slide:p.yaw
       // Try the foot that is due first, then the other one.
       for(const left of [!p.bloodLeft,p.bloodLeft]){
         const side=left?.12:-.12
         const x=p.x+cos(a)*side,z=p.z-sin(a)*side
         if(!this.bloodAt(x,z))continue
         p.bloodStride=0;p.bloodLeft=left
         this.fx.push({print:true,x,z,yaw:a,life:3})
         break
       }
     }
   }
   let origin,muzzle,ray
   for(const e of g.events){
     const {type,x,z,yaw:a,hero}=e
     if(type==='dash'&&g.story){
       if(e.actor===h.id&&settings.shake)v.shake=max(v.shake,.108)
       for(let i=0;i<(wet?(settings.weather===false?0:8):4);i++){
         const yaw=a+PI+(r()-.5)*2.45
         if(wet){
           const speed=1.2+r()*2.55
           this.fx.push({drop:true,x,y:.088,z,yaw,vx:sin(yaw)*speed,vz:cos(yaw)*speed,vy:.72+r()*1.32,life:.31,size:.015+r()*.014})
         }else{
           this.fx.push({dust:true,x:x+.21*sin(yaw),y:.09,z:z+.21*cos(yaw),yaw,color:0x9295a0,life:.43,size:.32+r()*.26})
         }
       }
     }
     if(type==='damage-prop')this.propImpact(e,g.props[e.prop])
     if(type==='stim'||type==='collect-stim'||type==='purchase'||type==='collect-ammo'){
       const duration=type==='stim'?.65:type==='collect-ammo'?.27:.42
       this.fx.push({pulse:type,duration,life:duration,family:e.family})
     }
     if(type==='clash'){
       // Material-distinct melee contact flash + directional spark fan (energy plasma vs crisp steel vs heavy blunt).
       const px=x-sin(a)*.23,pz=z-cos(a)*.23
       const energy=!!e.energy||e.kind===6
       const tint=e.crit?0xfff1a8:energy?0x5cf4ff:e.kind===2?0xffb658:e.kind===3?0xffcf78:0xdcf2ff
       const height=responses[e.move]?.[8]??1.36
       const size=(e.heavy?.26:isKick(e.move)?.21:e.kind===2?.18:.15)*(e.crit?1.24:1)
       const direction=isThrust(e.move)?a:a+e.side*.96
       this.fx.push({flash:true,x:px,z:pz,y:height,yaw:direction,size,life:.078,tint})
       const sparks=e.crit?9:e.heavy?7:energy?5:e.kind===2||isKick(e.move)?4:3
       this.blast(px,pz,direction,sparks,false,height,tint)
       if(e.heavy||e.crit){v.flash.set(px,e.crit?.36:.26,pz);v.flash.tint=tint}
     }
     if(type==='rebound'){
       this.fx.push({tracer:true,x:(x+e.tx)*.5,z:(z+e.tz)*.5,yaw:a,len:Math.hypot(e.tx-x,e.tz-z),life:.093,tint:0x82ffec})
       this.blast(e.tx,e.tz,a,6,false,1.27,0x82ffec)
     }
     if(type==='counter'){
       this.blast(x+.55*sin(a),z+.55*cos(a),a,9,false,1.44,0x82fff0)
       if(settings.shake)v.shake=max(v.shake,.12)
     }
     if(type==='deflect'){
       const px=x+sin(a)*.48,pz=z+cos(a)*.48,dir=a+e.side*1.07
       const w=runGear[e.gun]
       const energy=e.kind===6||w?.shape===9||!!w?.unique
       const tint=e.broken?0xff3e54:energy?0x5ef2ff:0xffd486
       this.blast(px,pz,dir,e.broken?12:8,false,1.38,tint)
       this.fx.push({flash:true,x:px,z:pz,y:1.38,yaw:dir,size:e.broken?.36:.28,life:.082,tint})
       this.fx.push({tracer:true,x:px+.55*sin(dir),z:pz+.55*cos(dir),yaw:dir,len:1.15,life:.058,tint})
       if(settings.shake&&e.seat===h.seat)v.shake=max(v.shake,e.broken?.126:.052)
     }
     if(type==='katana'&&e.hit&&settings.shake)v.shake=max(v.shake,e.finish?.21:.09)
     if(type==='fire'){
       const w=arsenal[e.gun]||arsenal[0],long=w.model===2||w.model===3||w.type==='SMG'
       const extra=e.extension?(w.family===2?.094:.151):0
       const len=(e.gun<6?(long?1.066:.86):w.size+(long?.395:.59))+extra
       const side=w.model===4?(e.side?.19:-.19):-.083
       const px=x+sin(a)*len+cos(a)*side,pz=z+cos(a)*len-sin(a)*side
       origin=e;ray=null
       const ion=w.ion?w.tint:e.ion?0xff36cb:undefined
       muzzle={flash:true,tint:ion,x:px,z:pz,y:1.42,yaw:a,size:hero?.46:.39,life:.083}
       this.fx.push(muzzle)
       if(!ion)this.fx.push({smoke:true,x:px,z:pz,a,y:1.41,life:.65})
       if(hero||v.flash.y<.21){v.flash.set(px,hero?.46:.24,pz);v.flash.tint=ion??null}
       if(hero&&settings.shake)v.shake=w.model===2||w.model===5?.218:w.type==='LMG'?.135:.1
       const dir=a-1.5
       if(!ion)this.fx.push({x,z,y:1.15,vx:sin(dir)*2,vz:cos(dir)*2,vy:1.31,life:.76,brass:true,size:.021,yaw:dir})
     }
     if(type==='trace'){
       const dx=e.tx-x,dz=e.tz-z,dist=Math.hypot(dx,dz),len=Math.max(.04,dist-.65)
       ray={tracer:true,x:x+sin(a)*(dist-len/2),z:z+cos(a)*(dist-len/2),yaw:a,len,life:e.ion?.124:.064,tint:e.ion}
       if(e.ion)this.fx.push({...ray,halo:true,life:.098})
       this.fx.push(ray)
       if(e.solid){
         this.blast(e.tx,e.tz,a,7,false)
         this.fx.push({smoke:true,x:e.tx,z:e.tz,a:a+PI,y:1.11,life:.52})
         for(let j=0;j<3;j++)this.fx.push({x:e.tx,z:e.tz,vx:r()*3-1.5-sin(a)*1.7,vz:r()*3-1.5-cos(a)*1.7,y:1.22,vy:r()*2.6,chip:true,size:.018+r()*.026,life:.88,yaw:a})
       }
     }
     if(type==='modifier'){
       // A linked hit starts on the previous target. Only the first
       // segment inherits the exact position of the firing animation.
       const shot=!e.link&&origin&&origin.x===x&&origin.z===z
       const tint=this.modifier(e.kind,shot?muzzle.x:x,shot?muzzle.z:z,e.dx,e.dz,e.endX,e.endZ,e.link)
       if(shot&&tint){
         muzzle.tint=tint
         if(ray)ray.tint=tint
         if(v.flash.x===muzzle.x&&v.flash.z===muzzle.z)v.flash.tint=tint
       }
     }
     const force=e.scale??.74
     if(type==='bodyhit'&&gore){
       const target=g.foes.find(p=>p.id===e.target)
       if(target&&target.age<target.bleedTime)target.lastWound=e
       this.blast(x,z,a,3+Math.round(7*force),true,e.y)
     }
     if((type==='exit'||type==='bodyhit')&&e.reach>.02){
       const dx=sin(a),dz=cos(a),y=e.y??1.29
       if(type==='exit')this.fx.push({exit:true,x,z,yaw:a,dx,dz,reach:e.reach,life:.135})
       if(gore){
         // Fast drops form a narrow streak. The slower mist fans out and
         // eventually leaves a tapered line of marks on the floor.
         const count=Math.ceil((e.fatal?24:14)*(.39+.61*force))
         for(let i=0;i<count;i++){
           const jet=i<count*.36,yaw=a+(r()-.5)*(jet?.15:.61)
           const speed=jet?7+r()*4:1.4+r()*5.4
           this.fx.push({blood:true,jet,x,z,y,vx:sin(yaw)*speed,vz:cos(yaw)*speed,
             vy:(r()-.65)*(jet?1.4:3.6),life:.64,size:.014+r()*(jet?.017:.025+.02*force),yaw,
             travel:Math.min(e.reach,.47+r()*(1.1+2.21*force))})
         }
       }
     }
     if(type==='breakage'&&e.broken){
       const o=e.object,car=o.kind==='car'
       if(o.solid||o.kind==='window')this.aftermath.push({x,z,t:0,car,w:o.w,d:o.d})
       if(car||o.kind==='metal'||o.kind==='screen')this.blast(x,z,a,car?34:13,false,o.y)
       if(car){
         if(settings.shake)v.shake=.32
         v.flash.set(x,.97,z);v.flash.tint=null
         for(let i=0;i<8;i++)this.fx.push({flash:true,x:x+r()*1.56-.78,z:z+r()*3-1.5,yaw:r()*turn,size:.77,life:.13+r()*.133})
       }
     }
     if(type==='detonate'){
       const size=e.radius/3.65,n=e.secondary?4:8
       if(settings.shake)v.shake=Math.max(v.shake,e.secondary?.065:.23)
       v.flash.set(x,1.12,z);v.flash.tint=null
       for(let j=0;j<n;j++){
         const dir=j*turn/n
         this.blast(x,z,dir,e.secondary?3:6,false,.85)
         this.fx.push({flash:true,x:x+sin(dir)*.62*size,z:z+cos(dir)*.62*size,y:1.12,yaw:r()*turn,size,life:.14+r()*.12})
       }
     }
     if(type==='spark')this.blast(x,z,0,6,false)
     if(type==='hit'||type==='death'){
       if(gore){
         const big=type==='death',amount=.33+.67*force
         this.blast(x,z,a,Math.ceil((big?18:5)*amount),true)
         for(let i=0;i<(big?10:3)*amount;i++){
           const u=r()*(.6+force),q=a+(r()-.5)*1.41,w=.018+r()*.079*amount
           this.mark(x+sin(q)*u,z+cos(q)*u,w,w*1.63,q,0x78071a,.87,0,13)
         }
       }
       if(hero&&settings.shake)v.shake=.36
     }
   }
   for(const o of this.aftermath){
     const {x,z,car}=o
     o.t+=dt
     const u=o.t
     d(x,.066,z,o.w*.71,o.d*.71,0,0x07060c,car?.94:.4,0)
     if(car&&u<4){
       const fade=min(1,4-u)
       l(x,.14,z,1.9,2.8,0,0xff5615,fade*.89,0)
       for(let j=0;j<6;j++){
         const k=(u*1.42+j*.618)%1,q=x+sin(j*2.77)*.61,z0=z+cos(j*2.17)*1.14
         l(q,.17+k*.69,z0,.39,.61,.2,0xff661d,fade*(1-k),2,1)
         d(q+k*.48,.32+k*1.9,z0,.52+k,.91+k,j,0x1b1424,fade*.87*(1-k),0,1)
       }
     }else if(u<.52){
       const k=u/.52
       d(x,.65+k*.48,z,.41+min(2,o.w)*k,.87+k*.41,0,0xbdb9af,.34*(1-k),0,1)
     }
   }
   for(const s of this.marks){
     s.t+=dt
     if(!gore&&s.color!==0xe6ac55)continue
     const k=s.grow?Math.min(1,.12+Math.sqrt(s.t/s.grow)):1
     d(s.x,.069,s.z,s.w*k,s.d*k,s.a,s.color,s.alpha,s.mode)
   }
   if(gore)this.wounds.draw(g,dt,this)
   else if(this.wounds.count)this.wounds.reset()
   for(let i=this.fx.length-1;i>=0;i--){
     const q=this.fx[i]
     if(!gore&&(q.blood||q.print)){this.fx[i]=this.fx.at(-1);this.fx.pop();continue}
     if(q.skid){
       const fade=q.life/.235
       for(let side=-1;side<=1;side+=2){
         const x=q.x+cos(q.yaw)*side*.133,z=q.z-sin(q.yaw)*side*.133
         d(x,.079,z,.083,q.size,q.yaw,0x040714,fade*.38)
         if(wet)l(x,.081,z,.043,q.size,q.yaw,0xabe1ff,fade*.31)
       }
     }else if(q.dust){
       const u=1-q.life/.43,s=q.size*(.21+u)
       d(q.x+sin(q.yaw)*.27*u,q.y+.32*u,q.z+cos(q.yaw)*.27*u,s,s*.78,q.yaw,q.color,.43*(1-u),0,1)
     }else if(q.fracture){
       const fade=q.life/.31
       for(let j=0;j<6;j++){
         const a=q.yaw+j*1.047+.24*sin(j*7),s=q.size*(.54+.31*cos(j*4))
         const x=q.x+sin(a)*s,y=q.y+cos(a)*s
         l((q.x+x)*.5,(q.y+y)*.5,q.z,.016,s*.5,a,0xb6f1ff,.93*fade,3,1)
         const b=a+.6*sin(j*3.5)
         l(x+sin(b)*s*.23,y+cos(b)*s*.23,q.z,.011,s*.23,b,0x87b9df,.78*fade,3,1)
       }
     }else if(q.pulse){
       const u=1-q.life/q.duration,fade=1-u
       const heal=q.pulse==='stim',buy=q.pulse==='purchase'
       const ammo=q.pulse==='collect-ammo'
       const k=ammo?ammoTint(q.family):buy?0xffbc56:0x20ff7a
       l(h.x,.104,h.z,.95,.93,0,k,fade*.79)
       l(h.x,1.02,h.z,.8,.97,0,k,fade*(heal?.84:.5),2,1)
       for(let j=0;j<(heal?12:ammo?5:8);j++){
         const a=j*2.4+u,r=heal?.29+.23*u:buy?.18+.57*u:.61-.45*u
         const x=h.x+sin(a)*r,z=h.z+cos(a)*r
         const y=.34+(j%4)*.153+u*(heal?1.66:.98)
         l(x,y,z,.026,.093,buy?a:0,k,fade*2,1,1)
         if(heal&&j%3===0)l(x,y,z,.071,.024,0,0xc0ffe4,fade*1.62,1,1)
       }
     }else if(q.print){
       d(q.x,.079,q.z,.13,.24,q.yaw,0x5a0716,Math.max(0,q.life/3)*.78)
     }else if(q.ripple){
       const s=.09+(.44-q.life)*.63
       l(q.x,.087,q.z,s,s,0,0xa8cfff,q.life*.7,5)
     }else if(q.smoke){
       const s=.65-q.life,w=.15+.57*s
       l(q.x+s*sin(q.a)*.41,q.y+s*.52,q.z+s*cos(q.a)*.41,w,w*.78,q.a,0xabc8df,.26*q.life,0,1)
     }else if(q.flash){
       const s=q.size*Math.sqrt(q.life/.083),y=q.y??1.42
       l(q.x,y,q.z,s*2,s*2,q.yaw,q.tint??0xff8030,1.45,6,1)
       l(q.x,y,q.z,s*3,s*3,0,q.tint??0xffb652,.64,2,1)
       l(q.x,y,q.z,s*.45,s*.51,0,0xffffe1,1.8,1,1)
     }else if(q.exit){
       const t=1-q.life/.135,front=q.reach*min(1,.12+1.55*t),tail=q.reach*t*t
       const mid=(front+tail)*.5,x=q.x+front*q.dx,z=q.z+front*q.dz
       l(q.x+q.dx*mid,1.29,q.z+q.dz*mid,.021,(front-tail)*.5,q.yaw,0xffbb72,1.15*(1-t),3)
       if(t<.58){
         l(x,1.29,z,.106,.18,q.yaw,0xff8b43,1,2)
         l(x,1.29,z,.03,.085,q.yaw,0xfff1bf,1.56,1)
       }
     }else if(q.tracer){
       l(q.x,1.29,q.z,q.halo?.15:.023,q.len/2,q.yaw,q.tint??0xffde99,q.life*(q.halo?7:18),3)
     }else{
       if(q.travel!=null&&q.travel>0){
         const speed=Math.hypot(q.vx,q.vz)
         const dist=min(speed*dt,q.travel)
         q.x+=q.vx*dist/speed;q.z+=q.vz*dist/speed
         q.travel-=dist
         if(!q.travel){q.vx=q.vz=0;q.jet=false}
       }else{q.x+=q.vx*dt;q.z+=q.vz*dt}
       q.vy-=13*dt;q.y+=q.vy*dt
       if(q.drop||q.chip)d(q.x,q.y,q.z,q.size,q.size*1.82,q.yaw+q.life*6,q.drop?0xb9e7ff:q.color??0xc7aba0,.83,1,1)
       else if(q.jet)d(q.x,q.y,q.z,q.size,q.size*5.6,q.yaw,i%3?0xb50622:0xec2037,.95,1)
       else if(q.blood||q.brass)d(q.x,q.y,q.z,q.size,q.size*1.9,q.yaw,q.brass?0xffca65:i%4===0?0xbb1120:0x790918,.98,q.brass?1:11,1)
       else l(q.x,q.y,q.z,q.size,q.size*3.2,q.yaw,q.tint||0xffa248,1.5,3,1)
       if(q.y<=.076){
         if(q.blood)this.mark(q.x,q.z,q.size*.86,q.size*(1.16+r()*.88),q.yaw+r()*.6,
           q.size>.04?0x640315:0x80091a,.88,.06,13)
         else if(q.brass)this.mark(q.x,q.z,q.size*1.1,q.size*2.4,q.yaw+r()*.6,0xe6ac55,.95)
         q.life=0
       }
     }
     q.life-=dt
     if(q.life<=0){this.fx[i]=this.fx[this.fx.length-1];this.fx.pop()}
   }
   for(const s of g.shots){
     if(s.ion){
       l(s.x,1.25,s.z,.108,.52,s.yaw,0xff29da,1.35,3)
       l(s.x,1.25,s.z,.035,.43,s.yaw,0xffeeff,2,3)
       continue
     }
     l(s.x,1.25,s.z,.06,.26,s.yaw,0xff4a0f,1.65,1)
     l(s.x,1.25,s.z,.42,.42,0,0xff4510,.83,2,1)
     l(s.x,1.25,s.z,.057,.113,s.yaw,0xffefa6,1.6,1)
   }
   if(this.modifiers.bursts.length){
     this.glow.useReserve();this.dark.useReserve()
     this.modifiers.draw(l,d,dt,v.limited?0:v.quality??2)
   }
   this.glow.flush();this.dark.flush()
 }
}
