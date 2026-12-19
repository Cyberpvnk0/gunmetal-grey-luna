import * as T from 'three'
import {SetPiece,group,ring,textPlate,PI,sin,cos,flare} from './intro-art.js'
import {random} from './build.js'
import {towerFront} from './hale-tower.js'

const gold=0xd69856,oak=0x50312a,ink=0x101622,brass=0xffce84

export function apartment(parent){
 const home=new SetPiece(parent),b=home.box.bind(home)
 for(let i=-17;i<=17;i++)b(i*.26,-.043,0,.256,.085,9,i%2?0x503732:0x573a33)
 b(0,1.8,-2.86,9,3.6,.1,0x675454)
 for(const y of [.11,1,3.04])b(0,y,-2.77,9,.13,.14,oak)
 for(let i=-19;i<20;i++)b(i*.22,1.98,-2.8,.024,1.91,.02,0x594148)
 // Frosted transom and a thin line of light under the study door.
 b(-1.55,1.15,-2.69,1.43,2.31,.14,oak)
 b(-1.55,1.15,-2.61,1.24,2.21,.04,0x38242a)
 for(const y of [.47,1.14])b(-1.55,y,-2.57,1.03,.54,.065,oak)
 home.orb(-1.07,1.04,-2.46,.056,.056,.056,gold)
 const transom=new T.Mesh(new T.BoxGeometry(1.04,.49,.028),new T.MeshBasicMaterial({color:0xfdb872}))
 transom.position.set(-1.55,1.87,-2.57);parent.add(transom)
 for(let i=-2;i<=2;i++)b(-1.55+.17*i,1.87,-2.547,.021,.51,.025,oak)
 b(-1.55,.018,-2.57,1.19,.02,.024,brass,.88)
 // A two-seat sofa, a radiator and the window onto the street.
 b(1.03,1.88,-2.68,2.48,1.84,.15,ink)
 for(const x of [.46,1.6]){
   b(x,1.88,-2.59,1.07,1.66,.034,0x34609e,.67)
   for(let i=0;i<7;i++)b(x,2.66-i*.135,-2.53,1.11,.059,.089,0x735043)
 }
 for(const a of [-1,1])for(let j=0;j<5;j++)home.cyl(1.03+a*(1.11+j*.07),1.89,-2.42+.03*(j%2),.074,2.05,0x7a4244)
 for(let i=0;i<12;i++)home.cyl(1.32+.08*i,.47,-2.34,.061,.81,0x776453)
 for(const a of [-1,1]){
   b(.57+a*.53,.35,-1.61,1.04,.32,.88,0x375251)
   b(.57+a*.53,.79,-1.96,1.04,.74,.28,0x45605a,0,0,0,-.086)
   b(.57+a*1.12,.47,-1.61,.18,.64,.89,0x2e4746)
 }
 b(0,.012,.01,3.66,.023,2.24,0x57242c)
 for(const a of [-1,1])for(const v of [0,.06,.16]){
   b(a*(1.77-v),.027,0,.021,.009,2.12-2*v,0xb78355)
   b(0,.027,a*(1.06-v),3.56-2*v,.009,.021,0xb78355)
 }
 // A low side table, two mugs and a stack of unopened mail.
 b(-.96,.623,-.96,.81,.071,.64,oak)
 for(const a of [-1,1])for(const d of [-1,1])b(-.96+.34*a,.306,-.96+.24*d,.052,.61,.052,oak)
 for(let j=0;j<6;j++)b(-1.04,.662+.004*j,-.91,.32,.004,.171,0xe5dbc4,0,.21*sin(j))
 for(const x of [-.73,-1.17]){
   home.cyl(x,.732,-1.12,.059,.146,x<-.9?0xbb4c34:0x849579)
   home.cyl(x,.808,-1.12,.05,.008,0x392117)
   ring(parent,x+.055,.744,-1.12,.034,.008,0xd7c6b4)
 }
 const clutter=new SetPiece(parent)
 for(let i=0;i<5;i++){
   const x=-1.19+.119*i,z=-.796+.07*sin(i)
   clutter.cyl(x,.739,z,.043,.151,i%2?0xce8530:0xf9d694)
   clutter.cyl(x,.815,z,.046,.027,0xeeeeeb)
   clutter.cyl(x,.731,z,.044,.081,0xe8dfc3)
 }
 for(let i=0;i<25;i++)clutter.box(-1.44+.45*sin(i*7),.032+i*.001,.24+.6*cos(i),.29,.002,.17,i%3?0xd1b292:0xf5e5ce,0,1.7*sin(i))
 // Entry from the stairwell, separate from the study at the back.
 const entry=group(parent,-1.77,0,3.15),hall=new SetPiece(entry)
 for(const x of [-.065,1.32])hall.box(x,1.17,0,.13,2.34,.19,oak)
 hall.box(.63,2.36,0,1.52,.14,.23,oak)
 for(const [x,w] of [[-1.39,2.57],[3.77,4.79]]){
   hall.box(x,1.8,0,w,3.6,.12,0x846458)
   hall.box(x,.1,-.068,w,.19,.08,oak)
   hall.box(x,1.05,-.068,w,.054,.08,oak)
 }
 hall.box(.63,2.98,0,1.31,1.16,.12,0x846458)
 hall.box(.63,1.67,2.12,6.9,3.4,.1,0x594034)
 hall.box(.63,0,1.11,6.9,.04,2.12,0x37242a)
 hall.box(.63,2.21,2.03,.47,.12,.08,brass,1.8)
 hall.box(.63,.025,-.49,1.14,.035,.78,0x302732)
 hall.finish()
 const door=group(entry),panel=new SetPiece(door)
 panel.box(.63,1.15,0,1.25,2.3,.094,oak)
 for(const y of [.57,1.72])panel.box(.63,y,-.057,1.03,.88,.034,0x694137)
 panel.orb(1.107,.966,-.083,.06,.06,.064,gold)
 panel.box(.64,1.61,-.094,.04,.04,.02,gold)
 panel.finish()
 // Same bottle and spill remain in place when the officers arrive.
 const spill=new SetPiece(parent)
 const bottle=(u,r,length,color)=>spill.put('24',.099-u*.944,.065,.643+u*.33,
   r,length,r,color,0,.337,PI/2)
 bottle(0,.04,.132,0xb05715)
 bottle(-.008,.0408,.082,0xf1dfb5)
 bottle(-.033,.041,.009,0x883525)
 bottle(.068,.029,.023,0xd07524)
 bottle(.081,.033,.009,0xf7a354)
 bottle(.086,.025,.002,0x391409)
 spill.cyl(.205,.037,.732,.036,.023,0xdad4c5)
 spill.cyl(.205,.049,.732,.029,.003,0xb3a793)
 for(const [x,z,angle] of [[.013,.679,.5],[-.012,.687,-.1],[-.039,.719,1.47],
    [-.078,.683,1.03],[-.132,.769,.6],[-.236,.697,2.6],[-.195,.618,-.54]]){
   spill.orb(x,.031,z,.014,.0068,.0072,0xffefcc,0,angle)
   spill.orb(x,.025,z,.016,.001,.009,0x280d13,0,angle)
 }
 // Soft contact along the rug, including the wrist nearest the camera.
 const pad=new T.PlaneGeometry(2.66,1.56,52,34)
 const pts=pad.attributes.position,rgba=[]
 for(let i=0;i<pts.count;i++){
   const x=pts.getX(i),z=-pts.getY(i)-.025
   const falloff=(cx,cz,w,d)=>Math.exp(-(((x-cx)/w)**2+((z-cz)/d)**2))
   const shade=falloff(.16,0,.54,.33)+falloff(-.57,0,.41,.21)+
     falloff(.69,0,.18,.16)+falloff(.12,.32,.26,.12)+falloff(-.09,.45,.16,.085)+falloff(.1,.62,.11,.052)
   rgba.push(0,0,0,Math.min(.66,shade*.85))
 }
 pad.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 const shadow=new T.Mesh(pad,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2
 shadow.position.y=.026
 parent.add(shadow)
 // Keep the sheet clear of the bottle and cover both hands.
 const cover=new SetPiece(parent)
 // A continuous drape follows the shoulders and legs, then pools on the rug.
 const sheet=new T.PlaneGeometry(1.72,1.19,56,32)
 const pos=sheet.attributes.position
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i)-.37,z=pos.getY(i),edge=Math.abs(z)
   const chest=Math.exp(-((x-.18)**2)/.084)
   const ridge=.33+.069*chest+.055*Math.exp(-((x+.59)**2)/.057)
   const width=.375+.045*chest+(z>0?.093*Math.exp(-((x+.11)**2)/.043):0)
   const fold=.019*cos(32*x+8*z)+.011*sin(54*x-18*z)
   const fall=Math.max(0,Math.min(1,(edge-.145)/width))
   const height=.038+(ridge+fold-.038)*(1-fall**2)
   pos.setXYZ(i,x+.013*sin(13*z+2*x),height,z*(z>0?1-.105*Math.min(1,Math.max(0,(x+.01)*6)):1))
 }
 sheet.computeVertexNormals()
 const drape=new T.Mesh(sheet,new T.MeshPhongMaterial({color:0xe0d8d0,side:T.DoubleSide,shininess:4}))
 cover.g.add(drape)
 home.finish()
 return {spill:spill.finish(),clutter:clutter.finish(),cover:cover.finish(),shadow,transom,entry,door}
}

