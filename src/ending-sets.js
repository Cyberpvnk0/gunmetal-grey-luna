import * as T from 'three'
import {random} from './build.js'
import {SetPiece,group,PI,sin,cos,flare,ring,lamp,textPlate,ease} from './intro-art.js'

const black=0x10121e,steel=0x465671,navy=0x183051,brass=0xc8813e,oak=0x62302a,
  walnut=0x371e24,ivory=0xffe2b0,fire=0xff4d48,sun=0xffac69,blue=0x46e4ff,green=0x56efcd
const front=PI/2
const plate=(parent,x,y,z,w,h,text,color,bg)=>textPlate(parent,x,y,z,w,h,text,color,bg,0,.88)
function soft(parent,x,y,z,w,d,strength){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=96
 const c=canvas.getContext('2d'),g=c.createRadialGradient(48,48,2,48,48,48)
 g.addColorStop(0,'#070313');g.addColorStop(1,'#05010c00')
 c.fillStyle=g;c.fillRect(0,0,96,96)
 const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
   map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,opacity:strength
 }))
 mesh.position.set(x,y,z);mesh.rotation.x=-front;parent.add(mesh)
}

// Lower Manhattan from the deck or the tenements. The three layers move
// separately as the ferry crosses the river. Only distant lights are mirrored.
function morning(scene,ride,rng){
 const backdrop=new T.Mesh(new T.SphereGeometry(138,32,16),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 loc;void main(){loc=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 loc;
   void main(){
    vec3 p=normalize(loc);
    float gold=exp(-3.*abs(p.y))*exp(-1.7*abs(p.x-.39));
    vec3 c=mix(vec3(.05,.065,.22),vec3(1.14,.21,.102),gold);
    c+=vec3(.43,.27,.06)*exp(-16.*abs(p.y-.043));
    gl_FragColor=vec4(c,1.);
   }`
 }))
 scene.add(backdrop)
 const horizon=group(scene)
 const skyline=new SetPiece(horizon)
 const light=new T.Mesh(new T.SphereGeometry(8.8,48,32),new T.MeshBasicMaterial({color:0xffd598,fog:false}))
 light.position.set(28,15,-91);scene.add(light)
 flare(scene,28,15,-82,69,69,0xff7647,1)
 for(let i=0;i<44;i++){
   const x=i*4.1-90,w=2.5+rng()*2,z=-47-rng()*24
   const h=(i===20?26:i===28?19:3+Math.pow(rng(),2)*12)+(ride?1:-2)
   skyline.box(x,h*.5-3,z,w,h+6,5,[0x121b30,0x192239,0x1f273e][i%3])
   skyline.box(x,h+.38,z,w*.59,.76,3.7,black)
   if(i%4===0){
     skyline.box(x,h+1,z,w*.32,1.8,2.8,steel)
     skyline.wire(x,h+1,z,x,h+3.8,z,.05,navy)
     skyline.orb(x,h+3.83,z,.12,.12,.12,fire,3)
   }
   for(let j=0;j<h+1;j++){
     for(let k=.35;k<w-.19;k+=.6)if(rng()<.39)
       skyline.box(x-w*.5+k,j-.42,z+2.52,.27,.43,.04,rng()>.37?sun:0x85b9fc,.35+rng()*.86)
   }
 }
 skyline.finish()
 if(ride){
   const bridge=new SetPiece(scene)
   for(const x of [-24,13])for(const i of [-1,1]){
     bridge.box(x+i*.85,5.67,-27,.71,14.8,.91,navy)
     bridge.box(x+i*.85,13.1,-27,.84,.55,1.2,steel)
     bridge.orb(x+i*.85,13.51,-27,.095,.095,.095,fire,2)
     for(let j=7;j<=12;j++)bridge.wire(x+i*.85,j,-27,x-i*.85,j+1,-27,.103,steel)
   }
   bridge.box(0,4.67,-27,112,.74,3,black)
   bridge.box(0,5.14,-25.51,112,.07,.065,sun,1.3)
   const sag=x=>6.11+6.64*((x+61)/18.5%2-1)**2
   for(let x=-55;x<55;x++){
     const y=sag(x)
     bridge.wire(x,y,-26,x+1,sag(x+1),-26,.058,black)
     bridge.wire(x,y,-26,x,5,-26,.023,navy)
     bridge.orb(x,y+.05,-26,.075,.075,.075,ivory,2.2)
   }
   bridge.finish()
   const water=new T.Mesh(new T.PlaneGeometry(220,122),new T.ShaderMaterial({
     uniforms:{clock:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`varying vec2 p;uniform float clock;
     void main(){
       float waves=sin(p.y*11.+p.x+sin(p.x*.68)+clock*3.)*.23+sin(p.y*14.+.64*p.x-clock*1.9)*.34;
       float ref=exp(-abs(p.x-.28*p.y+waves*6.)*.23);
       vec3 c=vec3(.025,.078,.14)+waves*vec3(.04,.04,.07)+vec3(.94,.26,.049)*ref*(.81+waves);
       gl_FragColor=vec4(c,1.);
     }`
   }))
   water.rotation.x=-front;water.position.y=-1.65;scene.add(water)
   return t=>{
     horizon.position.x=1.4-.084*t
     bridge.g.position.x=4-.284*t
     water.material.uniforms.clock.value=t
   }
 }
 return ()=>{}
}

function shutters(set,x,y,z,w,h,color){
 set.box(x,y,z,w,h,.11,navy)
 for(const i of [-1,1]){
   set.box(x+i*(w*.5-.042),y,z+.12,.085,h,.14,steel)
   set.box(x,y+i*(h*.5-.043),z+.12,w,.085,.14,steel)
 }
 for(let i=0;i<11;i++)set.box(x,y+(i-5)*h*.084,z+.11,w-.18,h*.051,.032,color,.73)
}
function archive(scene,set){
 set.box(0,2.56,-5.13,23,5.22,.28,0x223145)
 for(let i=-6;i<=6;i++){
   const x=i*1.46
   set.box(x,2.22,-4.89,1.4,4.52,.27,navy)
   if(i===0||i===-3||i===3)shutters(set,x,2.17,-4.71,1.44,3.8,blue)
   else for(let j=0;j<9;j++){
     const y=.27+j*.486
     set.box(x,y,-4.727,1.37,.465,.08,0x445670)
     set.box(x,y,-4.657,.497,.28,.063,black)
     set.box(x,y+.062,-4.618,.369,.082,.021,j%3?ivory:sun)
     set.box(x,y-.069,-4.563,.229,.035,.12,steel)
   }
 }
 for(let i=-3;i<=3;i++){
   const x=i*2.91
   set.box(x,4.03,-2.75,2.66,.15,.52,black)
   set.box(x,3.934,-2.704,2.39,.05,.28,0xb3fbff,2.8)
   set.box(x,4.32,-4.683,2.77,.105,.21,0x56ddf8,2.2)
   set.box(x,.029,-2.26,.025,.012,9,0x8ab0cd)
 }
 plate(scene,0,2.71,-4.395,4.58,.553,'COUNTY CLERK    /    RECORDS','#ebf1ef','#152137')
 plate(scene,0,2.215,-4.364,1.276,.383,'VIP','#ff4454','#210a23')
 flare(scene,0,2.217,-4.26,4.47,1.04,fire,.38)
 for(let i=0;i<2;i++){
   const x=i?-2.42:2.42
   set.box(x,1.63,-2.47,.075,3.36,.09,steel)
   set.box(x*.58,3.24,-2.47,2.11,.06,.13,black)
   set.box(x*.58,3.177,-2.47,1.92,.03,.12,i?fire:blue,1.56)
   for(let j=0;j<3;j++)set.box(x*.68,.49+j*.142,-2.86,1.55,.132,1.044,oak)
 }
 const device=group(scene,0,1.05,.741),p=new SetPiece(device)
 p.box(0,.071,0,.896,.142,.638,black)
 p.box(0,.146,0,.86,.025,.624,steel)
 for(let j=0;j<8;j++)p.box(.292,.17,-.19+.05*j,.133,.016,.034,j===2?fire:black,j===2?3:0)
 p.cyl(-.08,.168,0,.286,.032,black,0,0,48)
 ring(device,-.08,.183,0,.28,.004,ivory,true)
 for(let i=0;i<8;i++)ring(device,-.08,.185,0,.116+.019*i,.0015,steel,true)
 const spin=new SetPiece(device,-.08,.185,0)
 spin.cyl(0,.003,0,.106,.004,fire)
 spin.cyl(0,.011,0,.014,.022,steel)
 spin.box(.034,.007,.043,.063,.005,.024,ivory)
 spin.finish()
 p.wire(.33,.197,-.236,.061,.214,-.167,.012,ivory)
 p.box(.062,.203,-.167,.046,.049,.034,black)
 p.finish()
 plate(device,0,.079,.323,.526,.077,'EVIDENCE    /    0041','#ffdad0','#321529')
 // A reader lamp on an articulated neck. The envelope is the returning shot.
 set.wire(2.83,1,.58,2.813,1.326,.664,.025,black)
 set.wire(2.813,1.326,.664,2.49,1.512,.71,.022,black)
 set.cyl(2.49,1.476,.71,.127,.148,0x18745e)
 set.cyl(2.49,1.399,.71,.121,.015,ivory,0,2.8)
 for(let j=-4;j<=4;j++){
   const x=j*.635
   set.box(x,.514,.968,.614,.864,.051,navy)
   for(const y of [.294,.716]){
     set.box(x,y,1.01,.547,.381,.045,steel)
     set.box(x,y,1.05,.308,.134,.055,black)
     set.box(x,y+.023,1.081,.224,.041,.011,j===-2?fire:ivory)
     set.box(x,y-.04,1.089,.197,.028,.073,brass)
   }
 }
 for(const x of [-1.45,1.32])for(let j=0;j<7;j++)
   set.box(x,1.067+j*.024,.688,.48,.024,.498,j%2?ivory:0x84745e,0,j*.039)
 set.box(1.33,1.234,.688,.421,.012,.236,0xffe1bc)
 const note=plate(scene,1.327,1.244,.688,.282,.054,'MARR   /   NYC','#261d39','#f3c693')
 note.rotation.x=-front
 for(let i=0;i<3;i++)set.box(1.326,1.242,.73+i*.012,.237,.003,.004,brass)
 set.box(1.486,1.242,.613,.053,.008,.063,0x84382f)
 set.cyl(1.47,1.249,.621,.027,.004,navy)
 return t=>{spin.g.rotation.y=t*3.49}
}
function coffees(set,parent,x,z){
 for(const i of [-1,1]){
   const cx=x+.112*i
   set.cyl(cx,1.182,z,.082,.25,ivory)
   set.cyl(cx,1.19,z,.083,.142,i===1?0x72423d:0x2d6968)
   set.cyl(cx,1.313,z,.095,.029,black)
   set.cyl(cx,1.33,z,.079,.014,steel)
   ring(parent,cx,1.19,z+.081,.039,.004,ivory)
   set.orb(cx,1.188,z+.083,.014,.018,.004,ivory)
 }
}
function court(scene,set){
 set.box(0,3.35,-4.46,24,6.9,.19,walnut)
 for(let i=-5;i<=5;i++){
   const x=i*1.96
   set.box(x,3.48,-4.29,1.92,6.94,.081,oak)
   if(Math.abs(i)>=2)shutters(set,x,3.1,-4.213,1.884,4.66,sun)
   for(const dx of [-.87,.87])set.box(x+dx,3.092,-4.147,.088,6.29,.3,brass)
   for(const y of [.12,2.19,4.823,5.12])set.box(x,y,-3.94,1.94,.123,.16,oak)
 }
 for(const side of [-1,1]){
   const x=side*2.3
   for(let j=-7;j<=7;j++)set.box(x+j*.088,2.4,-3.68+.029*(j%2),.11,4.8,.11,j%2?0x530f27:0xa52933)
   for(const y of [.62,4.294])set.box(x,y,-3.545,1.314,.038,.036,brass)
   set.cyl(side*3.52,2.13,-2.62,.223,4.26,ivory)
   for(const y of [.178,3.984])set.cyl(side*3.52,y,-2.62,.344,.239,brass)
 }
 // Brass scales, backed by an enamel disk.
 set.cyl(0,3.41,-3.964,1.203,.172,0x172748,front,0,48)
 for(const r of [1.14,1.041])ring(scene,0,3.41,-3.865,r,.019,brass)
 for(let i=0;i<34;i++)set.orb(sin(i*.1848)*1.089,3.41+cos(i*.1848)*1.089,-3.815,.014,.014,.012,ivory,1.3)
 for(const side of [-1,1]){
   const x=side*.468
   set.wire(0,4.09,-3.832,x,3.736,-3.832,.029,brass)
   for(const dx of [-.201,.201])set.wire(x,3.736,-3.832,x+dx,3.233,-3.832,.014,ivory)
   set.orb(x,3.22,-3.83,.242,.077,.064,brass)
 }
 set.box(0,3.534,-3.828,.055,1.144,.072,brass)
 set.box(0,2.916,-3.828,.472,.068,.096,brass)
 plate(scene,0,1.99,-3.723,3.85,.407,'CIVIL COURT    /    NEW YORK','#ffd284','#3f262c')
 for(let j=0;j<27;j++){
   const x=(j-13)*.227
   set.box(x,.578,.983,.157,.829,.044,oak)
   set.box(x,.91,1.01,.185,.039,.032,brass)
 }
 plate(scene,0,.688,1.032,1.266,.247,'WITNESS','#fbd3a7','#140d1e')
 const x=.218
 set.cyl(x,1.081,.592,.108,.062,black)
 set.wire(x,1.113,.592,x,1.391,.548,.011,steel)
 set.wire(x,1.391,.548,x-.094,1.473,.41,.017,black)
 set.orb(x-.099,1.48,.411,.037,.043,.064,black)
 set.orb(x,1.122,.59,.024,.014,.024,fire,2.68)
 coffees(set,scene,-.804,.826)
 for(let i=0;i<3;i++){
   set.box(2.699,1.114+i*.135,.74,.618,.124,.492,i%2?0x595f45:0x94212b,0,i*.03)
   set.box(2.699,1.114+i*.135,.985,.39,.05,.017,brass)
 }
 const haze=[]
 for(let i=0;i<7;i++)haze.push(flare(scene,-.804,1.41,.84,.055,.12,ivory,.17))
 return t=>haze.forEach((w,i)=>{
   const f=(i*.37+t*.823)%1
   w.position.set(-.804+(i%2?.112:-.112)+.037*sin(t*2+f*4),1.341+f*.241,.826)
   w.material.opacity=.157*sin(PI*f)
 })
}

function ferry(scene,set){
 for(const side of [-1,1]){
   const x=side*3.85
   set.box(x,1.02,-1.92,.153,2.43,5.064,ivory)
   for(const z of [-3.31,-1.7,-.09]){
     ring(scene,x-side*.112,1.45,z,.43,.055,brass).rotation.y=front
     set.wire(x-side*.118,1.45,z,x-side*.129,1.45,z,.37,navy)
   }
   set.box(x*.77,1.217,-2.914,1.836,2.456,.18,0xdd5e36)
   for(const i of [-1,1]){
     set.box(x*.77+i*.392,1.763,-2.8,.697,.974,.059,navy)
     set.box(x*.77+i*.392,1.762,-2.764,.636,.872,.042,0x6093ae)
   }
   set.box(x*.77,2.39,-2.895,2.27,.149,.678,ivory)
   set.cyl(x*.77,2.68,-2.802,.157,.351,steel)
   set.cyl(x*.77,2.889,-2.802,.133,.217,side>0?green:fire,0,2.6)
   flare(scene,x*.77,2.87,-2.782,2.41,1.12,side>0?green:fire,.53)
   ring(scene,x*.77,.904,-2.611,.471,.124,fire)
   for(let i=0;i<4;i++){
     const a=i*front
     set.box(x*.77+sin(a)*.471,.904+cos(a)*.471,-2.616,.184,.271,.265,ivory,0,0,-a)
   }
 }
 for(let j=-4;j<=4;j++){
   const x=j*.59
   set.wire(x,.02,-3.13,x,1.19,-3.13,.041,ivory)
 }
 for(const y of [.289,.58,.87,1.15])set.box(0,y,-3.14,5.47,.055,.081,ivory)
 for(const x of [-1.71,1.78]){
   set.cyl(x,1.17,.711,.183,.188,steel)
   set.cyl(x,1.264,.711,.167,.049,navy)
   set.cyl(x,1.295,.711,.151,.015,green,0,1.27)
   set.box(x,1.309,.711,.028,.012,.252,black,0,x)
 }
 const wheel=new SetPiece(scene,0,1.164,.798)
 for(let i=0;i<8;i++){
   const a=i*PI*.25
   wheel.wire(0,0,0,sin(a)*.382,cos(a)*.382,0,.019,oak)
   wheel.wire(sin(a)*.365,cos(a)*.365,0,sin(a)*.478,cos(a)*.478,0,.041,brass)
 }
 ring(wheel.g,0,0,0,.327,.042,oak)
 wheel.cyl(0,0,0,.122,.097,brass,front)
 wheel.cyl(0,0,.057,.087,.039,navy,front)
 wheel.finish()
 plate(scene,0,.547,1.013,2.194,.263,'PIER  36   /   NEW  YORK','#ffefda','#132931')
 // A forwarding address is left on the compass shelf.
 set.box(-.753,1.067,.76,.488,.032,.261,ivory)
 const letter=plate(scene,-.753,1.087,.76,.342,.076,'NORTHLIGHT    /    41','#452432','#ffeece')
 letter.rotation.x=-front
 for(let i=0;i<2;i++)set.box(-.753,1.087,.815+i*.016,.273,.006,.005,navy)
 for(let i=0;i<3;i++)set.box(-.571,1.089,.662+i*.013,.055,.009,.009,fire)
 return t=>{wheel.g.rotation.z=.15+.267*sin(t*.78)}
}

function party(scene,set,rng){
 for(let i=-3;i<=3;i++){
   const x=i*6,z=-13.63-rng()*3.72,y=2.12+rng()*2.6
   set.box(x,y-4,z,5.91,8,4.48,i%2?0x814139:0x432535)
   set.box(x,y,z,6.038,.202,4.77,0xb86947)
   set.box(x,y+.248,z+.44,1.69,.483,1.446,steel)
   for(let k=-1;k<=1;k++)for(let n=0;n<4;n++){
     const px=x+1.61*k,py=y-.89-n*1.69
     set.box(px,py,z+2.3,1.133,1.39,.096,navy)
     set.box(px,py,z+2.366,.942,1.212,.067,rng()>.32?sun:0x53708e,.94)
     set.box(px,py,z+2.418,.055,1.258,.078,steel)
     set.box(px,py,z+2.416,1.033,.069,.081,steel)
   }
   if(i%3===0)continue
   const tx=x+(i%2?1.338:-1.596)
   for(const dx of [-.693,.693])for(const dz of [-.636,.636])set.box(tx+dx,y+.58,z+dz,.085,1.16,.086,navy)
   set.cyl(tx,y+2.171,z,1.024,2.096,oak)
   for(let j=0;j<5;j++)set.cyl(tx,y+1.232+j*.454,z,1.049,.062,steel)
   for(let j=0;j<12;j++)set.cyl(tx,y+3.252+j*.061,z,1.156-j*.09,.073,navy)
 }
 set.box(0,.53,-4.8,16,1.06,.25,walnut)
 set.box(0,1.066,-4.8,16.13,.161,.392,ivory)
 for(let j=0;j<3;j++){
   const z=-1.85-j*1.3
   const y=x=>3.153-.991*(1-(x/4.8)**2)+j*.372+.15*x
   for(let i=-8;i<=8;i++){
     const x=i*.62+j*.13,h=y(x)
     set.wire(x,h,z,x+.62,y(x+.62),z,.012,black)
     set.cyl(x,h-.064,z,.036,.132,black)
     const color=[sun,ivory,fire,sun,blue][(i+9+j)%5]
     set.orb(x,h-.146,z,.044,.063,.045,color,2.31)
     if(i%2===0)flare(scene,x,h-.139,z,.876,.77,color,.38)
     if(j===1)set.box(x+.28,h-.153,z,.192,.281,.014,i%2?fire:0x258fb2,0,0,.213*i,.12)
   }
 }
 for(const side of [-1,1]){
   const x=side*3.892
   set.box(x,.501,-2.439,1.103,.967,2.88,oak)
   for(let k=-1;k<=1;k++){
     set.cyl(x,.995,-2.439+k*.69,.237,.048,ivory)
     for(let n=0;n<8;n++)set.orb(x+.126*cos(n),1.053+.113*(n>5),-2.439+k*.69+.134*sin(n),.075,.082,.072,n%3?sun:fire)
   }
 }
 // Naomi patched the neighbors through a radio on the kitchen table.
 const x=-.574,z=.716
 set.box(x,1.334,z,.894,.555,.283,oak)
 set.box(x,1.334,z+.143,.874,.491,.036,brass)
 set.box(x,1.334,z+.169,.792,.441,.025,black)
 set.wire(x-.394,1.563,z,x-.671,2.183,z,.008,ivory)
 for(let j=-6;j<=6;j++)set.box(x-.154+j*.027,1.326,z+.211,.014,.379,.017,oak)
 set.box(x+.188,1.446,z+.2,.321,.127,.032,green,1.22)
 for(let j=-4;j<=4;j++)set.box(x+.188+j*.029,1.475,z+.223,.009,.043,.019,navy)
 for(const dx of [.111,.271])set.cyl(x+dx,1.245,z+.218,.063,.082,brass,front)
 flare(scene,x+.188,1.446,z+.244,.761,.47,green,.33)
 for(let i=0;i<3;i++){
   const px=1.45+i*.284
   set.cyl(px,1.214,z,.081,.292,fire)
   set.cyl(px,1.376,z,.088,.041,ivory)
   set.wire(px,1.376,z,px+.073,1.554,z,.014,ivory)
 }
 for(const x of [.2,.75]){
   set.cyl(x,1.078,.692,.234,.042,ivory)
   for(let i=0;i<5;i++){
     const a=i*1.28,px=x+.124*sin(a),pz=.69+.139*cos(a)
     set.orb(px,1.156,pz,.085,.091,.088,0xe23b1a)
     set.orb(px,1.242,pz,.058,.017,.027,0x196042)
   }
 }
 plate(scene,0,.701,1.03,2.384,.341,'BLACK TIE   /   HALE','#ffe587','#9d2230')
 const banner=plate(scene,0,1.599,-4.345,3.818,.81,'EVERYBODY   HOME','#211830','#ffd279')
 return t=>{banner.rotation.z=.027*sin(t*1.8)}
}

export function setFor(scene,id){
 const rng=random(6631),ride=id==='crossing',outside=ride||id==='tape'
 const set=new SetPiece(scene)
 const city=outside?morning(scene,ride,rng):null
 scene.background=new T.Color(0x15223d)
 scene.fog=new T.FogExp2(id==='witness'?0x291525:0x303456,outside?.009:.047)
 const cool=ride||id==='record'
 scene.add(new T.HemisphereLight(cool?0xb1d7ff:0xecdedd,0x8f4b71,.82))
 const main=new T.DirectionalLight(cool?0x75dfff:0xff9c68,2.61)
 main.position.set(-4,4,-3);scene.add(main)
 const key=lamp(scene,0,2.35,2.35,cool?0xff9769:0x83ddff,4.15,5.75)
 lamp(scene,-3.34,2.3,-.88,cool?0x81ecff:0xffb674,2.6,5)
 lamp(scene,3.17,1.83,-1,cool?0xff4464:0x88ceff,2.68,4.2)
 const interior={record:archive,witness:court,crossing:ferry,tape:party}[id]
 set.box(0,-.161,0,ride?8.012:18,.32,ride?6.291:12,navy)
 for(let i=-14;i<=14;i++){
   const color=id==='record'?0x293752:id==='tape'?0x714844:0x895136
   const w=ride?.266:.58
   set.box(i*w,.009,0,w-.006,.018,ride?6.285:11.8,color)
 }
 set.box(0,.533,.721,5.93,.972,.464,ride?0xc0472f:walnut)
 set.box(0,1.012,.721,6.102,.074,.548,ride?steel:oak)
 set.box(0,1.028,1,6.049,.036,.018,cool?blue:brass,cool?.78:1.1)
 soft(scene,0,.021,.668,7.22,1.779,.86)
 const motion=interior(scene,set,rng)
 set.finish()
 return {
   shadow(x,z){soft(scene,x,.024,z,1.138,.677,.69)},
   frame(t,x){
     key.position.x=x+.644;key.intensity=4.155+.135*sin(t*.913)
     city?.(t);motion(t)
   }
 }
}
