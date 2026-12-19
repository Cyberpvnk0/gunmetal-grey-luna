import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One camera-facing quad around the solid blade. Distance to the projected
// segment keeps the falloff round at the tip, even when viewed end-on.
function laserAura(crimson=false){
 const outer=crimson?new T.Vector3(1.,.025,.055):new T.Vector3(.001,.29,1.)
 const inner=crimson?new T.Vector3(1.,.24,.18):new T.Vector3(.008,.92,1.)
 const core=crimson?new T.Vector3(1.,.90,.92):new T.Vector3(.90,1.,1.)
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{
     time:{value:0},
     uOuter:{value:outer},
     uInner:{value:inner},
     uCore:{value:core},
     uCrackle:{value:crimson?1.45:1.}
   },
   vertexShader:`
     varying vec2 vDistance;
     varying float vLength;
     void main(){
       vec3 base=(modelViewMatrix*vec4(0.,0.,.223,1.)).xyz;
       vec3 tip=(modelViewMatrix*vec4(0.,0.,1.337,1.)).xyz;
       float scale=length(modelViewMatrix[0].xyz);
       vec2 line=(tip-base).xy;
       vec2 along=length(line)>.00001 ? normalize(line) : vec2(1.,0.);
       vec2 across=vec2(-along.y,along.x);
       float pad=.29;
       vec2 margin=(uv*2.-1.)*pad;
       vec3 p=mix(base,tip,uv.x);
       p.xy+=scale*(margin.x*along+margin.y*across);
       vLength=length(line)/scale;
       vDistance=vec2(uv.x*vLength,0.)+margin;
       gl_Position=projectionMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     uniform float time;
     uniform vec3 uOuter;
     uniform vec3 uInner;
     uniform vec3 uCore;
     uniform float uCrackle;
     varying vec2 vDistance;
     varying float vLength;
     void main(){
       float x=clamp(vDistance.x,0.,vLength);
       float flicker=(.052*sin(31.*time)+.034*sin(53.*time+4.*x)+.019*sin(79.*time-7.*x))*uCrackle;
       float d=length(vDistance-vec2(x,0.))/(1.+.58*flicker);
       float edge=exp(-d*d*285.);
       float bloom=exp(-d*d*49.);
       float hot=exp(-d*d*820.);
       vec3 color=mix(uOuter,uInner,edge);
       color+=hot*vec3(.36,.32,.32);
       // Preserve the solid core where the halo crosses it at oblique angles.
       color=mix(color,uCore,1.-smoothstep(.028,.037,d));
       float intensity=(edge*.88+bloom*.52)*(1.+flicker);
       float fade=smoothstep(-.14,.0,vDistance.x)*(1.-smoothstep(.22,.29,d));
       gl_FragColor=vec4(color,min(1.,intensity)*fade);
       #include <colorspace_fragment>
     }`
 })
 const halo=new T.Mesh(new T.PlaneGeometry(.1,1.18).rotateX(Math.PI/2).translate(0,0,.78),mat)
 halo.name='Laser aura'
 halo.frustumCulled=false
 halo.onBeforeRender=()=>{mat.uniforms.time.value=(performance.now()*.001)% (2*Math.PI)}
 return halo
}