export function penthouse(parent){
 const set=new SetPiece(parent),b=set.box.bind(set),rng=random(4275)
 b(0,-.12,1,17,.24,9,0x141c2d)
 b(0,4.78,1,17,.22,9,ink)
 b(0,2.4,5.48,17,5,.12,0x171825)
 for(let i=-32;i<=32;i++){
   b(i*.24,2.42,5.31,.063,4.79,.18,i%5===0?gold:oak)
 }
 for(const x of [-5,-2,2,5])b(x,4.64,.9,.032,.04,8,brass,2)
 for(let i=-5;i<=5;i++){
   const x=1.63*i+.79
   b(x,2.4,-1.91,.057,4.8,.12,ink)
   b(x-.028,2.4,-1.837,.009,4.8,.015,gold)
   b(x,.008,-.64,.061,.013,2.55,0x0a101e)
   b(x+.783,.004,-.83,1.495,.006,1.95,0x243656,.29)
 }
 for(const y of [.061,4.5])b(0,y,-1.88,17,.088,.18,gold)
 for(const a of [-1,1]){
   b(a*3.41,2.4,-1.63,.29,4.8,.52,ink)
   b(a*3.41,2.4,-1.36,.029,4.8,.049,brass,1.28)
   for(let j=0;j<4;j++){
     b(a*2.4,.025,j*.91,.012,.016,.91,gold)
     b(a*(2.73+j*.92),1.53,4.57,.86,2.96,.45,ink)
   }
 }
 b(-.64,.83,1.68,3.37,.14,1.24,0x25181c)
 b(-.64,.766,1.68,3.39,.021,1.25,brass,1.25)
 for(const x of [-2,.72])b(x,.38,1.68,.14,.76,1.15,oak)
 b(-.64,.908,1.69,1.48,.023,.77,ink)
 b(-.81,1.09,1.79,.64,.385,.039,0x23232f)
 for(let i=0;i<8;i++)b(.21,.913+i*.012,1.68,.39,.011,.58,0xe2caaa,0,.021*sin(i))
 // The nameplate Alex and his mother saved from the law office.
 b(0,1.91,5.09,3,.73,.12,ink)
 textPlate(parent,0,1.93,5.016,2.8,.39,'HALE  LAW  OFFICES','#ffdb96',null,PI,1.12,'bold 95px Georgia')
 textPlate(parent,0,1.674,5.016,1.52,.09,'A T T O R N E Y   A T   L A W    •    Q U E E N S','#f7e2b9',null,PI)
 b(-2.32,1.23,1.71,.045,.7,.045,gold)
 b(-2.14,1.59,1.71,.51,.055,.12,brass,1.86)
 // Stepped setbacks, roof beacons and hundreds of independent office lights.
 for(let row=0;row<3;row++)for(let i=-10;i<=10;i++){
   const x=i*6.8+2*rng(),z=-14-row*21-rng()*9,w=3.5+rng()*2.56
   const top= -10+row*5+rng()*9
   b(x,top-19,z,w,38,5,0x15213a,.47)
   b(x,top+.5,z,w*.68,1,3,0x202c47,.37)
   for(let k=0;k<32;k++)for(let l=0;l<8;l++)if(rng()>.53){
     const cx=x+(l-3.5)*w*.116
     b(cx,top-.48-k*.79,z+2.51,w*.078,.31,.025,rng()>.52?0xffbf71:0x76b7eb,.31+1.55*rng())
   }
   if(i%3===1){
     set.cyl(x,top+1.9,z,.06,2,ink)
     set.orb(x,top+3,z,.125,.125,.125,0xfa263e,3)
   }
 }
 for(let i=0;i<7;i++){
   const width=5-i*.58
   b(-7,1+i*1.06,-32,width,1.3,width,0x516486,.5)
   for(let j=-2;j<=2;j++)b(-7+j*width*.19,1+i*1.06,-31.98+width/2,.061,.89,.07,brass,1.65)
 }
 set.cyl(-7,9,-32,.064,4,brass,0,1.81)
 flare(parent,-7,11,-32,2.4,2.4,0xff3436,.85)
 for(let i=0;i<235;i++){
   const x=rng()*12-6,y=rng()*4.3
   b(x,y,-1.941,.002,.02+rng()*.09,.003,i%2?0x243450:0x40536c,.72,0,-.053)
 }
  for(let j=0;j<3;j++)for(let a of [-1,1]){
   b(a*(.92+1.82*j),2.31,-1.96,.023,4.59,.034,0x304668,.48)
 }
 set.finish()
}

