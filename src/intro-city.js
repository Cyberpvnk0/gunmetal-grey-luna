import * as T from 'three'
import {towerFront} from './hale-tower.js'
import {random} from './build.js'
import {carX,carZ,hinge,skin,panel,doorAngle,exitTime} from './intro-exit.js'
import {SetPiece,PI,sin,cos,flare,group,textPlate,lamp,ring,ease,ramp} from './intro-art.js'

const steel=0x263f53,iron=0x172233,gold=0xffb971,ice=0x76eaff,pink=0xff335c,pale=0xd4e9ff
function horizon(scene,rng){
  const sky=new SetPiece(scene)
  for(let i=0;i<46;i++){
    const x=-114+i*5.3,z=-97-rng()*41,h=6+rng()**2*31,w=3+rng()*5
    const hue=[0x192b41,0x34273e,0x1f3445,0x273548][i%4]
    sky.box(x,h/2-.6,z,w,h,6,hue)
    sky.box(x,h-.5,z,w*.7,1.3,4,iron)
    if(i%4===1){
      sky.box(x,h+1,z,w*.55,3,4,steel)
      sky.wire(x,h+2,z,x,h+5,z,.06,steel)
      sky.orb(x,h+5,z,.12,.12,.12,pink,3)
    }
    const lit=i%2===0?0xffca85:0x89bffd
    for(let j=0;j<h-.92;j+=1.02){
      if(rng()>.94){sky.box(x,j+.4,z+3.02,w*.96,.11,.08,lit,.52);continue}
      for(let k=0;k<w-.6;k+=.73)if(rng()>.42)
        sky.box(x-w/2+.45+k,.42+j,z+3.02,.46,.52,.07,lit,.42+rng()**2*2.3)
    }
    sky.box(x,.25,-89,w,1,3,iron)
    sky.box(x,.71,-87,.41,.21,.19,gold,3)
  }
  // Paired steel towers, cross-braced rails and catenary bulbs.
  for(const x of [-33,36]){
    for(const z of [-60,-66]){
      sky.box(x,1,z,5.7,3.5,4.1,0x343241)
      for(const side of [-1,1]){
        const a=x+side*1.63
        sky.box(a,12,z,1.3,24,1.28,steel)
        sky.box(a,15,z+.7,.13,17,.12,ice,.5)
        sky.box(a,23,z,1.8,1.5,1.97,0x445071)
        sky.box(a,24.1,z,1,1,1,steel)
        sky.orb(a,24.67,z,.15,.15,.15,pink,3)
      }
      for(let j=2;j<=22;j+=2){
        sky.box(x,j,z,3.4,.24,.92,steel)
        for(const d of [-1,1])sky.wire(x-1.39*d,j,z,x+1.39*d,j+2,z,.09,steel)
      }
    }
    for(let j=9;j<=23;j+=3)sky.box(x,j,-63,3.8,.58,6.4,steel)
    flare(sky.g,x,24.55,-58.9,7,2,pink,.67)
  }
  for(const z of [-60,-66]){
    const sag=x=>x<-33?24+(x+33)*.31:x>36?24-(x-36)*.31:11.1+12.9*((x-1.5)/34.5)**2
    for(let x=-102;x<104;x+=1.5){
      const y=sag(x)
      if(y>8){
        sky.wire(x,y,z,x+1.5,sag(x+1.5),z,.11,iron)
        sky.wire(x,y,z,x,7.96,z,.028,steel)
        sky.orb(x,y+.08,z+.12,.073,.073,.073,ice,2.6)
      }
      sky.wire(x,6.71,z,x+1.5,8.01,z,.05,steel)
      sky.wire(x,8.01,z,x+1.5,6.71,z,.05,steel)
      sky.orb(x,8.42,z,.077,.078,.078,gold,3)
    }
    sky.box(0,6.51,z,210,.31,.42,iron)
    sky.box(0,8.18,z,210,.055,.085,gold,.92)
  }
  sky.box(0,7.61,-63,210,.52,6.36,iron)
  sky.finish()
  const train=new SetPiece(scene)
  for(let j=0;j<7;j++){
    train.box(j*5.8,8.41,-62,5.65,1.19,1.62,steel)
    for(let i=-3;i<=3;i++)train.box(j*5.8+i*.72,8.51,-61.16,.5,.54,.024,gold,1.8)
  }
  train.finish()
  const vessel=new SetPiece(scene)
  vessel.box(0,-.28,0,13.8,1.5,3.7,0x14263c)
  vessel.box(0,.18,0,13.94,.25,3.75,0xff4f2f)
  vessel.box(0,.57,0,13.25,.27,3.8,0xff992b)
  for(const s of [-1,1]){
    vessel.box(s*6.69,.08,0,1.25,.96,3.78,iron,0,0,s*.72)
    for(const q of [-1,1]){
      vessel.box(s*4.83,1.49,q*1.39,.13,1.76,.14,gold)
      vessel.box(s*5.17,1.11,q*1.64,2.25,.063,.055,iron)
    }
  }
  for(let i=0;i<2;i++){
    const y=1.38+i*1.54,n=8-i
    vessel.box(0,y,0,n+1,1.58,3.29,0x9a491d)
    for(let a=0;a<n;a++){
      const x=a-(n-1)*.5
      vessel.box(x,y+.11,1.68,.81,.72,.07,rng()>.13?gold:0x533133,1.95)
      vessel.box(x,y+.11,1.73,.032,.75,.036,iron)
    }
    vessel.box(0,y+.89,0,12.3-i*3.4,.15,3.73,0xed9130)
    vessel.box(0,y+.77,1.86,11.81-i*3.4,.066,.055,gold,2)
  }
  vessel.box(.3,4.06,0,2.45,.8,2.47,steel)
  vessel.box(.3,4.23,1.28,2.32,.31,.12,pale,1.48)
  vessel.cyl(-1.05,5,0,.057,2,iron)
  vessel.cyl(2.14,4.39,0,.4,1.61,iron)
  vessel.orb(-1.05,6.01,0,.16,.13,.11,pink,4)
  flare(vessel.g,-1.05,6.01,.1,2,1,pink)
  for(const x of [-5.92,5.92])flare(vessel.g,x,2.21,1.91,3.3,1.29,gold,.79)
  vessel.finish()
  return t=>{
    vessel.g.position.set(9-t*1.35,.065*sin(1.68*t),-23)
    vessel.g.rotation.z=.009*sin(2*t)
    train.g.position.x=-96+(t*6.2)%214
  }
}

