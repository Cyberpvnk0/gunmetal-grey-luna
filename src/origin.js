import * as T from 'three'
import {apartment,penthouse,skyline} from './origin-sets.js'
import {reportTime} from './intro-score.js'
import {J} from './wardrobe.js'
import {cast} from './actors.js'
import {perform,phrasing} from './dialogue.js'
import {SetPiece,group,ease,ramp,PI,sin,cos,ring,lamp,textPlate,release} from './intro-art.js'

export const memoryLength=150
export const chapters=[
 [0,'Prologue   /   Queens','Twenty-five years earlier'],
 [16,'Hale Law Offices','Two weeks later'],
 [30,'Queens   /   Home','November 6   ·   2:13 AM'],
 [47,'Queens   /   Home','Nine days later'],
 [60,'Queens','December 13'],
 [72,'Christmas Eve','5:16 PM'],
 [86,'Queens   /   Home','6:02 PM'],
 [119,'Hale International   /   Manhattan','Floor 50   ·   Present day']
]
const chapterCuts=[[16,.29,.38],[30,.35,.54],[47,.62,.74],[56.8,.4,.45],
 [72,1.05,.68],[86,.73,.63],[119,.97,1.06],[125,.27,.38],[129,.36,.45]]
export const memories=[
 [1,4.35,'Dad','Mrs. Duffy wants to pay my bill in oatmeal cookies.','dad'],
 [4.58,7.14,'Alex   /   Age 12','Did you say yes?','boy'],
 [7.35,10.86,'Dad','I held out for pie. She gets her pension back, we get apple.','dad'],
 [11.16,15.88,'Alexander','Dad was her lawyer. He caught two bankers and a senator stealing from the pension fund.'],
 [16.1,20.63,'Dad','Harry, pick up. Please. The bank doctored my statements after I went to the DA.','dad'],
 [20.81,24.69,'Dad','On paper it looks like I took the money. Harry, are you there?','dad'],
 [24.95,26.9,'Alex','Dad? Are they taking the office?','boy'],
 [27.04,29.84,'Dad','Take your coat, Al. We’re going home.','dad'],
 [30.06,34.75,'Alexander','The senator got Dad indicted. By Friday the bank had taken his office and frozen our accounts.'],
 [34.94,38.53,'Dad','I’ve called every bank in Queens. How am I supposed to pay a lawyer?','dad'],
 [38.74,42.14,'Alexander','They said thirty to forty years. I tried to work out how old I’d be.'],
 [44.43,46.93,'Alexander','My father took his own life that night.'],
 [47.42,50.7,'Mom','I told school you’re sick. I know, I know. Just for today.','mom'],
 [51.1,53.61,'Alex','Can we go get his name off the door?','boy'],
 [53.85,56.35,'Mom','Yeah. Get your coat. We’ll go now.','mom'],
 [56.92,60.81,'Alexander','At first she took the pills at bedtime. Then I was waking her up for dinner.'],
 [61.15,64.02,'Alex','I brought you soup. The kind you like.','boy'],
 [65.01,68.37,'Mom','Put it in the fridge, honey. I’ll be up in a minute.','mom'],
 [69.2,71.55,'Alex','That’s what you said yesterday.','boy'],
 [73.55,76.03,'Alex','Mom? Mrs. Duffy saved you some pie.','boy'],
 [80.85,82.23,'Alex','Mom?','boy'],
 [86.93,90.02,'Officer','Alex, it’s okay. You can put the phone down now.','cop'],
 [91.02,93.58,'Alex','Why’d you put that over her?','boy'],
 [94.1,97.63,'Alexander','She died of an overdose. I kept waiting for her to kick the sheet off.'],
 [99.15,101.66,'Harry Langston','Alex? I’m Harry Langston. I knew your dad.','harry'],
 [102.02,104.93,'Alex','You’re the one Dad kept calling.','boy'],
 [105.61,108.42,'Harry Langston','Yeah. I let it ring. I’m sorry, Alex.','harry'],
 [109.22,111.89,'Harry Langston','I’ll stay here with you. As long as you want.','harry'],
 [112.26,115.34,'Harry Langston','Everything’s going to be okay. I promise.','harry'],
 [115.73,118.62,'Harry Langston','I know what they did to him. I’ll make it right.','harry'],
 [119.65,123.73,'Alexander','Harry took me in. He taught me to run a hedge fund. He trained me to kill.'],
 [124.1,128.63,'Alexander','Fifty floors in Manhattan with our name on them. Mom would’ve wanted to see it.'],
 [129.32,132.47,'Jamie   /   Intercom','Mr. Hale? Mr. Langston’s on your private line.'],
 [133.14,136.87,'Harry   /   Private line','I have the statements, Alex. Your father’s copies and the bank’s.'],
 [137.28,139.79,'Alexander','Who signed the changes?','ro'],
 [140.16,143.69,'Harry   /   Private line','Marcus Sinclair. He’s hosting a benefit on Friday.'],
 [144.52,146.79,'Alexander','I want him to see what he did.','ro'],
 [147.27,149.57,'Alexander','Get Black Tie upstairs.','ro']
]
const scripts=memories.map(([, , ,text,id])=>phrasing(text,id==='boy'?'ro':id))
const walnut=0x623c30,iron=0x15212a,brass=0xc59150,paper=0xfce1ac
function lawOffice(s){
 const a=new SetPiece(s)
 for(let i=-15;i<=15;i++)a.box(.28*i,-.06,0,.275,.12,9,i%2?0x49332f:0x412d28)
 a.box(0,1.8,-3,9,4,.18,0x413536)
 for(const x of [-2.7,0,2.7]){
   a.box(x,1.6,-2.87,2.49,2.71,.1,iron)
   for(const k of [-1,1])for(const j of [0,1])a.box(x+.6*k,1+j*1.25,-2.8,1.13,1.17,.02,0x577790,.93)
   for(let i=0;i<14;i++)a.box(x,2.84-i*.084,-2.73,2.38,.029,.12,0x674a39)
   a.box(x,.49,-2.63,2.6,.92,.41,walnut)
   for(let j=-2;j<=2;j++){
     a.box(x+j*.49,.5,-2.41,.47,.66,.03,0x452829)
     a.box(x+j*.49,.73,-2.38,.12,.024,.024,brass)
   }
 }
 a.box(0,2.17,-2.45,2.61,.55,.066,0x1f2026)
 for(const y of [1.93,2.41])a.box(0,y,-2.41,2.55,.012,.02,brass)
 textPlate(s,0,2.195,-2.405,2.35,.31,'HALE  LAW  OFFICES','#ffe4ae',null,0,1,'bold 95px Georgia')
 textPlate(s,0,2.009,-2.405,1.39,.081,'A T T O R N E Y   A T   L A W    •    Q U E E N S','#ffe4ae')
 // Client files and annotated case reporters.
 for(const x of [-2.05,1.85]){
   a.box(x,.51,-1.49,.96,1.02,.69,iron)
   for(let i=0;i<8;i++){
     a.box(x,.15+.108*i,-1.13,.88,.093,.05,walnut)
     a.box(x,.15+.108*i,-1.09,.129,.026,.03,brass)
   }
   for(let i=0;i<4;i++)a.box(x+.029*sin(i),1.04+.047*i,-1.32,.46,.045,.32,paper,0,.04*i)
 }
 for(const x of [-2.05,1.85]){
   a.box(x,1.58,-1.63,1,1.13,.07,walnut)
   for(let j=0;j<3;j++)a.box(x,1.031+.49*j,-1.46,1,.05,.46,walnut)
   for(let j=0;j<2;j++)for(let i=-5;i<=5;i++){
     const h=.38+.035*cos(i),y=1.06+.49*j
     a.box(x+i*.086,y+h/2,-1.45,.08,h,.33,i%3===0?0x533031:0x192332)
     for(const dy of [.064,.29])a.box(x+i*.086,y+dy,-1.28,.076,.018,.01,brass)
   }
 }
 // A table and the two chairs left behind.
 for(const x of [-.65,.65]){
   for(const y of [.17,.51])a.box(x,y,-.43,.43,.065,.44,walnut)
   for(const dx of [-.19,.19])for(const z of [-.62,-.24])a.box(x+dx,z<-.4?.57:.24,z,.036,z<-.4?1.14:.48,.036,walnut)
   for(let i=0;i<3;i++)a.box(x,1.13-i*.09,-.62,.42,.068,.042,walnut)
 }
 a.box(0,.77,.64,2.7,.09,.93,walnut)
 for(const x of [-1.2,1.2])for(const z of [.27,1])a.box(x,.36,z,.102,.72,.102,iron)
 for(let i=0;i<12;i++)a.box(.21*sin(i*4),.818+i*.002,.58+.13*cos(i),.48,.002,.32,paper,0,.32*sin(i))
 for(let j=0;j<6;j++)a.box(.72,.82+j*.021,.61,.35,.019,.44,0xe0bb8a,0,j*.018)
 a.cyl(-.73,.903,.58,.091,.18,0x854237)
 a.cyl(-.73,.996,.58,.081,.009,0x241714)
 ring(s,-.82,.91,.58,.054,.012,0x854237)
 const letter=group(s,.05,.846,.68)
 letter.rotation.x=-PI/2;letter.rotation.z=.093
 const page=new SetPiece(letter)
 page.box(0,0,0,.54,.357,.004,0xf2d7aa)
 for(let i=0;i<8;i++)page.box(-.01,.05-i*.021,.003,.414-.05*(i%3),.004,.002,0x695044)
 page.finish()
 textPlate(letter,0,.109,.006,.44,.052,'PEOPLE v. HALE','#8c1a21',null,0,.89,'bold 96px Georgia')
 textPlate(letter,.09,-.117,.01,.25,.054,'PENSION FRAUD    /    041','#322325',null,0,.84)
 const holiday=group(s,1.63,0,-.39),fir=new SetPiece(holiday)
 for(let i=0;i<5;i++){
   const tree=new T.Mesh(new T.ConeGeometry(.53-i*.08,.73,12),new T.MeshPhongMaterial({color:0x133936}))
   tree.position.y=.62+i*.28;holiday.add(tree)
   for(let k=0;k<12;k++){
     const angle=k*PI/6+i,r=.494-i*.078
     fir.orb(r*sin(angle),.32+i*.28+.036*sin(angle*2),r*cos(angle),.024,.024,.024,k%3?0xffb257:0xff1925,2.5)
   }
 }
 for(let i=0;i<3;i++){
   fir.box(-.42+i*.3,.13,.46,.28,.26,.29,i===1?0xf4cda7:0x791628)
   fir.box(-.42+i*.3,.13,.46,.039,.262,.296,brass)
 }
 fir.finish();a.finish()
 return {holiday,letter}
}
function makeTear(){
 const anchor=new T.Group(),drop=new T.Mesh(new T.SphereGeometry(1,12,10),
   new T.MeshPhongMaterial({color:0x9ecff3,emissive:0x416181,specular:0xffffff,shininess:80,transparent:true,opacity:.67,depthWrite:false}))
 const glint=new T.Mesh(new T.SphereGeometry(1,7,6),new T.MeshBasicMaterial({color:0xd8f8ff}))
 glint.scale.set(.29,.28,.24);glint.position.set(-.23,.28,.89)
 drop.add(glint);anchor.add(drop)
 const trail=new T.Mesh(new T.PlaneGeometry(1,1,1,14),new T.MeshBasicMaterial({
   color:0xb8dcff,transparent:true,opacity:.36,side:T.DoubleSide,depthWrite:false}))
 trail.frustumCulled=false
 anchor.add(trail)
 const a=new T.Vector3(),b=new T.Vector3()
 return {anchor,frame(t,head,geometry){
   anchor.visible=t>=90&&t<99.6
   if(!anchor.visible)return
   if(!anchor.parent)head.add(anchor)
   const path=geometry.userData.expression.tearPath,skin=geometry.attributes.position
   const wet=trail.geometry.attributes.position
   const progress=ease(t,90.83,94.39),size=ease(t,90.35,91.26)*(1-ease(t,94.1,94.55))
   for(let j=0;j<=14;j++){
     const p=j*progress,k=Math.min(13,Math.floor(p))
     a.fromBufferAttribute(skin,path[k]).lerp(b.fromBufferAttribute(skin,path[k+1]),p-k)
     const w=.00062*(.6+j/28)
     wet.setXYZ(j*2,a.x-w,a.y,a.z+.00067)
     wet.setXYZ(j*2+1,a.x+w,a.y,a.z+.00067)
   }
   wet.needsUpdate=true
   trail.material.opacity=.24*(1-ease(t,94.1,99.6))
   drop.position.copy(a);drop.position.z+=.00094
   drop.scale.set(.003*size,.0046*size,.0021*size)
 }}
}
export function memorySet(){
 const scene=new T.Scene(),night=new T.Color(0x090f21),dusk=new T.Color(0x16294b)
 scene.background=night
 const print=group(scene),home=group(scene),office=group(scene),exterior=group(scene)
 const shop=lawOffice(print),room=apartment(home)
 home.add(shop.holiday)
 shop.holiday.position.set(1.85,0,-.64)
 penthouse(office);skyline(exterior)
 const sky=new T.HemisphereLight(0xa9caff,0x572d48,.75)
 scene.add(sky)
 const key=lamp(scene,-.9,2.42,1.12,0xffc382,3.5,5)
 const blue=lamp(scene,1,1.99,-1.41,0x44cfff,2.3,5)
 const red=lamp(scene,1.3,1.65,.91,0xff273d,0,4)
 const phone=new SetPiece(print)
 phone.box(0,0,0,.047,.208,.044,0x13151f)
 for(const y of [-.094,.094])phone.orb(.016,y,0,.041,.047,.053,0x171622)
 const receiver=phone.finish()
 const downAxis=new T.Vector3(0,-1,0),dir=new T.Vector3(),elbow=new T.Vector3(),ear=new T.Vector3()
 const leanQ=new T.Quaternion(),right=new T.Vector3(1,0,0)
 const people={}
 for(const [id,variant] of Object.entries({dad:'printer',boy:'young',mom:'mother',harry:'harry',ro:null,cop:'officer',patrol:'second'})){
   const root=group(scene),scale=id==='boy'?.798:1
   root.scale.set(scale**1.24,scale,scale)
   const p={id:400,kind:id==='boy'||id==='ro'?'hero':'guard',variant:variant||undefined,seed:.21+.069*id.length,
     x:0,z:0,yaw:0,civil:true,gun:0,vx:0,vz:0,dash:0,recoil:0,hurt:0,reload:0,dialogue:{}}
   people[id]={p,root,players:cast(root)}
 }
 const tear=makeTear()
 let last=-.02
 function frame(t,shot){
   const i=memories.findIndex(([a,b])=>t>=a&&t<b),cue=memories[i],script=scripts[i]||scripts[0]
   const dt=Math.max(.001,Math.min(.075,t-last))
   const police=t>=86&&t<119,adult=t>=119,discovery=t>=72&&t<86
   const shock=ease(t,reportTime,reportTime+.025)*(1-ease(t,reportTime+.05,reportTime+.2))
   print.visible=t<30;home.visible=t>=30&&!adult
   office.visible=adult&&(t<125||t>=129);exterior.visible=adult&&!office.visible
   scene.background=adult?dusk:night
   shop.holiday.visible=police||discovery;
   room.entry.visible=discovery
   room.door.rotation.y=1.61*ease(t,72.37,73.55)
   shop.letter.visible=t>=11
   receiver.visible=t>=16&&t<25
   room.clutter.visible=t>=58;room.cover.visible=police;room.shadow.visible=room.spill.visible=police||discovery
   room.transom.material.color.set(t<42.57?0x995332:0x252732).multiplyScalar(1+shock*21)
   const siren=sin(t*4.74)
   key.position.set(adult?-1.4:-.92,2.42,adult?-1.56:1.12)
   key.color.set(t<11||adult?0xffc49a:0xffdbbb)
   key.intensity=t<11?4.1:t<16?1.8:t<30?1.04:t<47?.58:t<60?2.6:discovery?1.69:t<86?.49:police?1.04:2.47
   blue.position.set(adult?1.22:police?-1.64:1,1.94,adult?-.14:-1.41)
   blue.color.set(police?0x458bff:0x60caff)
   blue.intensity=police?1.8+1.23*siren:adult?1.52:t<11?1.4:1.94
   red.position.set(adult?1.3:police?1.88:-1.55,1.77,adult?-2.16:police?.61:-2.12)
   if(discovery)red.position.set(1.49,1.25,-.32)
   red.color.set(discovery?0xffb159:police||adult?0xff203c:0xffd5a5)
   red.intensity=discovery?1.43:police?1.47-1.24*siren:adult?.44+1.18*ease(t,139,149):shock*34
   sky.intensity=t<11?.94:t<30?.51:t<47?.26:t<60?.73:t<86?.29:police?.51:.38
   for(const person of Object.values(people))person.root.visible=false
   function place(id,x,z,yaw,mood,lean=0,down=0,walk=0){
     const {root,p,players}=people[id],talk=cue?.[4]===id
     root.visible=true;root.position.set(x,0,z);root.rotation.set(0,0,0)
     const clock=cue?Math.max(0,t-cue[0])*script.duration/(cue[1]-cue[0]):t
     const d=perform(script,p.dialogue,clock,talk,id==='boy'?-.195:.17)
     d.mood=mood;d.down=-.003*down;d.gestureScale=id==='ro'?.18:id==='dad'&&t<11?.86:.24
     if(id==='mom'&&(police||discovery)){d.blink=1;d.mood='neutral';d.talking=false}
     if(id==='boy'&&t>38&&t<119)d.mood='sad'
     if(id==='boy'&&t>reportTime&&t<44.3)d.blink=Math.max(d.blink,1-ease(t,43.21,43.92))
     p.speaking=talk;p.yaw=yaw;p.vx=walk*sin(yaw);p.vz=walk*cos(yaw)
     players.draw([p],dt,t,false)
     const mesh=root.children[0],bones=mesh.skeleton.bones
     const head=bones[J.head],body=bones[J.body]
     // Apply the same torso lean to the arm chains in hip space.
     leanQ.setFromAxisAngle(right,lean)
     for(const k of [J.arm,J.arm+J.other])for(let n=k;n<=k+2;n++){
       bones[n].position.applyQuaternion(leanQ)
       bones[n].quaternion.premultiply(leanQ)
     }
     body.rotation.x+=lean
     head.rotation.x+=.22*down
     if(id==='boy')tear.frame(t,head,mesh.geometry)
     if(id==='dad'||id==='mom'){
       const fatigue=id==='dad'?ease(t,13,36):ease(t,55,68)
       body.rotation.z-=.052*fatigue
       mesh.material.color.setRGB(1-.23*fatigue,1-.18*fatigue,1-.11*fatigue)
       if(id==='mom'&&(police||discovery)){
         root.rotation.set(-PI/2,0,-PI/2)
         root.position.set(-.957,.139,.025)
         // Joint positions are in hip space. Local +Z points up off the rug.
         bones[J.hips].position.set(0,.944,0)
         bones[J.hips].quaternion.identity()
         body.rotation.set(0,0,0)
         head.rotation.set(.045,.48,-.08)
         head.position.set(0,.594,.01)
         for(const k of [J.arm,J.arm+J.other]){
           const side=k-J.arm,near=!!side,a=near?1:-1
           const thigh=bones[J.thigh+side],shin=bones[J.shin+side],foot=bones[J.shoe+side]
           thigh.position.set(a*.09,-.015,0)
           thigh.rotation.set(near?-.13:-.04,a*.18,a*(near?.16:.11),'ZXY')
           shin.position.set(0,-.443,0).applyQuaternion(thigh.quaternion).add(thigh.position)
           shin.rotation.set(near?.24:.16,a*.26,a*(near?-.035:.08),'ZXY')
           foot.position.set(0,-.425,0).applyQuaternion(shin.quaternion).add(shin.position)
           foot.rotation.set(.04,a*(near?.88:.6),a*.09,'ZXY')
           const upper=bones[k],lower=bones[k+1],palm=bones[k+2]
           upper.position.set(a*.182,.489,-.002)
           upper.rotation.set(.194,0,a*(near?.31:.21),'ZXY')
           lower.position.set(0,-.318,0).applyQuaternion(upper.quaternion).add(upper.position)
           lower.rotation.set(.07,0,a*(near?.55:-.07),'ZXY')
           palm.position.set(0,-.273,0).applyQuaternion(lower.quaternion).add(lower.position)
           palm.rotation.set(.084,near?1.43:-1.06,near?.47:.19,'ZXY')
         }
       }
       if(id==='dad'&&receiver.visible){
         // Keep the handset on the ear and solve back to the elbow.
         ear.set(-.112,.073,.024).applyQuaternion(head.quaternion).add(head.position).applyQuaternion(body.quaternion)
         const hand=bones[J.hand],wrist=bones[J.wrist],arm=bones[J.arm]
         hand.position.copy(ear).add(dir.set(-.051,-.069,.031))
         dir.subVectors(hand.position,arm.position).normalize()
         const length=arm.position.distanceTo(hand.position)
         const along=(.32**2-.29**2+length**2)/(2*length)
         elbow.set(-.27,0,1)
         elbow.addScaledVector(dir,-elbow.dot(dir)).normalize()
         wrist.position.copy(arm.position).addScaledVector(dir,along).addScaledVector(elbow,Math.sqrt(Math.max(0,.32**2-along**2)))
         arm.quaternion.setFromUnitVectors(downAxis,dir.subVectors(wrist.position,arm.position).normalize())
         wrist.quaternion.setFromUnitVectors(downAxis,dir.subVectors(hand.position,wrist.position).normalize())
         hand.rotation.set(-2.87,0,.31)
         receiver.position.copy(ear).add(bones[J.hips].position).applyQuaternion(mesh.quaternion).add(root.position)
         receiver.rotation.set(.32,yaw,.11,'YXZ')
       }
     }
     if(id==='harry'){
       const bend=ease(t,101,102.6)
       root.position.y=-.29*bend
       bones[J.thigh].rotation.x-=bend*1.08
       bones[J.shin].rotation.x+=bend*.83
     }
   }
   if(t<11||t>=16&&t<30){
     const early=t<11
     place('dad',-.48,-.96,early?1.03:.64,early?'warm':'tense',early?0:.117,early?.8:.39)
     place('boy',.47,-.91,-.99,early?'question':'sad',0,-.87)
   }else if(t>=30&&t<38.6){
     place('dad',-.79,-.31,-.52,'sad',.32,.91)
   }else if(t>=38.6&&t<47){
     place('boy',-.36,-.58,-2.62,'sad',.017,-.55)
   }else if(t>=47&&t<72){
     const tired=ease(t,55,65)
     place('mom',.32,-.91-.19*tired,-.87,'sad',.06+.29*tired,.63+.47*tired)
     place('boy',-.48,-.14,2.18,'sad',.028,-.61+.66*tired)
   }else if(discovery){
     const walk=ease(t,72.96,76.59),stop=ease(t,76.1,77.8)
     place('mom',0,0,0,'neutral')
     place('boy',-1.08+.19*walk,3.86-2.79*walk,PI-.66*stop,'sad',.023+.057*stop,.09+1.1*stop,1.62*sin(PI*walk))
   }else if(police){
     const approach=ease(t,96.8,101.2),turn=ease(t,99.3,101.6)
     place('mom',0,0,0,'neutral')
     place('cop',-.33,-.96,-.51,'tense',.079,.92)
     place('patrol',1.29,.33,-2.04,'focused',.23,1.62)
     place('boy',-.89,1.07,2.48+2.24*turn,'sad',.08,1.19-1.56*ease(t,109.74,111.84))
     if(t>=96.5)place('harry',-3.96+2.14*approach,1.33-.29*approach,1.67-.36*approach,'sad',.034+.08*turn,1.23-.85*turn,1.1*sin(PI*approach))
   }else if(office.visible){
     place('ro',0,-.93,PI-.22-.63*ease(t,129,133)+.41*ease(t,136,140),
       t<136?'focused':t<142?'sad':'angry',.012,.3+.58*ease(t,136,138)-.99*ease(t,141,146))
   }
   last=t
   if(t<3.15){
     const k=ramp(t,0,3.15)
     shot(.32-.46*k,2.09+.16*k,-.39,0,2.17,-2.41,73+12*k,1)
   }else if(t<7.25){
     const k=ramp(t,3.15,7.25)
     shot(-.28+.4*k,1.55-.17*k,1.15-.24*k,.04,1.42,-.94,62,1.7)
   }else if(t<11)shot(.431,1.52,.014-.21*ramp(t,7.25,11),-.48,1.6,-.96,38,2.7,0,.098)
   else if(t<16){
     const k=ramp(t,11,16)
     shot(.15-.12*k,1.86-.14*k,.97-.1*k,.05,.85,.614,46,1.15,-.036)
   }else if(t<25){
     const k=ease(t,16,25)
     shot(-.98+.68*k,1.64-.1*k,1.04-.71*k,-.45,1.51,-.91,47-9*k,2.41,0,.069)
   }else if(t<27)shot(-.1,1.43,.03,.47,1.31,-.91,41,2.16,0,.09)
   else if(t<30)shot(.14,1.49,-.04,-.43,1.626,-.89,36,2.55,0,.09)
   else if(t<34.8)shot(1.81-.43*ease(t,30,35),1.14,2.61,-.69,1.04,-.36,58,1.25)
   else if(t<38.6)shot(-1.94,1.33,.6-.14*ease(t,35,39),-.93,1.5,-.06,35,2.5,0,.054)
   else if(t<43.12){
     const k=ease(t,38.6,42.4)
     shot(.19-.32*k,1.41,.82-.55*k,-1.34,1.43,-2.19,59-9*k,1.15,.013*shock)
   }else if(t<47)shot(-1.22,1.22,-1.64+.22*ease(t,43,47),-.36,1.32,-.58,32,2.4,0,.082)
   else if(t<51||t>=53.7&&t<56.8)shot(-.24,1.39,.26-.19*ease(t,47,57),.28,1.616,-.86,42,2.47,0,.065)
   else if(t<53.7)shot(.61,1.47,-.48,-.48,1.28,-.14,43,2.28,0,.08)
   else if(t<61)shot(-1.43,.92,.22-.32*ease(t,57,61),-1.03,.74,-.83,34,3.2)
   else if(t<64.5)shot(2.74,1.08,1.06-.63*ease(t,61,65),.01,1.14,-.66,54,1.35)
   else if(t<68.7)shot(-.74,1.23,-.17,.11,1.556,-.93,39,2.31,0,.07)
   else if(t<72)shot(.44,1.32,-.41,-.49,1.27,-.14,32,2.36,0,.075)
   else if(t<76.64){
     const k=ease(t,72,76.64)
     shot(.12-.43*k,1.17,-.23-1.05*k,-1.1+.21*k,1.02,3.15-2.08*k,56-10*k,1.2)
   }else if(t<80.38){
     const k=ease(t,76.64,80.38)
     shot(-1.17+.96*k,1.72+.25*k,2.98-.38*k,.56,.59-.25*k,-.03,77-9*k,.74)
   }else if(t<82.9){
     shot(.19,1.09,.18,-.89,1.26,1.07,29,1.9,0,.08)
   }else if(t<86){
     const k=ease(t,82.9,85.6)
     shot(-.42+.45*k,.71+.13*k,1.54,-.02+.27*k,.075+.04*k,.48-.2*k,47+11*k,1.6)
   }
   else if(t<90.6)shot(-2.47+ease(t,86,91),2.72,3.48,.12,.63,.23,65,1.13)
   else if(t<94.25){
     const k=ease(t,90.6,94.25)
     shot(-.29-.11*k,1.047,.28+.088*k,-.873,1.31,1.062,34-5*k,1.67,0,.086)
   }
   else if(t<97.7)shot(.55,3.4-.42*ease(t,94,98),.89,.07,0,.01,56,1.08)
   else if(t<102)shot(-.21,1.33,3.55,-1.49,1.15,1.1,59,1.53)
   else if(t<105.4||t>=110.4&&t<112.2)shot(-1.58,1.34,1.77,-.91,1.31,1.08,39,2.1,0,.073)
   else if(t<110.4||t>=112.2&&t<117)shot(-1.03,1.26,1.77-.11*ease(t,105,117),-1.74,1.34,1.04,40,2.3,0,.089)
   else if(t<119)shot(-.23,1.46,1.3,-.88,1.29,1.05,46,2.25)
   else if(t<125){
     const k=ease(t,119,125)
     shot(-.14-1.11*k,1.62+.35*k,.06+3.22*k,0,1.62-k*.34,-.93,52+27*k,.17)
   }else if(t<127){
     const k=ease(t,125,127)
     shot(4.9-2*k,2.5+.9*k,14.7-1.2*k,0,2.9+1.4*k,0,78-5*k,.18)
   }else if(t<129){
     const k=ramp(t,127,129)
     shot(42-18*k,112+42*k,86-42*k,0,145+18*k,0,76-17*k,.14)
   }else if(t<136.9){
     const k=ease(t,129,137)
     shot(1.47-.43*k,1.54,-1.79,0,1.52,-.95,51-9*k,2.36,0,.078)
   }else{
     const k=ease(t,137,149)
     shot(.71-.48*k,1.66,-1.79,0,1.667,-.94,39-8*k,2.42,0,.1)
   }
   // Match cuts stay direct within a conversation. Dip at changes of day,
   // with a longer hold between Harry's promise and adult Alexander.
   for(const [at,out,into] of chapterCuts){
     if(t>=at-out&&t<at+into)return t<at?1-ease(t,at-out,at):ease(t,at,at+into)
   }
   return ease(t,0,.81)*(1-ease(t,149.3,150))
 }
 return {frame,scene,dispose(){release(tear.anchor);for(const {players} of Object.values(people))players.dispose();release(scene)}}
}
