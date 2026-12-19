import * as T from 'three'
import {Model} from './ride-geometry.js'
import {roadSpeed,obstructions,barrierZ} from './ride.js'
import {random} from './build.js'
const {PI,sin,abs}=Math
const sides=[-1,1]
// The micro-surface moves with the road, while reflections stretch toward
// the viewer in world space. A single tiled grain texture replaces an extra
// mirror pass on a road that's only visible for a fraction of a second.
function pavement(){
 const rng=random(162),texels=Uint8Array.from({length:256*256},()=>rng()*255)
 const grain=new T.DataTexture(texels,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipMapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true
 const uniforms={grain:{value:grain},flow:{value:0},tunnel:{value:0}}
 const mat=new T.ShaderMaterial({uniforms,vertexShader:`
 varying vec2 at;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   at=p.xz;
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,fragmentShader:`
 varying vec2 at;
 uniform sampler2D grain;
 uniform float flow,tunnel;
 float track(float d,float width){return 1.-smoothstep(width,width+.027,abs(d));}
 void main(){
   vec2 uv=at-vec2(0.,flow);
   float x=uv.x,z=uv.y;
   float fine=texture2D(grain,uv*vec2(.213,.099)).r;
   float pits=texture2D(grain,uv*vec2(.008,.014)).r;
   float ripples=texture2D(grain,uv*vec2(.014,.052)).r;
   float puddle=.18+.64*smoothstep(.35,.905,pits+.18*ripples);
   float grit=.86+.3*fine;
   float line=mod(x+2.,4.)-2.;
   float relative=mod(z,16.)-8.;
   float tile=mod(z,6.);
   float beam=exp(-abs(relative)*.42);
   vec3 cool=vec3(.055,.42,.70);
   vec3 warm=vec3(.94,.16,.084);
   vec3 side=x>0.?cool:warm;
   vec3 lane=mix(vec3(.049,.075,.135),vec3(.118,.08,.142),tunnel);
   vec3 light=mix(side,mix(vec3(.29,.64,.79),vec3(.99,.216,.08),tunnel),.42);
   float outer=abs(x);
   vec3 col=lane+.03*pits;
   col-=.021*track(abs(line)-1.13,.275);
   col*=1.-.26*track(mod(z+.2,8.)-.37,.067);
   col*=1.-.4*track(mod(x+.6,4.)-.8,.023);
   col+=light*(.05+.2*beam)*(.25+outer*.1);
   float wick=outer-5.86+.26*sin(relative*.35)+.63*(ripples-.5)+.48*(pits-.5);
   float wet=(.02+.98*puddle)*exp(-abs(wick)*1.56);
   col+=wet*light*.97*exp(-abs(relative+1.)*.22);
   col+=vec3(.58,.84,.97)*puddle*beam*.149;
   float paint=track(line,.051)*(1.-smoothstep(2.42,2.86,tile))*smoothstep(0.,.34,tile)*step(outer,7.7);
   col=mix(col,vec3(.53,.6,.693),paint*grit);
   col=mix(col,x<0.?vec3(.96,.62,.22):vec3(.77,.86,.88),track(outer-7.66,.062));
   col+=light*track(outer-7.93,.022);
   col*=grit;
   // The east side opens onto the river between the two underpasses.
   if(x>8.67){
     vec2 water=vec2(x*.063,z*.028);
     float surf=texture2D(grain,water).r;
     float strip=mod(z+surf*1.8,13.)-6.5;
     col=vec3(.014,.085,.16)*(.62+surf)+vec3(.035,.51,1.)*exp(-abs(strip)*1.58)*surf;
     col+=vec3(1.,.109,.22)*exp(-abs(strip+4.)*2.)*.42*surf;
   }
   gl_FragColor=vec4(col,1.);
 }`})
 const result=new T.Mesh(new T.PlaneGeometry(58,80),mat)
 result.position.set(0,.023,0);result.rotation.x=-PI/2
 return result
}
function median(){
 const m=new Model()
 for(const side of sides){
   m.box(side*8.347,.313,0,.641,.65,16,0x424458)
   m.box(side*8.347,.75,0,.421,.43,16,0x656a76)
   m.box(side*8.347,.973,0,.44,.047,16,0x9aa4b1)
   m.box(side*8.107,.74,0,.046,.086,16,0xffba4d)
   for(let i=0;i<8;i++){
     const z=-7.95+i*2
     m.box(side*8.07,.451,z,.129,.801,.068,0x232938)
     m.box(side*8.112,.941,z,.164,.123,.247,side>0?0x65efff:0xff4a26)
     m.rod(side*8.45,.965,z,side*8.45,1.702,z,.042,0x304659)
   }
   for(const y of [1.42,1.66])m.rod(side*8.45,y,-8,side*8.45,y,8,.034,0x819296)
   m.box(side*8.78,.149,0,1.18,.22,16,0x33394c)
   const x=side*8.96
   m.box(x,.497,0,.644,.658,.65,0x434454)
   m.rod(x,.618,0,x,4.81,0,.097,0x647988)
   m.rod(x,4.81,0,side*7.64,5.42,0,.061,0x809098)
   m.box(side*7.23,5.37,0,1.14,.148,.339,0x2b3949)
   m.box(side*7.23,5.42,0,.91,.092,.175,side>0?0x61f8ff:0xff6b32)
   // Break up the hard shoulder with drains and expansion joints.
   for(let i=0;i<7;i++)m.box(side*7.91,.052,-5.4+.147*i,.146,.023,.088,0x090e19)
 }
 return m.geometry()
}
function verge(r,tunnel){
 const m=new Model()
 if(tunnel){
   for(const d of sides){
     m.box(d*11.74,1.8,0,6,4,16,0x2e2b3a)
     m.box(d*9.806,3.89,0,2.05,.279,16,0x454058)
     for(let i=0;i<8;i++){
       m.box(d*8.706,2,-7.86+2*i,.29,5.4,.18,0x625d6a)
       m.box(d*8.532,2.78,-7.4+i*2,.116,.19,.84,0xffbc66)
     }
     for(const y of [1.64,2.04,2.23])m.rod(d*8.52,y,-8,d*8.52,y,8,.092,0x302e45)
     for(const z of [-6,2]){
       m.box(d*8.485,2.687,z,.611,5.62,.882,0x695969)
       m.box(d*7.833,4.876,z,1.3,.506,.834,0x746778,0,0,-d*.7)
       m.box(d*6.58,5.344,z,1.98,.33,.762,0x353542)
       m.box(d*6.58,5.51,z,1.27,.04,.162,0xff7328)
     }
   }
 }else{
   // Building façades, service ducts, lit windows, fire escapes.
   for(let i=0;i<2;i++){
     const h=4.6+r()*4.8,x=-14-r()*1.45,z=-4+i*8
     m.box(x,h*.5-1,z,8,h+2,7.9,r()<.5?0x283858:0x392c45)
     for(let j=1;j<5;j++){
       const y=h-1.4*j+.27
       m.box(x+4.08,y-.63,z,.28,.126,7.94,0x4d4661)
       for(let k=0;k<5;k++){
         const dz=z+k*1.49-3.08
         m.box(x+4.035,y,z+k*1.49-3.08,.18,.886,.884,0x111b31)
         m.box(x+4.133,y,dz,.054,.778,.74,r()<.32?(r()<.45?0x68bbeb:0xed984a):0x182643)
         m.box(x+4.164,y,dz,.052,.791,.048,0x171835)
       }
     }
     m.box(x,h+.07,z,8.226,.131,8.004,0x343954)
     m.box(x+1.444,h+.318,z,2.645,.57,3.341,0x697088)
     for(const dz of [-.7,.7])m.part(10,x+1.444,h+.642,z+dz,.53,.135,.53,0x262c39)
     const rail=x+4.79
     m.rod(rail,.2,z+2.63,rail,h+.22,z+2.63,.124,0x595a66)
     for(let j=0;j<2;j++){
       m.box(rail,h-1.81-j*2.83,z,1.696,.12,2.43,0x272d35)
       for(let k=-4;k<=4;k++)m.rod(rail+.82,h-1.76-j*2.83,z+k*.281,rail+.82,h-1.121-j*2.83,z+k*.281,.022,0x7a797c)
       m.box(rail+.82,h-1.08-j*2.83,z,.052,.052,2.431,0x818390)
     }
   }
   m.box(10.5,.496,6,3.14,.426,.786,0x303345)
   m.rod(11.61,.1,6,11.61,2.94,6,.214,0x364755)
   m.box(11.61,2.94,6,.32,.44,.32,0xff332e)
 }
 return m.geometry()
}
function barrier(){
 const m=new Model()
 for(const i of [-1.45,0,1.45]){
   m.box(i,.416,0,.226,.79,.69,0x693938)
   m.box(i,1.006,0,.14,.154,.142,0xff982b)
 }
 m.box(0,.619,0,3.89,.551,.137,0x261c29,.3)
 for(let i=-4;i<=4;i++)m.box(i*.415,.644,.104,.209,.582,.044,0xff7232,.3,0,-.37)
 return m.geometry()
}
function sign(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=256
 const c=canvas.getContext('2d')
 c.fillStyle='#006159';c.fillRect(0,0,1024,256)
 c.strokeStyle=c.fillStyle='#e6fdff';c.lineWidth=8;c.strokeRect(9,9,1006,238)
 c.font='bold 101px Arial';c.fillText('FDR DR  SOUTH',49,125)
 c.font='bold 67px Arial';c.fillText('Manhattan   •   EXIT 2    ↗',52,209)
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas)})
 mat.map.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(4.4,1.1),mat)
 panel.rotation.x=-1.18
 return panel
}
export function highway(group){
 const plane=pavement(),paint=new T.MeshPhongMaterial({vertexColors:true,shininess:16})
 const rail=median(),gate=barrier(),r=random(65491)
 const deck=Array.from({length:5},(_,i)=>verge(r,i===4))
 const panel=sign(),barricade=new T.Mesh(gate,paint)
 const path=Array.from({length:4},(_,i)=>{
   const edge=new T.Mesh(rail,paint),wall=new T.Mesh(deck[0],paint)
   group.add(edge,wall)
   return {edge,wall}
 })
 group.add(plane,panel,barricade)
 return {
   draw(t,glow,dark){
     const flow=t*roadSpeed
     plane.material.uniforms.flow.value=flow
     plane.material.uniforms.tunnel.value=t>32&&t<54?1:0
     for(let i=0;i<path.length;i++){
       const q=path[i],z=(flow+16*i+32)%64-32
       const tunnel=t-z/roadSpeed>32&&t-z/roadSpeed<54
       q.edge.position.z=q.wall.position.z=z
       q.wall.geometry=deck[tunnel?4:i]
       for(const s of sides){
         const tint=tunnel?0xff5529:s>0?0x55e6ff:0xff6536
         glow(s*7.11,5.48,z,1.87,1.35,0,tint,1.22,2,1)
         glow(s*7.11,5.51,z,.4,.13,0,0xfff6e8,.71,1,1)
         glow(s*5.9,.061,z+.42,3.18,4.18,0,tint,.296,0)
         if(tunnel)for(const dz of [-6,2])glow(s*6.58,5.59,z+dz,1.88,1.38,0,0xff6618,1.04,2,1)
       }
     }
     const z0=(flow+36)%144-72
     panel.visible=abs(z0)<20&&!(t>32&&t<54)
     panel.position.set(-6.66,3.22,z0)
     barricade.visible=false
     for(const [at,x] of obstructions){
       const z=barrierZ(at,t)
       if(z>13||z< -56)continue
       barricade.visible=true
       barricade.position.set(x,0,z)
       dark(x,.068,z,2.5,.86,0,0x060914,.83)
       for(const dx of [-1.45,0,1.45])glow(x+dx,1.07,z,.89,.73,0,0xff6c14,1.61,2,1)
       for(let n=0;n<19;n++){
         const zi=z+n*2.36
         if(zi>10||zi< -13)continue
         for(const side of sides)glow(x+side*1.927,.1,zi,.116,.333,0,0xff7110,1+.28*sin(t*15),3)
       }
     }
   },
   dispose(){
     for(const geo of [...deck,rail,gate,panel.geometry,plane.geometry])geo.dispose()
     paint.dispose();panel.material.map.dispose();panel.material.dispose()
     plane.material.uniforms.grain.value.dispose();plane.material.dispose()
   }
 }
}