function waterfront(scene,rng){
  const b=new SetPiece(scene)
  for(let i=-11;i<12;i++){
    const x=3.2*i
    b.cyl(x,.71,.46,.063,1.42,steel)
    b.cyl(x,.042,.46,.138,.14,iron)
    if(i%5===0){
      b.cyl(x,.6,-.6,.29,2.6,0x483841)
      b.cyl(x,1.82,-.6,.32,.13,steel)
      for(let j=0;j<4;j++)b.cyl(x,1.29+j*.073,-.6,.327,.066,0xa98a65)
    }
  }
  for(const y of [.35,.67,1.05])b.wire(-36,y,.46,36,y,.46,.047,steel)
  b.box(0,-.45,.29,88,.83,.42,iron)
  for(let i=-6;i<=15;i++){
    const x=i*5
    for(let j=0;j<5;j++){
      b.box(x+j+.02,.005,4.12,.96,.018,.32,0x6f7382)
      if(rng()>.36)b.box(x+j,.015,4.18,.61,.012,.072,0xc0843d)
    }
    b.box(x,.009,8.71,2.9,.015,.071,0xdfa456)
    b.box(x,.009,8.94,2.9,.015,.071,0xdfa456)
    for(const z of [4.45,12.42])b.box(x,.013,z,4.94,.014,.077,0x90919c)
    if(i%3===0){
      b.cyl(x,.51,3.87,.099,1.03,iron)
      b.cyl(x,.51,3.87,.104,.077,0xafe5ff,.0,.51)
      b.cyl(x,.81,3.87,.101,.05,gold,0,.45)
    }
    for(let k=0;k<15;k++){
      const z=rng()<.5?4.3+rng()*.29:1.8+rng()*2.1
      b.box(x+rng()*4,.019,z,.031+rng()*.16,.01,.037+rng()*.084,rng()<.34?0xab9270:0x565565,0,rng()*3.2)
    }
  }
  for(let i=-2;i<8;i++){
    const x=i===6?66.17:i*10+.13
    b.cyl(x,2.43,3.76,.071,4.86,iron)
    b.cyl(x,.38,3.76,.154,.78,steel)
    b.wire(x,4.65,3.76,x,5.16,5.65,.061,iron)
    b.box(x,5.08,5.54,.42,.097,.85,iron)
    b.box(x,4.99,5.54,.329,.074,.72,gold,2)
    b.box(x,.32,3.76,.31,.029,.32,0xdca958)
    flare(b.g,x,4.86,5.54,4.1,3.55,gold,.64)
  }
  b.finish()
}