// Local +Z is the cutting edge. Batch the colored surfaces once per rig.
export function closeModel(kind,w){
 const pieces=[]
 function part(g,color,x,y,z){
   const geo=g.index?g.toNonIndexed():g
   geo.translate(x,y,z)
   const c=new T.Color(color),values=new Float32Array(geo.attributes.position.count*3)
   for(let i=0;i<values.length;i+=3)c.toArray(values,i)
   geo.setAttribute('color',new T.BufferAttribute(values,3))
   pieces.push(geo)
 }
 const box=(x,y,z,w,h,d,c)=>part(new T.BoxGeometry(w,h,d),c,x,y,z)
 const ring=(z,r,h,c)=>part(new T.CylinderGeometry(r,r,h,16).rotateX(Math.PI/2),c,0,0,z)
 const gold=0xf9bc63,ink=0x241a31,cyan=0x51ecff
 if(w?.mode!=null){
   const {shape:s,mode:m,tint:t}=w
   const isEclipse=!!w.unique&&s===9
   const length=[.62,.16,.92,.8,1.36,1.36,.96,1.63,.78,1.35][s]
   const lengthScale=.92+.014*m
   const tip=length*lengthScale
   const metal=[0x4d657b,0x83a2bd,0x394353,0x7c4844,0x28223e][m%5]
   const blade=(points,c,d=.022)=>{
     const path=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)))
     const geo=new T.ExtrudeGeometry(path,{depth:d,bevelSize:.004,bevelThickness:.003,bevelSegments:1})
     part(geo.rotateX(Math.PI/2),c,0,d/2,0)
   }
   if(isEclipse){
     // Eclipse Twins: blacked-out, aggressive vicious clawed hilt + crimson plasma core
     const obsidian=0x09090d,carbon=0x16161f,edgeSteel=0x262633,crimson=0xff1a2b,hotRed=0xff5c6c
     ring(-.01,.033,.38,obsidian)
     for(let i=-3;i<=3;i++){
       ring(i*.042,.038,.018,i%2?carbon:obsidian)
       if(i%2===0)box(0,0,i*.042,.080,.016,.012,edgeSteel)
     }
     for(const side of [-1,1]){
       box(side*.035,0,-.01,.008,.014,.21,crimson)
       box(0,side*.035,-.01,.012,.008,.18,crimson)
     }
     // Spiked vicious pommel crown: flared carbon cap + 4 obsidian talons + crimson reactor jewel
     ring(-.205,.046,.038,carbon)
     ring(-.228,.034,.024,obsidian)
     part(new T.ConeGeometry(.022,.052,6).rotateX(-Math.PI/2),crimson,0,0,-.252)
     for(let i=0;i<4;i++){
       const a=i*Math.PI/2+Math.PI/4
       const talon=new T.ConeGeometry(.016,.082,4).rotateX(-Math.PI*.72).rotateZ(a)
       part(talon,edgeSteel,Math.cos(a)*.038,Math.sin(a)*.038,-.215)
     }
     // Heavy faceted emitter collar + pulsing crimson plasma throat vents
     ring(.165,.052,.068,carbon)
     ring(.198,.044,.044,obsidian)
     ring(.152,.055,.012,crimson)
     ring(.218,.040,.014,hotRed)
     // 4 Aggressive forward-swept emitter fangs/claws framing the crimson emitter
     for(const side of [-1,1]){
       blade([[side*.036,.12],[side*.098,.16],[side*.128,.24],[side*.066,.41],[side*.044,.32]],obsidian,.024)
       blade([[side*.064,.16],[side*.118,.24],[side*.068,.39],[side*.052,.30]],edgeSteel,.014)
       box(side*.058,0,.22,.014,.022,.092,crimson)
       const dorsal=new T.BoxGeometry(.018,.054,.19).rotateX(side*-.36)
       part(dorsal,carbon,0,side*.054,.24)
       const tipSpur=new T.ConeGeometry(.015,.095,4).rotateX(Math.PI/2+side*-.28)
       part(tipSpur,edgeSteel,0,side*.076,.33)
     }
     // Incandescent crimson-white plasma core (wrapped by crimson laserAura)
     const beam=new T.CapsuleGeometry(.027,1.10,5,16)
     part(beam.rotateX(Math.PI/2),0xffe6ea,0,0,.78)
   }else{
     ring(0,.031,.32,ink)
     for(let i=0;i<6;i++)ring(-.13+i*.046,.034,.012,i%2?metal:t)
     ring(.145,.049,.044,metal)
     if(s===1){
       box(0,0,.09,.22,.067,.06,metal)
       for(let i=-1.5;i<=1.5;i++){
         part(new T.TorusGeometry(.023,.009,6,10),ink,i*.052,0,.047)
         part(new T.ConeGeometry(.026,.046+.006*m,5).rotateX(Math.PI/2),t,i*.052,0,.143)
       }
     }else if(s===5||s===9){
       ring(.18,.048,.12,metal);ring(.78,.024,1.1,0xf3ffff)
       for(const side of [-1,1])blade([[side*.031,.12],[side*(.074+.006*m),.14],[side*.04,.3+.018*m]],metal)
     }else if(s===2||s===6||s===8){
       ring(tip*.45,.025,tip,metal)
       if(s===6){
         box(0,0,tip-.103,.36,.12,.19,metal)
         for(const side of [-1,1])box(side*.17,0,tip-.103,.052,.14,.22,t)
       }else{
         const l=s===2?.22:.34
         blade([[-.068,tip-.128],[-.08,tip],[l*.9,tip+.03],[l,tip-.08],[l*(s===8?.54:1.06),tip-(s===8?.32:.22)],[l*.38,tip-.12]],metal,.044)
         blade([[l*.89,tip+.034],[l+.01,tip-.08],[l*(s===8?.54:1.06),tip-(s===8?.32:.22)],[l*.88,tip-.084]],t,.05)
       }
     }else{
       const width=[.053,0,0,.066,.036,0,0,.079][s],bend=[0,0,0,.097,-.059,0,0,0][s]
       const start=s===7?tip-.48:.16
       if(s===7)ring(start/2,.024,start,metal)
       blade([[-width,start],[-width+bend*.3,tip-.24],[bend,tip],[width+bend,tip-.18],[width*.68,start]],metal)
       blade([[width*.53,start],[width+bend,tip-.18],[bend,tip],[width*.57+bend,tip-.18]],t,.029)
       box(0,0,start,.17+.006*m,.043,.028,metal)
     }
     if(s!==1)for(let i=0;i<2+m%4;i++){
       const side=i%2?1:-1
       part(new T.BoxGeometry(.02+.003*m,.042,.069).rotateY(side*(m+1)*.055),i%2?t:metal,side*.044,0,.16+i*.056)
     }
   }
 }else if(kind===5){
   // One narrow, gently curved ribbon with a bright bevel and dark spine.
   const bands=[-.024,-.019,.004,.013,.021],shades=[0xf6ffff,0xbac9da,0x758799,0xe3f2ff]
   const at=(i,j)=>{
     const t=i/32
     return [.056*t*t+bands[j]*(1-.24*t)*(1-Math.max(0,(t-.94)/.06)),.006,.163+1.147*t]
   }
   for(let j=0;j<4;j++){
     const pts=[]
     for(let i=0;i<32;i++){
       const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1)
       pts.push(...a,...b,...c,...a,...c,...d)
     }
     const front=pts.slice()
     for(let i=0;i<front.length;i+=3)pts.push(front[i],-front[i+1],front[i+2])
     if(j===0||j===3){
       for(let i=0;i<32;i++){
         const a=at(i,j===0?0:4),b=at(i+1,j===0?0:4)
         const c=[b[0],-.006,b[2]],d=[a[0],-.006,a[2]]
         pts.push(...a,...b,...c,...a,...c,...d)
       }
     }
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
     g.computeVertexNormals()
     g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pts.length/3*2),2))
     part(g,shades[j],0,0,0)
   }
   ring(-.038,.027,.363,0x141322)
   for(const z of [-.19,-.105,-.023,.058,.106])box(0,0,z,.029,.054,.019,0xac3647)
   for(let i=0;i<11;i++)for(const s of [-1,1]){
     const wrap=new T.BoxGeometry(.062,.055,.009).rotateY(s*.55)
     part(wrap,s>0?0x393541:0x24232c,0,0,-.185+i*.028)
   }
   ring(-.22,.032,.018,gold);ring(-.234,.026,.012,0x4e2130)
   ring(.118,.033,.024,gold);ring(.14,.088,.018,0x9a6534)
   ring(.151,.081,.005,0x201520);ring(.16,.04,.018,gold)
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4
     part(new T.BoxGeometry(.011,.031,.024).rotateZ(a),gold,-Math.sin(a)*.06,Math.cos(a)*.06,.141)
   }
   ring(.182,.026,.031,ink);ring(.198,.026,.006,gold)
 }else if(kind===1){
   // Faceted gunmetal with a bright asymmetric cutting edge. The stripe
   // and pommel stay legible at gameplay scale and in the locker.
   box(0,0,-.02,.072,.048,.274,0x121d2b)
   for(let i=0;i<7;i++)part(new T.BoxGeometry(.076,.053,.019).rotateY(.23),0x364756,0,0,-.123+i*.033)
   box(0,0,-.155,.079,.055,.029,0x657889)
   box(0,0,-.129,.08,.055,.013,0xf45a38)
   box(0,0,.102,.146,.055,.034,0x273746)
   box(0,0,.124,.099,.037,.013,0xd28c53)
   function panel(points,depth,tint){
     const face=new T.Shape()
     for(const [i,[x,z]] of points.entries())i?face.lineTo(x,z):face.moveTo(x,z)
     face.closePath()
     const g=new T.ExtrudeGeometry(face,{depth,bevelEnabled:false}).rotateX(Math.PI/2)
     part(g,tint,0,depth/2,0)
   }
   panel([[-.057,.116],[.048,.116],[.048,.364],[.026,.393],[.022,.555],[-.052,.435]],.019,0xaac3d4)
   panel([[-.034,.119],[.045,.119],[.045,.361],[.023,.385],[.022,.555],[-.029,.422]],.022,0x303f50)
   panel([[-.034,.154],[-.011,.154],[.022,.555],[-.031,.42]],.025,0x51657b)
   panel([[-.057,.177],[-.045,.178],[-.043,.433],[.022,.555],[-.054,.436]],.023,0xf4ffff)
   for(let i=0;i<5;i++)box(.046,0,.167+i*.026,.019,.024,.014,0x74899b)
   box(.008,0,.21,.012,.026,.083,0xf36242)
 }else if(kind===2){
   for(let i=-1.5;i<=1.5;i++)part(new T.TorusGeometry(.023,.007,6,12),gold,i*.047,0,.05)
   box(0,0,.018,.19,.026,.02,0xbd743c)
   box(0,0,.079,.176,.032,.022,gold)
   for(let i=-1.5;i<=1.5;i++)box(i*.045,.018,.066,.039,.027,.042,0xffcf77)
 }else{
   const length=[0,.52,0,.9,.72,1.27,1.36][kind]
   const grip=kind>4?.2:.12
   if(kind===6){
     ring(-.012,.04,.436,0x273045)
     for(let i=-3;i<=3;i++)ring(i*.038,.043,.024,0x0d1523)
     for(const z of [-.222,-.17,.143,.201])ring(z,.05,.02,0x839eb4)
     for(const z of [-.19,.129,.18,.22])ring(z,.046,.009,cyan)
     for(const s of [-1,1]){
       box(.039*s,0,0,.008,.018,.215,0xb9f9ff)
       part(new T.BoxGeometry(.023,.049,.131).rotateY(s*.24),0x344155,s*.052,0,.199)
     }
   }else if(kind===4){
     ring(0,.033,.27,0x211928)
     for(let i=-3;i<=3;i++)ring(i*.029,.035,.012,0x86353d)
     ring(-.148,.042,.025,gold);ring(.108,.041,.016,gold)
     for(const s of [-1,1]){
       part(new T.BoxGeometry(.106,.038,.032).rotateY(-s*.49),0xd08c57,s*.059,0,.135)
       box(s*.096,0,.16,.02,.045,.031,0xff6654)
     }
   }else{
     box(0,0,0,.058,.056,grip*2,ink)
     for(let i=-4;i<=4;i++)box(0,0,i*grip*.22,.061,.06,.012,i%4?0x714064:gold)
     box(0,0,grip,.19,.065,.035,gold)
   }
   if(kind===6){
     const beam=new T.CapsuleGeometry(.031,1.114,5,16)
     part(beam.rotateX(Math.PI/2),0xf3ffff,0,0,.78)
   }else{
     const shape=new T.Shape()
     const w=kind===3?.095:.047,bend=kind===5?.12:kind===4?.08:0
     shape.moveTo(-w,grip);shape.quadraticCurveTo(-w,length*.82,bend-w,length-.1)
     shape.lineTo(bend+w,length);shape.quadraticCurveTo(w*(kind===3?1.8:1),length*.62,w,grip);shape.closePath()
     const blade=new T.ExtrudeGeometry(shape,{depth:.014,bevelThickness:.008,bevelSize:.008,bevelSegments:1})
     blade.rotateX(Math.PI/2)
     part(blade,kind===4?0xff907e:0xc1e8ff,0,.007,0)
     box(-w*.4,.017,(length+grip)*.45,.016,.005,(length-grip)*.68,0x436083)
   }
 }
 const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 if(kind===6||w?.shape===9)mesh.add(laserAura(!!w?.unique&&w?.shape===9))
 for(const g of pieces)g.dispose()
 return mesh
}

