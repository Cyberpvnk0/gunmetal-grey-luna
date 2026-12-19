import * as T from 'three'
import {random} from './build.js'
import {SetPiece,group,ease,sin,cos,PI,ring,lamp,textPlate} from './intro-art.js'

const steel=0x5c6674,black=0x0c0c13,dark=0x201827,cream=0xffdfb7,red=0xdf1b34,brass=0xe2873f
function flat(g,x,y,z,w,h,text,color,bg,font){
  const p=textPlate(g,x,y,z,w,h,text,color,bg,0,.94,font)
  p.rotation.x=-PI/2
  return p
}
function spool(g,x){
  const b=new SetPiece(g,x,.117,0)
  b.cyl(0,0,0,.132,.019,black,0,0,40)
  b.cyl(0,.011,0,.106,.021,0xbfae94,0,0,40)
  b.cyl(0,.025,0,.071,.013,dark,0,0,32)
  b.cyl(0,.034,0,.036,.009,steel)
  for(let j=0;j<6;j++){
    const a=j*PI/3
    b.box(.067*sin(a),.031,.067*cos(a),.017,.011,.038,cream,0,a)
  }
  b.box(.087,.024,.033,.008,.009,.016,red)
  return b.finish()
}
function tape(scene){
  const b=new SetPiece(scene)
  b.box(0,.048,0,1.372,.095,.868,0x851320)
  b.box(0,.089,0,1.344,.047,.842,red)
  for(const x of [-.628,.628])for(const z of [-.386,.386]){
    b.cyl(x,.117,z,.031,.017,steel)
    b.box(x,.127,z,.047,.004,.009,dark,0,1.07)
  }
  for(const x of [-.588,.588])for(let j=-9;j<=9;j++)b.box(x,.114,j*.033,.036,.009,.012,0xbf172b)
  b.box(0,.112,-.048,1.108,.018,.621,cream)
  b.box(0,.122,0,.974,.008,.26,dark)
  for(const side of [-1,1]){
    b.cyl(side*.462,.123,0,.129,.009,dark)
    b.box(side*.543,.131,-.27,.043,.01,.161,0xff5a34)
  }
  b.box(0,.135,0,.298,.023,.157,0x6f3c3b)
  b.cyl(-.185,.15,0,.125,.006,black)
  b.cyl(.201,.148,0,.077,.008,black)
  b.box(0,.152,.061,.284,.007,.004,steel)
  b.box(0,.133,.339,.927,.041,.142,0x801121)
  for(let j=-10;j<=10;j++)b.box(j*.036,.159,.338,.011,.014,.108,red)
  for(const s of [-1,1])for(const x of [.219,.356])b.cyl(x*s,.172,.338,.027,.016,black)
  flat(b.g,-.034,.131,-.251,.858,.148,'HALE   /   17','#372830','#f4dfbc','italic bold 96px Georgia')
  flat(b.g,.007,.144,.197,.953,.069,'BANK   •   LOANS    /    0041','#322434','#f4dbb2')
  const reels=[spool(b.g,-.37),spool(b.g,.37)]
  return {shell:b.finish(),reels}
}
function ferryToken(g){
  const root=group(g,.945,.057,.363)
  const stripe=new SetPiece(root)
  for(let j=0;j<64;j++){
    const a=j*PI/32
    stripe.box(.234*sin(a),.026,.234*cos(a),.011,.017,.02,0xffba63,0,a)
  }
  stripe.finish()
  const disk=new T.Mesh(new T.RingGeometry(.071,.246,56),new T.MeshPhongMaterial({
    side:T.DoubleSide,color:brass,specular:0xf8e58c,shininess:21
  }))
  root.add(disk);disk.rotation.x=-PI*.5;disk.position.y=.021
  ring(root,0,.021,0,.247,.008,brass,true)
  ring(root,0,.022,0,.070,.006,brass,true)
  ring(root,0,.022,0,.208,.004,0xfef2bc,true)
  flat(root,0,.032,-.137,.256,.055,'N Y C','#4d2a19')
  flat(root,0,.032,.137,.259,.062,'HALE','#4d2a19')
  return root
}
export function playbackSet(){
  const scene=new T.Scene(),rng=random(2314)
  scene.background=new T.Color(0x162b43)
  const b=new SetPiece(scene)
  for(let j=-9;j<=9;j++){
    const z=.423*j
    b.box(0,-.102,z,11,.198,.419,0x384659)
    for(const s of [-1,1])b.cyl(s*2.45,0,z,.053,.018,dark)
    for(let n=0;n<26;n++)b.box(rng()*6-3,0,z+(rng()-.5)*.396,.046+rng()*.31,.002,.002,0x657682)
  }
  for(let j=0;j<275;j++){
    const x=rng()*6-3,z=rng()*3.5-1.75,s=.006+rng()**2*.029
    b.orb(x,.006,z,s,s*.45,s*1.2,0x82b1c6)
  }
  b.finish()
  const packet=new SetPiece(scene,-1.09,.036,.025)
  packet.g.rotation.y=-.18
  packet.box(0,0,0,2.07,.045,1.42,0xc65c29)
  packet.box(0,.031,0,1.88,.017,1.29,0xd98854)
  packet.box(-.937,.041,0,.117,.019,1.42,black)
  for(let j=-16;j<=16;j++)packet.box(-.917,.056,j*.041,.073,.022,.017,brass)
  packet.box(0,.051,0,1.64,.014,1.01,0xe1ddbb)
  flat(packet.g,-.093,.064,-.299,1.27,.161,'OVERNIGHT    /    17','#fceecc','#192130')
  flat(packet.g,-.184,.067,-.007,.981,.201,'A.  HALE','#221623','#e1ddbb')
  flat(packet.g,-.183,.067,.211,.989,.09,'EAST RIVER     •     PIER 16','#271934','#e1ddbb')
  for(let i=0;i<42;i++)packet.box(-.692+i*.016,.068,.379,.005+.008*rng(),.004,.089,dark)
  packet.finish()
  const unit=new SetPiece(scene,.079,0,-.097)
  unit.box(0,.065,0,1.586,.098,1.297,0x383743)
  unit.box(0,.145,0,1.56,.073,1.265,black)
  unit.box(0,.19,-.006,1.424,.035,.953,steel)
  for(const s of [-1,1]){
    unit.box(s*.748,.186,.054,.056,.07,.966,black)
    unit.cyl(s*.731,.203,-.581,.021,.031,steel)
  }
  for(let i=-11;i<=4;i++)unit.box(i*.045,.232,.543,.019,.032,.084,steel)
  unit.box(-.462,.205,-.547,.09,.017,.034,0xff302f,3)
  unit.box(-.391,.205,-.547,.023,.017,.034,0xff302f,1.5)
  flat(unit.g,.334,.211,-.546,.701,.095,'STEREO   02','#c0c9d7','#131523')
  unit.finish()
  const button=new SetPiece(unit.g,.494,.211,.544)
  button.box(0,0,0,.305,.082,.147,0xbfbebd)
  flat(button.g,0,.042,0,.246,.074,'PLAY','#151221','#c7c1af')
  button.finish()
  const {shell,reels}=tape(scene),token=ferryToken(scene)
  const light=lamp(scene,1.25,1.67,.51,0xffb989,2.48,5)
  lamp(scene,-2.45,1.11,-1.75,0x2bcbff,5.78,7)
  lamp(scene,-.25,.59,1.5,0xff1834,.94,4)
  scene.add(new T.HemisphereLight(0xc9ebff,0x46243f,.57))
  return {scene,frame(t){
    const pushed=ease(t,12.66,15.59)
    packet.g.position.x=-.819-.636*pushed
    const loaded=ease(t,17.27,18.97),press=ease(t,19.71,19.88)
    unit.g.visible=t>=17.27
    shell.position.set(.159+.126*pushed-.206*loaded,.062+loaded*.144+.082*(1-loaded)*Number(t>=17.27),-.173+.079*loaded)
    shell.rotation.y=.199*(1-loaded)
    shell.rotation.x=-(1-loaded)*.061
    token.position.set(1.09,.068,.362+.111*pushed)
    token.rotation.y=.419-.521*pushed
    button.g.position.y=.227-.042*press
    for(const o of reels)o.rotation.y=-Math.max(0,t-19.92)*4.7
    light.position.x=1.12+.37*cos(1.11*t)+2.38*sin(t*.21)
    light.intensity=1.77+.29*sin(t*.7)
  }}
}