function stores(scene,rng){
  const b=new SetPiece(scene)
  const signs=['DOCK  9','NIGHT MARKET','BAY  HOTEL','EAST  RIVER','FREIGHT','ORCHID  BAR','COFFEE','WOODBINE','RADIO REPAIR','SUPPER']
  for(let i=0;i<10;i++){
    const x=-12+i*10,z=14.86
    const hue=[ice,pink,gold][i%3],c='#'+hue.toString(16)
    const wall=[0x443041,0x3c3541,0x252941][i%3]
    b.box(x,10,z+2.8,9.95,20,5.6,wall)
    for(let n=-4;n<=4;n++){
      const a=x+n
      b.box(a,1.5,z-.1,.96,2.83,.23,n%4?0x121727:steel)
      b.box(a,2.87,z-.244,.82,.066,.08,hue,1.45)
      b.box(a,.5,z-.25,.62,.087,.043,hue,.53)
      for(let j=0;j<3;j++)b.box(a,1.24+.256*j,z-.244,.69,.043,.03,hue,rng()*.69)
    }
    b.box(x,3.69,z-.19,9.7,1.27,.54,iron)
    b.box(x,3,z-.49,9.61,.041,.081,hue,2.32)
    textPlate(b.g,x,3.65,z-.48,7.5,.93,signs[i],c,null,PI,2)
    flare(b.g,x,3.39,z-.66,12,2.84,hue,.25)
    for(let j=0;j<6;j++){
      const y=5.48+j*2.56
      b.box(x,y-1.12,z-.16,9.92,.14,.5,steel)
      for(let n=-2;n<=2;n++){
        const a=x+n*1.92
        b.box(a,y,z-.08,1.25,1.73,.23,iron)
        b.box(a,y,z-.22,1.05,1.6,.089,rng()<.41?hue:0x121931,.24+rng()*.45)
        b.box(a,y,z-.28,.032,1.6,.039,iron)
        b.box(a,y,z-.28,1.11,.071,.051,iron)
      }
    }
    if(i%2===0)for(let j=0;j<4;j++){
      const y=5.48+j*2.56
      b.box(x,y-1.11,z-.45,4.13,.13,1.6,iron)
      b.wire(x-2,y-.21,z-1.17,x+2,y-.21,z-1.17,.043,iron)
      for(let n=-8;n<=8;n++)b.box(x+.25*n,y-.64,z-1.17,.042,.91,.038,iron)
      for(let n=0;n<8;n++)b.box(x-.77+.18*n,y-.91+.31*n,z-.83,.33,.067,.61,iron)
    }
  }
  // Elevated approach and its riveted steel bents.
  for(const z of [-1.36,12.92]){
    b.box(z<0?31:53,6.7,z,z<0?24:68,1.4,.33,steel)
    b.box(z<0?31:53,6.02,z,z<0?24:68,.12,.71,iron)
    b.box(z<0?31:53,7.3,z,z<0?24:68,.17,.71,iron)
    for(let x=23;x<=80;x+=9.21){
      if(z<0&&x>44)continue
      if(z<0&&Math.abs(x-60)<2)continue
      for(const ds of [-1,1]){
        b.box(x+ds*.2,3.12,z,.085,6.24,.53,steel)
        b.wire(x,4.4,z,x+ds*1.8,6.33,z,.11,steel)
        for(let n=0;n<9;n++)b.orb(x+ds*.2,1+n*.57,z+.28,.055,.057,.034,0x717888)
      }
      b.box(x,3.15,z,.4,6.34,.11,iron)
      b.box(x,.42,z,.74,.84,.77,0x414353)
      b.box(x,6.61,5.76,.46,.42,14.8,iron)
      b.box(x,6.12,3.81,.47,.11,1.41,ice,1.74)
      flare(b.g,x,5.99,3.81,3.25,3.51,ice,.36)
    }
  }
  for(let x=24;x<43;x+=.66)b.box(x,7.29,5.76,.35,.29,14.96,iron)
  for(let i=0;i<3;i++){
    const x=28+8.15*i
    b.box(x,3,-3.89,7.99,6,3.72,steel)
    b.box(x,1.93,-1.95,7.28,3.86,.17,iron)
    for(let n=0;n<28;n++)b.box(x,1.1+.091*n,-1.84,7.24,.067,.091,0x3a4a62)
    b.box(x,4.55,-1.95,7.44,.84,.38,iron)
    textPlate(b.g,x,4.53,-1.73,6.23,.66,['NY  STORAGE','PIER  16','FULTON  ST'][i],'#faa449')
    b.box(x,4,-1.43,7.06,.051,.091,i===1?gold:ice,2)
  }
  b.finish()
}