export function skyline(parent){
 const tower=new SetPiece(parent),b=tower.box.bind(tower)
 // A granite plaza on an avenue with a cross street on either side.
 b(0,-.38,2,380,.5,302,0x191f29,.61)
 b(0,-.06,-9,42,.24,29,0x464957,.68)
 for(let i=-14;i<=14;i++)b(i*1.45,.067,2.75,.022,.012,5.49,ink)
 for(let j=1;j<=4;j++)b(0,.067,1.32*j,42,.012,.023,ink)
 for(const x of [-21,21])for(let j=0;j<8;j++)b(x,0,6.9+1.62*j,4.2,.02,.74,0xccd2de,.65)
 for(let i=-15;i<=15;i++)for(const z of [9.3,13.2,17])b(5*i,-.108,z,2,.02,.14,z===13.2?gold:0xf5eedc,.82)
 for(const x of [-18,-10,10,18]){
   tower.cyl(x,2.76,4.99,.087,5.4,ink)
   b(x,5.45,5.37,.24,.17,1,brass,1.5)
   for(const s of [-1,1]){
     const cx=x+s*2
     b(cx,.44,2.37,1.59,.82,1.14,0x293345,.78)
     b(cx,1,2.37,1.44,.57,.96,0x234144,.86)
   }
 }
 for(let i=-3;i<4;i++){
   const x=i*2.25
   if(i)tower.cyl(x,.49,4.11,.106,.9,brass,0,.63)
 }
 for(const [x,z,color] of [[-6,7,0xefae1f],[10,11,0x83333a],[-9,15,0x273457],[-14,16,0xc5c2be]]){
   b(x,.59,z,4.45,.8,1.83,color,.87)
   b(x,1.22,z,2.45,.58,1.76,0x213649,.74)
   b(x,1.52,z,2.39,.085,1.73,color,1)
   for(const dx of [-1.18,-.1,1.18])b(x+dx,1.24,z,.08,.55,1.78,color,.84)
   b(x,.97,z,4.43,.052,1.86,ink,.76)
   if(color===0xefae1f)b(x,1.65,z,.66,.22,.36,0xffdf88,1.6)
   for(const s of [-1,1]){
     tower.cyl(x+s*1.48,.31,z,.35,1.94,ink,PI/2)
     b(x+2.24,.68,z+s*.63,.08,.17,.36,brass,2)
   }
 }
 for(const x of [-55,55])for(let i=-2;i<6;i++){
   const h=45+18*sin(i*7.45+x),z=12+i*22
   b(x,h/2,z,42,h,21,0x172038,.7)
   for(let y=2;y<h;y+=3)b(x-Math.sign(x)*21.02,y,z,.06,.67,20,0x53769c,.61)
 }
 b(0,3,-9,32,6,18,ink)
 towerFront({box:tower.box.bind(tower),pane:(_,build)=>build(),
    sign:(s,x,y,z,w,h)=>textPlate(parent,x,y,z,w,h,s,'#ffe1a1',null,0,2,'bold 95px Georgia')},true)
 for(let i=-6;i<=6;i++)if(i){
   const x=i*26,z=-46+6*sin(i),h=91+41*cos(5*i)
   tower.box(x,h/2,z,24,h,32,ink)
   for(let k=0;k<9;k++)tower.box(x+12.012,h*.5,z+13-k*3,.057,h,.15,gold,.52)
   for(let j=0;j<h-3;j+=3)for(let k=-3;k<=3;k++)if(cos(j*i+k*6.9)>.34)
     tower.box(x+k*3,j,z+16.1,1.61,1.28,.14,j%2?brass:0x61afff,.69)
 }
 for(let i=0;i<4;i++)tower.box(16.08,83,-2.2-i*3.83,.18,165,.35,brass,.61)
 for(let j=0;j<49;j++){
   const y=8.83+3.26*j
   for(let i=0;i<10;i++)tower.box(16.01,y,-.95-1.61*i,.082,2.54,1.48,
     sin(i*43+j*27)>.51?0xffbd78:0x1d3750,.55)
 }
 tower.finish()
}