export function gallery(kind,w){
 const group=new T.Group(),mesh=closeModel(kind,w)
 if(kind===6||w?.shape===9){
   // Rotate the full object so its luminous child keeps the same local axis.
   mesh.geometry.computeBoundingBox()
   const bounds=mesh.geometry.boundingBox
   const scale=.9/(bounds.max.z-bounds.min.z)
   mesh.rotation.set(Math.PI/2,Math.PI/2,0)
   mesh.scale.setScalar(scale)
   mesh.position.copy(bounds.getCenter(new T.Vector3())).applyQuaternion(mesh.quaternion).multiplyScalar(-scale)
   // Alpha compositing into the transparent preview canvas needs coverage.
   mesh.children[0].material.blending=T.NormalBlending
   group.userData.luminous=true
   group.add(mesh)
   if(w?.shape===9){mesh.position.y+=.07;const twin=mesh.clone();twin.position.y-=.14;group.add(twin)}
   return group
 }
 mesh.geometry.rotateY(Math.PI/2).rotateX(Math.PI/2).center()
 mesh.geometry.computeBoundingBox()
 const size=mesh.geometry.boundingBox.getSize(new T.Vector3())
 const factor=.9/Math.max(size.x,size.y)
 mesh.geometry.scale(factor,factor,factor)
 group.add(mesh)
 if(kind===4||kind===2){
   const other=mesh.clone()
   mesh.position.y=.11;other.position.y=-.11;other.rotation.z=Math.PI
   group.add(other)
 }
 return group
}

export {closePose} from './melee-motion.js'