function lockers(scene){
  const b=new SetPiece(scene,12,0,1.03)
  b.box(0,1.25,-.02,3.7,2.5,.63,0x0a1a2c)
  b.box(0,2.38,.21,3.65,.5,.31,0x10243a)
  textPlate(b.g,0,2.38,.379,3.31,.334,'EAST  RIVER   /   PARCELS','#befbff')
  b.box(0,2.68,.36,3.99,.14,1.64,0x365278)
  b.box(0,2.581,.974,3.55,.052,.119,ice,2.9)
  flare(b.g,0,2.45,1.04,4.92,1.63,ice,.47)
  for(let i=-3;i<=3;i++)for(let j=0;j<4;j++){
    const x=i*.51,y=.39+j*.5
    if(i===0&&j===2)continue
    b.box(x,y,.31,.498,.478,.062,0x326480)
    b.box(x+.166,y,.341,.064,.157,.033,iron)
    b.box(x-.144,y+.158,.348,.149,.034,.024,steel)
    b.box(x+.168,y+.048,.364,.013,.017,.012,i===2?ice:pink,1.37)
    for(let n=0;n<3;n++)b.box(x-.11,y-.135+n*.027,.344,.19,.012,.015,0x1a3850)
  }
  b.box(0,1.39,.303,.511,.511,.063,0x182037)
  b.box(0,1.39,.337,.452,.43,.009,0x120b1a)
  b.box(0,1.62,.35,.51,.031,.035,gold,3)
  b.finish()
  const door=new SetPiece(b.g,-.25,1.39,.356)
  door.box(.25,0,0,.5,.48,.044,0x395574)
  door.box(.408,0,.035,.061,.151,.034,iron)
  door.box(.41,.044,.058,.014,.018,.013,ice,2.1)
  textPlate(door.g,.19,.037,.023,.259,.19,'17','#ffe3bb')
  door.finish()
  const packageBox=new SetPiece(b.g)
  packageBox.box(0,0,0,.313,.204,.017,0xaa4629)
  packageBox.box(0,0,.011,.263,.151,.004,0xd4d2b9)
  textPlate(packageBox.g,0,.01,.014,.221,.056,'A.  HALE','#272635','#ece2d3')
  packageBox.finish()
  const light=lamp(b.g,0,1.4,.667,gold,0,1.02)
  lamp(b.g,.82,2.18,1.21,ice,1.66,3.1)
  return t=>{
    const opened=ease(t,7.45,8.3),grab=ease(t,9.95,11.4)
    door.g.rotation.y=-1.93*opened
    packageBox.g.visible=t<12.5
    packageBox.g.position.set(.014+.027*grab,1.295+.063*grab,.353+.032*opened+.415*grab)
    packageBox.g.rotation.x=-.49*grab
    light.intensity=opened*.52*(1+.042*sin(t*22))
  }
}

function haleLobby(scene){
  const b=new SetPiece(scene,60,0,-1.79)
  towerFront({box:b.box.bind(b),pane:(_,build)=>build(),
    sign:(...args)=>{const [text,x,y,z,w,h]=args;textPlate(b.g,x,y,z,w,h,text,'#ffdfac',null,0,1.65,'bold 96px Georgia')}},true)
  b.finish()
  lamp(b.g,0,2.73,1.69,0xffddaa,4.2,6)
  lamp(b.g,-4,2.34,.98,ice,2.7,5)
  return ()=>{}
}

// Rain-slick black sedan with boxed projector strips and moving doors.
function sedan(scene){
  const b=new SetPiece(scene)
  const black=0x0b101a,edge=0x536683
  // An open footwell, low sill and separate front seats let the two actors
  // actually leave the car. Nothing spans the openings except the doors.
  b.box(0,.296,0,4.98,.116,1.96,black)
  for(const [x,w] of [[-1.254,2.472],[1.842,1.296]]){
    b.box(x,.602,0,w,.564,1.96,black)
    b.box(x,.94,0,w,.29,1.932,0x111829)
    b.box(x,.83,0,w,.033,1.984,edge)
  }
  b.box(.529,.524,0,.892,.356,.247,0x1a2032)
  b.box(1.101,.892,0,.216,.239,1.971,0x192433)
  b.box(.984,.94,0,.028,.085,.313,0x5ba6de,1.37)
  for(const s of [-1,1]){
    b.box(.336,.397,s*.474,.51,.087,.542,0x33253a)
    b.box(.047,.744,s*.474,.139,.617,.543,0x291f33,0,0,.122)
    b.box(.001,1.146,s*.474,.135,.218,.321,0x241e30)
    b.box(.609,.339,s*.928,1.226,.085,.11,edge)
    b.box(.198,.964,s*.174,.142,.012,.103,pink,.71)
  }
  b.box(-.13,1.401,0,2.146,.14,1.675,black)
  b.box(-.678,1.237,0,1.224,.307,1.622,0x0c1220)
  b.box(1.153,1.23,0,.686,.081,1.657,0x1a344a,0,0,-.55)
  b.box(-1.31,1.23,0,.682,.081,1.68,0x3f556c,0,0,.49)
  for(const end of [-1,1]){
    b.box(end*2.39,.943,0,.28,.216,1.926,black)
    b.box(end*2.49,.485,0,.176,.051,1.96,edge)
  }
  b.box(2.519,.736,0,.089,.435,1.06,black)
  for(let j=-6;j<=6;j++)b.box(2.575,.736,j*.076,.018,.393,.018,edge)
  b.box(2.601,.53,0,.017,.162,.51,0xeeb45c)
  for(const s of [-1,1]){
    b.box(2.56,.904,s*.741,.074,.139,.406,ice,3.3)
    b.box(2.573,.802,s*.741,.077,.021,.41,ice,2.4)
    b.box(-2.56,.875,s*.72,.074,.159,.452,pink,3.3)
    b.box(-.742,1.251,s*.845,1.114,.332,.045,0x21334f)
    b.box(-1.02,.923,s*.974,.222,.037,.06,edge)
    b.box(-.603,.584,s*.981,1.185,.039,.029,edge)
    b.box(0,1.233,s*.872,.092,.428,.073,black)
    b.box(-.181,1.445,s*.862,2.01,.026,.061,edge)
    flare(b.g,2.68,.937,s*.748,5.65,.43,ice,.83)
    flare(b.g,2.689,.938,s*.748,1.97,1.97,pale,.73)
    flare(b.g,-2.68,.902,s*.723,1.4,.71,pink,.82)
  }
  const wheels=[]
  for(const x of [-1.67,1.67])for(const s of [-1,1]){
    const wheel=new SetPiece(b.g,x,.428,s*.889)
    wheel.cyl(0,0,0,.434,.305,black,PI/2,0,36)
    wheel.cyl(0,0,s*.151,.33,.052,0x484968,PI/2)
    wheel.cyl(0,0,s*.19,.28,.025,iron,PI/2)
    for(let n=0;n<6;n++)wheel.box(0,0,s*.214,.528,.027,.025,edge,0,0,n*PI/6)
    wheel.cyl(0,0,s*.23,.084,.039,edge,PI/2)
    wheels.push(wheel.finish())
  }
  const doors=[]
  for(const s of [-1,1]){
    const door=new SetPiece(b.g,hinge,.765,s*skin)
    door.box(-panel/2,-.074,s*.019,panel,.663,.09,black)
    door.box(-.57,-.08,-s*.049,1.078,.606,.062,0x223247)
    door.box(-.67,.072,-s*.095,.695,.067,.084,edge)
    door.box(-.77,.164,-s*.087,.23,.056,.044,0x768999)
    door.box(-1.091,-.265,-s*.089,.072,.079,.039,pink,1.7)
    door.box(-.22,.34,s*.081,.156,.086,.184,black)
    door.box(-.571,-.168,s*.07,1.146,.026,.035,edge)
    door.box(-.671,.449,-s*.061,.94,.362,.058,0x102742)
    door.box(-.571,.295,s*.051,1.146,.029,.053,edge)
    door.box(-.926,.181,s*.077,.185,.032,.033,edge)
    door.wire(.016,.273,s*.016,-.331,.641,-s*.08,.028,edge)
    door.wire(-.331,.641,-s*.08,-1.09,.641,-s*.08,.029,edge)
    doors.push(door.finish())
  }
  lamp(b.g,3.31,.54,0,ice,6.4,6)
  lamp(b.g,-2.79,.65,0,pink,3.74,4.66)
  b.finish()
  return t=>{
    const into=ramp(t,29.1,33.67)
    const x=carX-36*(1-into)**2
    b.g.position.set(x,.006,carZ+1.03*(1-into))
    b.g.visible=t>29.1&&t<50.77
    b.g.rotation.z=-.035*sin(PI*ramp(t,33.02,33.8))
    doors[0].rotation.y=-doorAngle(exitTime(t,0))
    doors[1].rotation.y=doorAngle(exitTime(t,1))
    for(const wheel of wheels)wheel.rotation.z=-x/.43
  }
}

export function citySet(scene){
  const rng=random(173)
  const skyline=horizon(scene,rng)
  waterfront(scene,rng)
  stores(scene,rng)
  const mail=lockers(scene),spin=haleLobby(scene),car=sedan(scene)
  return t=>{skyline(t);mail(t);car(t);spin(t)}
}
