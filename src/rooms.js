// The Meridian, Five Lanterns and Eclipse share a common set of hand-built
// furnishings. Coordinates in furnishings are local so the decorator can
// face either wall. The same transform places their game-space footprints.
const TAU = Math.PI * 2, PI = Math.PI, R = PI/2
const pair = [-1,1]
const brass=0xce924b, trim=0xffd89e, ebony=0x161224, coal=0x27243b
const china=0xf7edde,steel=0x9fb3bd, iron=0x364352, black=0x0c0e18
const red=0xea3433, pink=0xff3470, amber=0xffad4f, ice=0x7cf5ff
const leaves=[0x0e4646,0x128865,0x5eaa69,0x86ce85,0x235748]
const bottles=[0x67c6be,0x228576,0x5795b6,0xc66431,0xe2a878,0x904137,0x343e70]
function range(n,paint){for(let i=0;i<n;i++)paint(i)}
function furnish(scene,id){
 let seed=7+id
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const pick=a=>a[Math.floor(rand()*a.length)]
 let X=0,Z=0,A=0,U=1,V=0
 const place=(x,z,yaw,fn)=>{
  const px=X,pz=Z,pa=A,pu=U,pv=V
  X+=x*U+z*V; Z+=z*U-x*V; A+=yaw;U=Math.cos(A);V=Math.sin(A)
  fn()
  X=px;Z=pz;A=pa;U=pu;V=pv
 }
 const wx=(x,z)=>X+x*U+z*V
 const wz=(x,z)=>Z+z*U-x*V

 const hue=(c,e=0)=> e?scene.neon(c,e):c===steel||c===brass?scene.metal(c):c
 const B=(x,y,z,w,h,d,c,e=0,a=0,rx=0,rz=0)=>scene.box(wx(x,z),y,wz(x,z),w,h,d,hue(c,e),A+a,rx,rz)
 const C=(x,y,z,r,h,c,e=0,n=8,t=r,rx=0,rz=0)=>scene.cyl(wx(x,z),y,wz(x,z),r,h,hue(c,e),Math.max(r,t)<.078?Math.min(6,n):n,t,A,rx,rz)
 const O=(x,y,z,r,h,d,c,e=0,a=0,rx=0,rz=0)=>{
   scene.ball(wx(x,z),y,wz(x,z),r,h,d,hue(c,e),A+a)
   if(rx||rz){
    // The builder stores Euler transforms on every solid, including spheres.
    const o=scene.parts[scene.parts.length-1];o.rx=rx;o.rz=rz
   }
 }
 const rod=(x,y,z,u,v,w,r,c,e=0,n=6)=>scene.rod(wx(x,z),y,wz(x,z),wx(u,w),v,wz(u,w),r,hue(c,e),n)
 const L=(x,y,z,c,r=5,intensity=1)=>scene.light(wx(x,z),y,wz(x,z),c,r,intensity)
 const G=(x,y,z,c,size=2,opacity=.55)=>scene.glow(wx(x,z),y,wz(x,z),c,size,opacity)
 const S=(text,x,y,z,w,h,c,bg=null,yaw=0,pitch=0)=>scene.sign(text,wx(x,z),y,wz(x,z),w,h,c,bg,A+yaw,pitch)
 const F=(x,z,w,d,c,wet=0,pattern=0,y=0)=>scene.floor(wx(x,z),wz(x,z),Math.abs(w*U)+Math.abs(d*V),Math.abs(d*U)+Math.abs(w*V),c,wet,pattern,y)
 const shade=(x,z,rx,rz,opacity=.56,y=.023)=>scene.shadow(wx(x,z),wz(x,z),rx,rz,opacity,y,A)
 function block(x,z,w,d,cast=true){
   scene.block(wx(x,z),wz(x,z),Math.abs(w*U)+Math.abs(d*V),Math.abs(d*U)+Math.abs(w*V))
   if(cast)shade(x,z,w*.8,d*.85,.8,.037)
 }
 function outline(x,y,z,w,d,t,c,e=0,h=.012) {
  for(const s of pair) {
   B(x+s*(w-t)*.5,y,z,t,h,d,c,e)
   B(x,y,z+s*(d-t)*.5,w-2*t,h,t,c,e)
  }
 }
 function ring(x,y,z,r,t,c,e=0,n=32,h=.012,start=0,end=TAU) {
   let step=(end-start)/n
   for(let i=0;i<n;i++){
    let a=(i+.5)*step+start
    B(x+r*Math.sin(a),y,z+r*Math.cos(a),2*(r+t*.5)*Math.tan(step*.5),h,t,c,e,a)
   }
 }


 function bottle(x,y,z,size=1,c=pick(bottles)){
  scene.fragile('glass',()=>{
    const t=.22*size
    C(x,y+t*.42,z,.046*size,t*.84,c)
    C(x,y+t,z,.023*size,t*.38,c)
    C(x,y+t*1.19,z,.024*size,.021*size,rand()>.6?brass:china)
    C(x,y+t*.45,z,.047*size,t*.28,pick([china,brass,ebony]))
  })
 }
 function glass(x,y,z,liquid=amber){
  scene.fragile('glass',()=>{
    C(x,y+.057,z,.045,.117,steel)
    C(x,y+.116,z,.037,.004,liquid,.684)
  })
 }
 function candle(x,y,z){
  scene.fragile('china',()=>{
    C(x,y+.05,z,.064,.1,brass)
    C(x,y+.115,z,.05,.045,trim,2)
    C(x,y+.157,z,.014,.055,amber,3)
  })
 }
 function lamp(x,y,z){
  scene.fragile('glass',()=>{
    C(x,y+.024,z,.18,.048,brass)
    C(x,y+.22,z,.038,.39,brass)
    C(x,y+.42,z,.23,.33,trim,1.2,12)
    C(x,y+.58,z,.235,.022,brass,0,12)
    C(x,y+.594,z,.2,.012,china,2,12)
  })
 }
 function plant(x,z,r=.36,h=.95,pot=ebony,floor=0){
  C(x,floor+h*.24,z,r*.73,h*.48,pot,0,10)
  C(x,floor+h*.47,z,r*.77,.055,brass,0,10)
  C(x,floor+h*.5,z,r*.66,.03,0x351c2b,0,10)
  range(15,i=>{
   let a=i*2.399,b=h*(.58+i*.032)
   let d=r*(.87-.035*i)
   C(x+Math.sin(a)*d*.38,floor+b*.70,z+Math.cos(a)*d*.38,.017,b*.56,leaves[0])
   O(x+Math.sin(a)*d*.78,floor+b*.908,z+Math.cos(a)*d*.78,r*.256,.049,(d+.241*h)*.575,pick(leaves),0,a,-.073-i*.042)
  })
 }

 function couch(x,z,w,color=0x6f163c,base=ebony,n=3){
   place(x,z,0,()=>{
    B(0,.24,0,w,.34,1,base)
    B(0,.17,.51,w,.042,.02,brass)
    B(0,.66,-.38,w,.66,.26,color)
    for(const i of pair)B(i*(w-.22)*.5,.54,0,.22,.49,1.06,color)
    const dw=(w-.42)/n
    for(let i=0;i<n;i++){
      let u=dw*(i-(n-1)*.5)
      B(u,.442,.1,dw-.018,.178,.8,color)
      O(u,.517,.118,(dw-.013)*.5,.076,.381,color)
      B(u,.74,-.24,dw-.03,.53,.17,color,0,0,-.18)
      B(u,.99,-.211,dw-.05,.025,.077,brass)
      O(u,.743,-.215,dw*.469,.243,.114,color,0,0,-.179)
      for(const j of pair)C(u+j*.13,.78,-.14,.025,.028,brass,0,6,.024,R)
    }
   })
 }
 function drinks(x,z,club=false){
    C(x,.09,z,.31,.09,brass)
    C(x,.35,z,.08,.55,brass)
    C(x,.61,z,.59,.09,brass,0,16)
    C(x,.66,z,.56,.025,club?black:0x856355,0,16)
    bottle(x+.19,.68,z-.19,1.32)
    glass(x-.21,.68,z+.15)
    glass(x+.3,.68,z+.21)
    if(!club)candle(x-.32,.68,z-.18)
    else C(x,.585,z,.595,.037,0xff477d,1.9,18)
    B(x+.05,.695,z+.31,.18,.018,.115,china,0,.41)
 }
 function stool(x,z,c=0x891930){
    C(x,.06,z,.254,.09,black,0,10)
    C(x,.41,z,.059,.71,brass)
    C(x,.73,z,.278,.105,c,0,12)
    C(x,.68,z,.28,.034,brass,0,12)
 }
 // A double-height display of drinks, a separate service rail, taps and till.
 function liquorWall(x,z,w,c,light){
   B(x,1.38,z,w,2.76,.44,ebony)
   B(x,1.75,z+.225,w-.13,1.74,.03,c,1)
   for(const s of pair)B(x+s*(w-.1)*.5,1.48,z+.22,.11,2.55,.37,brass)
   for(let i=0;i<3;i++){
     const h=1.01+i*.56
     B(x,h,z+.32,w,.049,.41,brass)
     B(x,h+.04,z+.48,w,.034,.04,light,1.7)
     if(i<2){
       let n=Math.floor(w*3.4)
       range(n,j=>bottle(x-w*.5+.23+j*(w-.46)/(n-1),h+.036,z+.34,1.24+rand()*.46))
     }
   }
   L(x,1.6,z+.55,light,4.5,1.1)
 }
 function counter(x,z,w,c,light,till=true){
   B(x,.55,z,w,1.08,1.01,c)
   B(x,1.086,z,w+.15,.088,1.24,black)
   B(x,1.142,z,w+.12,.03,1.2,0x54343c)
   B(x,.99,z+.56,w,.034,.041,light,2.1)
   B(x,.08,z+.51,w,.065,.06,brass)
   let n=Math.ceil(w/.23)
   range(n+1,i=>B(x-w*.49+i*w*.98/n,.53,z+.52,.03,.82,.04,brass))
   rod(x-w*.45,.27,z+.66,x+w*.45,.27,z+.66,.028,brass)
   for(const s of pair)rod(x+s*w*.45,.27,z+.66,x+s*w*.45,.27,z+.5,.028,brass)
   let k=x-w*.35
   if(till){
     B(k,1.21,z,.43,.11,.32,ebony)
     B(k,1.41,z-.06,.41,.31,.056,iron,0,0,.27)
     B(k,1.41,z-.024,.37,.25,.02,0x3da7ad,.98,0,.27)
     B(k,1.26,z+.15,.29,.03,.13,steel)
   }
   L(x,.58,z+.68,light,Math.min(5.362,w*.86),1)
 }
 function cocktailBar(x,z,w,c,light){
   scene.fragile('counter',()=>{
     place(x,z,0,()=>{
      counter(0,0,w,c,light)
      for(let i=0;i<4;i++){
       let p=(i-1.5)*w*.224
       stool(p,.96,c)
       glass(p-.1,1.16,.28,light)
       if(i===0||i===2)candle(p+.18,1.16,.37)
       if(i>0)bottle(p+.22,1.16,-.18,1.37)
      }
      for(const s of pair){
       rod(.09+s*.083,1.16,-.34,.09+s*.083,1.63,-.34,.039,brass)
       rod(.09+s*.083,1.55,-.34,.09+s*.083,1.55,-.49,.038,brass)
      }
      // Coasters, a receipt, straws and a tray left during service.
      C(w*.366,1.167,.093,.194,.022,steel,0,12)
      for(let i=0;i<3;i++)glass(w*.366+.102*Math.sin(i*TAU/3),1.182,.09+.106*Math.cos(i*TAU/3),ice)
      B(-w*.246,1.171,.051,.196,.016,.307,china,0,.283)
      B(-w*.245,1.183,.044,.12,.011,.026,iron,0,.283)
      B(w*.209,1.177,.228,.382,.025,.205,black,0,-.417)
      for(let i=0;i<3;i++)glass(w*.209+(i-1)*.115,1.193,.227+(i-1)*.056,light)
      for(let i=0;i<3;i++){
        let a=TAU*i/3
        rod(-w*.216,1.164,-.216,-w*.216+.076*Math.sin(a),1.462,-.216+.076*Math.cos(a),.01,light)
      }
      C(-w*.216,1.241,-.216,.063,.158,steel)
      block(0,.29,w,1.62)
     })
   })
 }
 function lantern(x,z,h){
    C(x,h,z,.36,.52,0xff3317,1.45,12)
    for(const s of pair)C(x,h+s*.34,z,.238,.18,red,1.18,12,.35,s===1?PI:0)
    range(7,i=>C(x,h-.24+.08*i,z,.366,.015,0x9b2615,.45,12))
    for(const s of pair)C(x,h+s*.45,z,.198,.072,brass)
    rod(x,h-.45,z,x,h-.73,z,.033,0xe72c14)
    rod(x,h+.44,z,x,h+1.24,z,.021,brass)
    G(x,h,z,0xff3409,2.25,.6)
 }
 function column(x,z,c,light,h=1.44,w=.87,solid=true){
    B(x,h*.5,z,w,h,w,c)
    B(x,h-.1,z,w+.09,.12,w+.09,brass)
    B(x,h,z,w+.1,.048,w+.1,light,1.5)
    B(x,h+.065,z,w,.08,w,c)
    B(x,.16,z,w+.08,.2,w+.08,brass)
    for(const i of pair)for(const j of pair)
      B(x+i*(w-.06)/2,h*.53,z+j*(w-.06)/2,.077,h*.68,.077,brass)
    if(solid)block(x,z,w,w)
 }
 function divider(x,z,w,c,light,h=1.06){
    B(x,h*.5,z,w,h,.38,c)
    B(x,h,z,w+.04,.074,.42,brass)
    B(x,h+.048,z,w,.033,.35,light,1.15)
    let n=Math.floor(w/.43)
    range(n,i=>B(x+(i-(n-1)*.5)*.43,h*.55,z+.202,.043,h*.74,.036,brass))
    block(x,z,w,.45)
 }
 function shell(w,d,color,panel,light,unit=3.5){
    scene.bounds(w,d)
    // Elevator vestibule framing the southern cutaway.
    const front=id===1?0x532523:id===3?0x373046:0x161324
    F(0,d*.5+2.38,w+4,4,front,.631,2,-.156)
    for(const i of pair){
      B(i*(w*.28+1.09),.342,d*.5+1.991,w*.44,1.192,2.736,color)
      B(i*(w*.28+1.09),.936,d*.5+1.991,w*.44,.031,2.729,front)
      B(i*(w*.28+1.09),.954,d*.5+1.269,w*.44,.033,.063,brass)
      B(i*(w*.28+1.09),.955,d*.5+1.426,w*.44,.036,.044,light,1.029)
      B(i*(w*.28+1.09),.954,d*.5+2.925,w*.44,.033,.063,brass)
      B(i*(w*.06+.965),.421,d*.5+1.991,.236,1.348,2.863,brass)
      B(i*(w*.06+.965),1.111,d*.5+1.991,.138,.051,2.661,light,1.041)
      for(let j=0;j<4;j++){
        B(i*(w*.06+1.831+.881*j),.961,d*.5+2.188,.532,.027,.532,brass,0,PI/4)
        B(i*(w*.06+1.831+.881*j),.978,d*.5+2.188,.464,.021,.464,color,0,PI/4)
      }
    }
    F(0,d*.5+2.223,3.511,2.68,color,0,0,-.131)
    for(let i=0;i<8;i++)B(0,-.111,d*.5+1.141+i*.294,3.43,.023,.037,brass)
    // Opaque bands along the lower cutaway and the unplayable city beyond.
    F(0,0,w+22,d+25,0x090b19,0,3,-.17)
    B(0,.29,d/2+.38,w+2,.62,.76,color)
    B(0,.61,d/2+.38,w+2,.045,.78,color)
    B(0,.64,d/2+.38,w+2,.05,.086,light,1.397)
    for(const s of pair)place(s*(w*.5+.28),0,-s*R,()=>{
      B(0,1.64,0,d+1,3.3,.56,color)
      B(0,3.267,0,d,.104,.6,color)
      B(0,3.342,0,d,.035,.088,light,1.74)
      let n=Math.ceil(d/unit),t=d/n
      range(n,i=>{
        let a=(i-(n-1)/2)*t
        B(a,1.77,.31,t-.18,2.5,.07,panel)
        B(a,2.92,.36,t-.24,.044,.033,light,1.5)
        B(a,1.63,.38,.058,2.65,.077,brass)
        B(a+t*.5,1.66,.31,.155,3.21,.29,color)
        B(a+t*.5,1.67,.46,.042,3.2,.035,brass)
        if(!(i%3))L(a,.8,1,light,4,.65)
      })
    })
    B(0,1.83,-d*.5-.22,w+1.35,3.68,.45,color)
    for(const s of pair) {
      B(s*(w+3.44)/2,1.7,-d*.5+.02,w*.5-2,3.22,.05,panel)
      B(s*(w+3.44)/2,3.24,-d*.5+.06,w*.5-2,.064,.035,light,1.65)
      B(s*1.58,1.72,-d*.5+.13,.22,3.44,.37,brass)
      B(s*1.5,1.62,-d*.5+.34,.038,3.22,.032,light,1.8)
      B(s*.69,1.5,-d*.5+.03,1.35,3,.07,iron)
      B(s*.14,1.47,-d*.5+.11,.073,.84,.12,brass)
      L(s*1.6,1.35,-d*.5+.68,light,4,1.17)
    }
    S("EXIT",0,3.26,-d*.5+.06,1.28,.4,0xe4fff4,0x11674c)
 }
 return {B,C,F,G,L,O,S,rod,ring,place,block,outline,shade,rand,pick,plant,bottle,glass,
  lamp,candle,couch,drinks,column,stool,liquorWall,counter,cocktailBar,lantern,divider,shell}
}


function fiveLanterns(b,p){
 const {B,C,F,G,L,O,S,rod,ring,place,block,outline,shade,rand,pick,plant,bottle,glass,
  lamp,candle,couch,drinks,column,stool,liquorWall,counter,cocktailBar,lantern,divider,shell}=p
 const jade=0x164445, rose=0x731125, lacquer=0x9f192a, oak=0x663027
 const peach=0xffb17f,cellar=0x1b1a2d

 function plate(x,y,z,r=.152,hot=false){
  C(x,y+.014,z,r*.81,.023,china,0,10,r)
  C(x,y+.027,z,r*.85,.009,0xc6d4da,0,10)
  if(hot)for(let i=0;i<3;i++){
    let a=TAU*i/3
    O(x+Math.sin(a)*r*.41,y+.051,z+Math.cos(a)*r*.41,r*.32,.046,r*.28,pick([0xe39349,0xd87845,0xe6ac62,0xffdd92]),0,a)
  }
 }
 function placeSetting(x,y,z){
  plate(x,y,z,.14)
  C(x-.172,y+.056,z-.114,.049,.107,china)
  C(x-.172,y+.111,z-.114,.036,.006,oak)
  for(let u of [.188,.216])B(x+u,y+.025,z,.016,.014,.269,0xca9156,0,.09)
 }
 function familyTable(x,z,n=5){
  b.fragile('wood',()=>{
    // Lacquered turntable, dim sum baskets, tea and individual settings.
    C(x,.11,z,.65,.18,ebony,0,12)
    C(x,.43,z,.26,.62,oak,0,12)
    C(x,.778,z,1.059,.096,brass,0,24)
    C(x,.836,z,1.04,.034,rose,0,24)
    C(x,.892,z,.59,.061,lacquer,0,20)
    C(x,.933,z,.54,.019,brass,0,20)
    range(n,i=>place(x,z,TAU*(i+.1)/n,()=>{
      B(0,.48,1.28,.477,.14,.486,oak)
      B(0,.579,1.28,.455,.06,.44,lacquer)
      for(const d of pair)for(const s of pair)B(.184*d,.236,1.28+.18*s,.052,.47,.052,oak)
      B(0,.808,1.49,.445,.28,.061,oak)
      B(0,1.01,1.49,.58,.104,.073,brass)
      placeSetting(0,.854,.81)
    }))
    block(x,z,2.44,2.44)
    for(let i=0;i<3;i++) {
     let a=TAU*i/3
     plate(x+.329*Math.sin(a),.946,z+.329*Math.cos(a),.189,true)
    }
    candle(x,.953,z)
    L(x,1.28,z,peach,3.6,.8)
  })
 }
 function stove(x,z,n){
  B(x,.956,z,1.33,.075,1.09,iron)
  for(const s of pair){
    let px=x+s*.315
    C(px,1.011,z,.28,.04,black,0,10)
    C(px,1.047,z,.193,.06,0x2ba8ff,.85)
    for(const d of pair)B(px+d*.219,1.042,z,.052,.097,.443,steel)
    if((s===1||n!==2)&&n!==0){
      // Stockpot with side handles, nested lid or visible broth.
      C(px,1.228,z,.239,.29,steel,0,12,.257)
      C(px,1.376,z,.27,.03,china,0,12)
      C(px,1.397,z,.236,.009,n===1?0xd79526:iron,0,12)
      for(const d of pair)B(px,1.271,z+d*.274,.177,.038,.069,iron)
      if(n===1)range(5,i=>O(px+rand()*.23-.11,1.411,z+rand()*.21-.1,.047,.02,.028,pick(leaves)))
      else{
       C(px,1.419,z,.26,.074,steel,0,12,.156)
       C(px,1.48,z,.054,.046,iron)
      }
    }else{
      C(px,1.134,z,.112,.124,steel,0,12,.274)
      C(px,1.2,z,.26,.017,black,0,12)
      rod(px,1.17,z+.204,px+.08,1.281,z+.602,.027,iron)
      if(s===-1){
        O(px,1.224,z,.125,.027,.112,china)
        O(px,1.251,z,.061,.03,.06,amber)
      }
    }
    let u=px-.12
    C(u,.759,z+.632,.052,.05,black,0,8,.052,R)
    C(u+.18,.759,z+.632,.052,.05,black,0,8,.052,R)
  }
  B(x,.405,z+.622,1.19,.476,.034,black)
  B(x,.438,z+.644,1.079,.301,.024,0x6e3425,.37)
  rod(x-.478,.625,z+.71,x+.478,.625,z+.71,.028,steel)
 }
 function sink(x,z){
  B(x,.933,z,1.196,.09,.834,steel)
  B(x,.982,z,1.091,.016,.734,iron)
  B(x,.991,z,1.01,.01,.686,0x232a36)
  C(x,1.01,z,.081,.015,steel)
  rod(x,.931,z-.449,x,1.496,z-.449,.039,steel)
  rod(x,1.496,z-.449,x,1.496,z-.047,.039,steel)
  rod(x,1.496,z-.047,x,1.376,z-.047,.039,steel)
  for(const s of pair)C(x+s*.146,.984,z-.449,.039,.128,s===1?0x409bcd:0xe94740)
 }
 function produce(x,y,z,n=0){
  B(x,y+.051,z,.69,.095,.57,oak)
  outline(x,y+.117,z,.69,.57,.045,0xb1713f,0,.134)
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   O(x+(i-1.44)*.146,y+.182+rand()*.029,z+(j-1)*.137,.074,.079,.079,
     pick(n===1?[0xbeec62,0x549943,0x4cac54]:n===2?[0xf1a12c,0xffce55,0xfcaa27]:[0xe62513,0xd95125,0xb80913]))
  }
 }
 function chopping(x,z){
  B(x,.966,z,.891,.062,.6,0xc49463)
  for(let i=0;i<4;i++){
   C(x-.19,1.02,z-.16+.062*i,.069,.052,0xff7a15,0,7,.061,R)
   O(x+.143,1.043,z-.143+.084*i,.129,.066,.049,pick(leaves),0,.13)
  }
  B(x+.26,1.029,z+.197,.243,.025,.099,steel,0,.22)
  B(x+.446,1.029,z+.157,.144,.032,.048,black,0,.22)
 }
 function prep(x,z,w){
  B(x,.332,z,w-.06,.07,1.13,iron)
  for(const s of pair)for(const j of pair)B(x+s*(w-.22)/2,.49,z+j*.482,.069,.92,.069,steel)
  B(x,.858,z,w,.153,1.18,steel)
  B(x,.923,z,w+.04,.026,1.232,0xc4d2d4)
  block(x,z,w,1.19)
 }
 function stack(x,y,z,count=5){
  b.fragile('china',()=>range(count,i=>C(x,y+i*.029+.028,z,.161,.028,china,0,10,.198)))
 }
 function chefLine(z,s){
  place(s*9.21,z,-s*R,()=>{
    B(0,.457,0,15.5,.91,1.233,steel)
    B(0,.93,0,15.5,.024,1.22,iron)
    block(0,0,15.5,1.23)
    B(0,1.63,-.575,15.5,1.684,.047,0x658a86)
    for(let i=0;i<5;i++)B(0,1.059+i*.348,-.533,15.45,.025,.027,0x344f4e)
    B(0,2.289,-.406,15.5,.074,.304,iron)
    B(0,2.255,-.254,15.5,.032,.043,ice,1.6)
    for(const side of pair){
      let x=side*5.7
      sink(x,0)
      stack(x-1.07,.957,.154,7)
      stack(x-1.06,.957,-.267,4)
      bottle(x+.794,.958,-.25,1.62,0x81bfe3)
      for(const d of pair) {
        B(x+d*.775,.4,.616,1.48,.749,.018,iron)
        B(x+d*.34,.698,.641,.38,.047,.053,steel)
      }
      L(x,1.77,0,ice,5.35,.95)
    }
    if(s<0){
      B(0,2.69,-.104,7.55,.396,.98,iron)
      B(0,2.865,-.01,7.4,.03,.815,steel)
      range(32,i=>B((i-15.5)*.22,2.886,0,.103,.026,.64,iron))
      range(5,i=>stove((i-2)*1.435,0,i%3))
      L(0,1.8,.78,0x659dff,5,1.3)
    } else {
      // Insulated refrigerator doors with inspection lights.
      for(let i=-2;i<=2;i++){
        let px=i*1.473
        B(px,1.117,0,1.428,2.234,1.247,iron)
        B(px,1.136,.647,1.353,1.902,.054,steel)
        B(px,2.029,.7,.321,.044,.013,ice,1.65)
        B(px+.511,1.237,.737,.055,.787,.064,iron)
        B(px,2.272,0,1.397,.079,1.197,steel)
      }
      L(0,2,.965,0x8cffd8,5.2,.97)
    }
  })
 }


 shell(20,50,cellar,rose,red)
 function takeout(x,y,z){
   B(x,y+.18,z,.315,.36,.212,0xc79a68)
   B(x,y+.362,z,.332,.04,.235,0xd5ac73)
   B(x,y+.202,z+.111,.184,.102,.018,red)
   B(x,y+.392,z,.13,.013,.235,china)
   B(x,y+.341,z+.119,.131,.126,.016,china)
   for(const t of pair){
    B(x+t*.096,y+.438,z,.014,.113,.017,oak)
    B(x+t*.096,y+.438,z+.043,.014,.113,.017,oak)
   }
   B(x,y+.495,z,.204,.026,.021,oak)
   B(x,y+.495,z+.043,.204,.026,.021,oak)
 }
 function paper(x,y,z,a=0){
   B(x,y+.009,z,.173,.013,.249,china,0,a)
   B(x,y+.019,z,.137,.009,.044,iron,0,a)
 }
 // Screen panels along the lacquered dining room walls and carved gilded frame.
 for(const s of pair){
   place(s*9.734,16.58,-s*R,()=>{
    B(0,2.503,0,16.531,.042,.041,brass)
    B(0,2.616,0,16.531,.025,.044,brass)
    for(let i=-7;i<=7;i++){
      B(i*1.094,2.019,.043,.053,.849,.041,brass,0,0,0,.786)
      B(i*1.094,2.019,.048,.051,.849,.041,brass,0,0,0,-.786)
    }
   })
   // Dark teal porcelain on the service walls.
   place(s*9.716,-.512,-s*R,()=>{
    B(0,1.617,0,16.497,3.215,.083,jade)
    B(0,3.108,.055,16.581,.061,.071,ice,.85)
    range(40,j=>B((j-19.5)*.409,2.589,.059,.022,.946,.021,steel))
   })
 }
 paper(1.251,.014,9.017,-.535)
 // Front of house. A gold-lined runner threads between the dining tables.
 F(0,16.5,20,17,0x684336,.28,4)
 F(0,16.5,3.22,16.86,0x802430,.12,0,.008)
 for(const s of pair){
  for(const t of [1.39,1.52])B(s*t,.014,16.51,t===1.39?.032:.069,.01,16.8,brass)
  range(12,i=>B(s*1.24,.017,9.062+i*1.367,.194,.009,.194,brass,0,PI/4))
  for(let z of [11,16,21]){
   lantern(s*9.18,z,2.56)
   L(s*8.41,1.78,z,0xff2914,4.45,.727)
  }
 }
 for(const size of [1.018,.91])ring(0,.019,21.113,size,.043,brass,0,24)
 for(let i=0;i<5;i++)place(0,21.113,TAU*i/5,()=>{
   C(0,.025,.476,.173,.012,brass,0,6)
   B(0,.026,.217,.072,.013,.26,brass)
 })
 L(0,1.92,22.156,0x719dfc,6.2,.959)
 S("FIVE LANTERNS",0,.026,19.119,2.36,.362,0xffd284,null,0,-R)
 S("TEA  /  SUPPER",0,.027,19.472,1.61,.184,0xd2a673,null,0,-R)
 for(const z of [21.36,16.41,11.52]){
  place(-8.28,z,R,()=>{
    B(0,.31,-.899,4.121,.617,.53,ebony)
    couch(0,-.491,3.821,0xb42638,ebony,4)
    B(0,.4,.564,1.763,.751,.47,oak)
    B(0,.812,.564,2.38,.104,.798,ebony)
    B(0,.87,.564,2.31,.024,.758,0x96322b)
    for(const s of pair)place(s*.666,.546,PI,()=>placeSetting(0,.889,0))
    candle(0,.89,.43)
    bottle(.209,.886,.747)
    paper(.292,.887,.375,.18)
    block(0,-.055,3.618,2.022)
  })
 }
 for(const z of [10.2,23.13]){
   b.fragile('plant',()=>{
     plant(8.3,z,.615,1.49)
     block(8.3,z,.876,.876)
   })
 }
 place(8.06,16.52,-R,()=>{
   liquorWall(0,-1.571,6.86,0x204757,0x3facf0)
   cocktailBar(0,0,7.98,lacquer,red)
 })
 familyTable(-3.71,18.592)
 familyTable(3.57,15.323)
 familyTable(-3.703,11.901)
 // A tray upset in the rush to the door.
 place(5.824,18.175,-.446,()=>{
   B(0,.034,0,.626,.066,.442,ebony)
   outline(0,.079,0,.629,.446,.023,brass)
   C(-.288,.064,.424,.049,.263,0x224852,0,8,.046,R)
   C(-.288,.063,.611,.026,.117,0x224852,0,7,.026,R)
   plate(.433,.017,.204,.158,true)
   paper(.07,.017,-.371,-.426)
   paper(.208,.018,-.528,.731)
   for(let i=0;i<7;i++){
    B(-.811+rand()*.574,.042,rand()*.728-.12,.071,.026,.112,china,0,rand()*PI,0,rand()*.461)
   }
 })
 // The pass, with twin kitchen entrances.
 for(const s of pair) {
   divider(7.567*s,8,4.866,rose,red)
   column(s*5.42,8,lacquer,amber,1.337,.724,false)
   lantern(s*5.42,8,2.334)
   L(s*4.78,1.55,8.217,0xff8147,4.86,1)
 }
 b.fragile('counter',()=>{
   counter(0,8,4.555,rose,red,false)
   block(0,8,4.555,1.064)
   takeout(-.602,1.166,7.592)
   takeout(.139,1.165,7.557)
   for(const s of pair){
     stack(s*1.826,1.163,8)
     C(s*.98,1.23,8,.272,.148,0xbb7e41,0,16)
     plate(s*.98,1.301,8,.21,true)
   }
   S("KITCHEN",0,1.162,8.16,1.06,.274,trim,null,0,-R)
 })
 // Back of house. Narrow grout lines rather than hundreds of individual tiles.
 F(0,-.52,20,17.04,0x638386,.49,3)
 range(26,i=>B((i-12.5)*.778,.005,-.5,.021,.008,16.93,iron))
 range(22,i=>B(0,.005,(i-10.5)*.786-.5,20,.008,.02,iron))
 for(const s of pair){
   chefLine(-.51,s)
   for(const k of pair){
     let z=k*3.94-.49
     place(s*3.534,z,s*R,()=>{
       b.fragile('counter',()=>{
         prep(0,0,4.46)
         // Keep the loose packaging and trays attached to their worktops.
         place(0,0,-s*R,()=>{
           if(s<0){
             takeout(.22,.941,.492)
             takeout(.332,.941,.82)
           }else{
             B(-.123,1.027,-.748,.629,.161,.311,0x853d23)
             range(4,i=>O(-.308+i*.116,1.104,-.768,.059,.056,.146,0xe9cf8a))
           }
         })
         produce(-1.542,.94,-.049,s+k+2===4?0:s===1?2:1)
         produce(-1.492,.377,.048,1)
         chopping(-.41,0)
         stack(1.736,.94,.179,7)
         stack(1.799,.94,-.264,3)
         plate(1.204,.938,0,.197,true)
         range(3,i=>bottle(.28+i*.189,.949,-.327,1.23))
         if(s===k){
           for(const j of pair)rod(j*2,.93,-.455,j*2,2.06,-.455,.038,steel)
           rod(-2,2.057,-.455,2,2.057,-.455,.036,steel)
           for(let i=-2;i<=2;i++){
             let x=i*.74,y=1.569+(.074*(i%2))
             rod(x,y,-.455,x,2.084,-.455,.021,iron)
             C(x,y,-.462,.2,.094,steel,0,12,.196,R)
             C(x,y,-.402,.174,.029,iron,0,12,.174,R)
           }
         }
         L(0,2.34,.45,k===s?0xe6ebd2:0x98edf4,5.9,1.01)
       })
     })
   }
   divider(s*5.911,-9,8.13,iron,ice)
   L(s*2.154,1.39,-8.602,ice,4,.73)
 }
 // Strainer trough, non-slip service mats and an interrupted prep station.
 for(const s of pair){
   for(let z of [-4.64,3.772]){
     F(s*7.672,z,1.428,3.274,0x27313c,.046,0,.017)
     range(27,j=>B(s*7.67,.026,z+(j-13)*.111,1.337,.012,.042,0x131c27))
   }
   B(s*1.867,.022,-.386,2.875,.023,.385,steel)
   range(32,j=>B(s*1.867+(j-15.5)*.087,.039,-.38,.05,.014,.276,black))
   B(s*1.867,.049,-.377,2.869,.011,.033,steel)
   b.puddle(s*6.073,5.568,.723,1.078,.016,-.46)
   b.puddle(s*6.95,-6.877,.891,.471,.016,.37)
 }
 // Traces of a spill by the produce bins. Loose objects stay low and passable.
 for(const [x,z,s] of [[5.166,3.784,-1],[-5.556,-5.276,-1]]){
   place(x,z,s*.726,()=>{
    B(0,.077,0,.661,.129,.498,oak)
    for(const j of pair){
     B(j*.32,.192,0,.02,.221,.528,0xba733d)
     for(let i=0;i<2;i++)B(0,.131+.139*i,j*.247,.646,.07,.039,0xb98247)
    }
    range(11,i=>{
      const dx=rand()*1.948-.721,dz=.092+rand()*1.121
      if(dz<.32&&Math.abs(dx)<.3)return
      O(dx,.093,dz,.089,.098,.092,pick([0xee5220,0xfe9f19,0x72af3e]))
      O(dx,.011,dz,.104,.011,.109,0x253032)
      O(dx+.021,.184,dz,.037,.015,.016,pick(leaves))
    })
    paper(.40,.021,-.263,.41)
   })
 }
 // Private dining room. Lily pools and scalloped lantern pendants.
 F(0,-17,20,16,0x315259,.42,2)
 outline(0,.009,-16.948,19.318,15.022,.095,brass)
 outline(0,.011,-16.948,18.908,14.719,.037,brass)
 for(const s of pair){
   place(s*8.335,-14.698,s*R,()=>{
     B(0,.172,0,7.7,.341,2.318,ebony)
     outline(0,.36,0,7.72,2.339,.145,brass,0,.066)
     B(0,.371,0,7.372,.042,1.964,0x0a506c,.483)
     for(let i=0;i<10;i++){
       let x=rand()*6.9-3.46,z=rand()*1.275-.637
       C(x,.415,z,.172+rand()*.146,.035,pick(leaves),0,9)
       if(i%3===0){
         O(x,.528,z,.056,.058,.053,amber,.88)
         for(let j=0;j<6;j++){
          let a=j*PI/3
          O(x+Math.sin(a)*.099,.492,z+Math.cos(a)*.099,.055,.047,.13,pink,.746,a,-.23)
         }
       }
     }
     for(const t of pair){
      plant(t*3.297,0,.472,1.24,ebony,.358)
      let x=t*.658
      ring(x,.399,-.246,.241,.014,ice,.539,15,.009)
      ring(x,.398,-.246,.365,.011,ice,.47,16,.006)
      place(x,-.184,t*1.015,()=>{
        O(0,.401,0,.075,.023,.226,0xff8535,.654)
        O(0,.405,.061,.076,.023,.063,china,.72)
        for(const i of pair)O(i*.042,.401,.236,.029,.016,.089,amber,.788,.43*i)
      })
    }
     block(0,0,7.7,2.339)
     L(0,.811,.566,0x38ece6,5.134,1.07)
   })
   familyTable(s*3.57,-13.42,6)
   liquorWall(s*6,-24.57,5.917,0x6a1728,amber)
   for(const t of [4.14,8.543]){
     lantern(s*t,-22.339,2.645)
     L(s*t,1.419,-22.33,0xfb3b27,5,.87)
   }
   column(s*6.113,-19.249,rose,red)
   lantern(s*6.113,-19.249,2.386)
   L(s*6.073,1.86,-19.31,red,5,.73)
   S("FIVE LANTERNS",s*6,2.814,-24.53,4.003,.44,0xffb26a)
 }
 cocktailBar(0,-18.733,7.565,lacquer,amber)
 for(let i=-2;i<=2;i++)lantern(i*1.285,-19.121,2.697)
 L(0,1.584,-19.7,0xff4f38,6,1.03)
 // Explicit floor positions keep dropped gear and opponents in clear aisles.
 for(const a of [
  [-5.82,16.949],[4.63,19.74,'runner'],[.8,12.97],[-2.71,14.3],[4.92,10.84],
  [-6.251,6.32,'runner'],[1.21,5.43],[6.061,2.93],[-6.366,-.33],[.95,-.433,'heavy'],
  [-.873,-5.722,'runner'],[-7.73,-6.734],[5.992,-5.13],
  [5.137,-10.524],[-6.15,-12.238],[.13,-14.204,'ace'],
  [-2.737,-16.292,'runner'],[4.817,-16.45],[1.61,-20.474,'heavy'],[-5.47,-22.835]
 ])b.enemy(...a)
 b.pick(-2.41,22.57,2);b.pick(5.531,12.52,'med');b.pick(-5.617,-2.768,1)
 b.pick(5.949,-7.726,'med');b.pick(-5.341,-17.93,2)
}


function meridian(b,p){
 const {B,C,F,G,L,O,S,rod,ring,place,block,outline,shade,rand,pick,plant,bottle,glass,
  lamp,candle,couch,drinks,column,divider,shell}=p
 const suede=0x174653,linen=0xe3dfd4,copper=0xbb7146,wood=0x552f24,wine=0x882048
 const lapis=0x122b48, slate=0x264269, dusk=0x2e2158, gold=0xffc46e
 function rug(x,z,w,d,c,accent){
  F(x,z,w,d,c,.014,0,.009)
  for(const m of [0,.177])outline(x,.016,z,w-.12-m,d-.12-m,m?.023:.059,accent)
  for(const i of pair)for(const s of pair){
    const px=x+i*(w/2-.467),pz=z+s*(d/2-.467)
    B(px,.021,pz,.324,.012,.324,accent,0,PI/4)
    B(px,.026,pz,.226,.012,.226,c,0,PI/4)
  }
 }
 function reading(x,z,c,wide=1){
   b.fragile('wood',()=>{
     B(x,.218,z,1.712*wide,.387,1.102,wood)
     B(x,.473,z,1.797*wide,.107,1.148,brass)
     B(x,.536,z,1.78*wide,.034,1.118,c)
     for(let i=0;i<3;i++) {
      let y=.59+i*.061
      B(x+.35,y,z,.342,.059,.473,i===1?trim:lapis,0,.081*i)
      B(x+.35,y+.027,z,.314,.035,.434,china,0,.081*i)
     }
     glass(x-.21,.554,z+.31)
     bottle(x-.454,.554,z-.136,1.624)
     candle(x-.554,.554,z+.222)
     block(x,z,1.765*wide,1.136)
   })
 }
 function settee(x,z,w,c=suede){
   couch(x,z,w,c,wood,w<1.8?1:3)
   if(w>2){
    for(const s of pair){
      B(x+s*(w*.5-.56),.797,z+.047,.48,.436,.201,s===1?brass:wine,0,.32*s,-.25,.164*s)
      O(x+s*(w*.5-.56),.801,z+.054,.298,.239,.15,s===1?brass:wine,0,.32*s,-.25,.164*s)
    }
   }
   block(x,z,w,1.037)
 }
 function sconce(x,z,scale=1){
  C(x,1.254,z,.09*scale,.594*scale,brass)
  O(x,1.65,z,.213*scale,.223*scale,.213*scale,trim,2)
  G(x,1.7,z,gold,1.87,.45)
  L(x,1.55,z,gold,4.8,.94)
 }
 function bag(x,y,z,w,c){
   B(x,y+.223,z,w,.447,.448,c)
   B(x,y+.354,z,w+.019,.027,.468,brass)
   for(const s of pair){
     B(x+w*.316*s,y+.229,z,.061,.474,.465,wood)
     B(x+.091*s,y+.181,z+.239,.078,.061,.028,brass)
     B(x+.091*s,y+.478,z,.028,.065,.066,brass)
   }
   B(x,y+.493,z,.221,.034,.042,black)
 }
 function cart(x,z){
  b.fragile('metal',()=>{
    place(x,z,0,()=>{
      for(const s of pair)for(const j of pair)C(s*.593,.12,j*.329,.118,.08,black,0,9,.118,R)
      B(0,.278,0,1.534,.124,.984,brass)
      B(0,.359,0,1.484,.044,.945,wine)
      for(const s of pair){
       for(const j of pair){
         rod(.711*s,.294,.394*j,.711*s,1.602,.394*j,.034,brass)
         rod(.711*s,1.602,.394*j,.461*s,1.873,.394*j,.034,brass)
         rod(.461*s,1.873,.394*j,0,1.968,.394*j,.034,brass)
       }
       rod(s*.711,1.598,.39,s*.711,1.598,-.39,.034,brass)
      }
      rod(0,1.965,-.42,0,1.965,.42,.042,brass)
      O(0,2.036,0,.081,.081,.081,brass)
      bag(-.211,.382,-.192,.803,0x6f2f29)
      bag(.178,.382,.237,.848,suede)
      bag(-.077,.857,.088,.655,0xab683d)
      block(0,0,1.495,.914)
    })
  })
 }
 function books(x,z,w,h=2.749){
   B(x,h*.5,z,w,h,.349,wood)
   B(x,h*.523,z+.186,w-.116,h-.291,.036,ebony)
   for(const i of pair)B(x+i*(w-.078)*.5,h*.5,z+.16,.097,h,.385,wood)
   for(let j=0;j<6;j++){
    let y=.216+(h-.381)*j/5
    B(x,y,z+.119,w,.054,.473,wood)
    B(x,y+.031,z+.347,w,.028,.034,brass)
    if(j===5)continue
    let u=x-w/2+.128,limit=x+w/2-.112
    while(u<limit-.054){
      if(rand()<.087){u+=.17;continue}
      let hd=.195+rand()*.202,d=Math.min(limit-u,.084+rand()*.115)
      let color=pick([wine,suede,0x583a27,0x9f6d49,0x563746,0x5e683c,0x824124,0xc49a6a])
      B(u+d*.5,y+.03+hd*.5,z+.26,d-.006,hd,.159,color)
      if(rand()>.62)B(u+d*.5,y+.049+hd*.722,z+.349,d-.011,.017,.018,brass)
      u+=d
    }
   }
   B(x,h,z,w+.136,.126,.517,wood)
   B(x,h+.076,z,w,.036,.39,copper)
 }
 function escritorio(x,z){
  place(x,z,0,()=>{
   b.fragile('wood',()=>{
     B(0,.814,0,3.548,.163,1.298,wood)
     B(0,.899,0,3.567,.026,1.321,brass)
     B(0,.936,0,3.531,.064,1.307,wood)
     for(const s of pair){
       B(s*1.236,.389,0,.729,.771,1.155,wood)
       for(let i=0;i<3;i++){
        B(s*1.236,.161+.245*i,.573,.59,.213,.063,0x783b25)
        B(s*1.236,.161+.245*i,.62,.173,.042,.043,brass)
       }
     }
     B(0,.985,0,1.602,.026,.885,suede)
     B(.493,1.008,.12,.316,.03,.427,china,0,-.147)
     B(.434,1.032,.152,.018,.018,.269,black,0,.277)
     B(-.13,1.027,.029,.648,.059,.462,iron)
     B(-.13,1.254,-.214,.646,.417,.051,black,0,0,-.212)
     B(-.13,1.264,-.187,.596,.37,.017,0x5095c4,.846,0,-.212)
     B(-.13,1.06,.02,.543,.024,.226,black)
     lamp(-1.312,.971,-.187)
     glass(1.172,.971,.17)
     bottle(1.369,.971,-.216,1.586)
     L(-1.318,1.526,-.175,trim,4.555,.969)
     block(0,0,3.525,1.221)
   })
   place(0,1.106,PI,()=>settee(0,0,1.19,wine))
  })
 }
 function piano(x,z){
   place(x,z,0,()=>{
    for(const u of pair){
      C(u*.811,.448,.657,.092,.871,black,0,8,.121)
      C(u*.811,.103,.657,.103,.094,brass)
      B(u*.989,.939,.591,.157,.376,.679,black)
    }
    C(.283,.443,-1.096,.099,.884,black)
    C(.238,.963,-.886,.824,.481,black,0,24)
    B(0,.974,-.142,2.101,.39,1.456,black)
    B(0,.852,.654,1.975,.137,.503,black)
    B(.403,1.172,-.673,1.314,.092,1.336,0x452212)
    for(let i=0;i<14;i++){
      B(.343+(i-6.5)*.084,1.236,-.597,.026,.026,1.266,brass)
    }
    B(0,1.358,-.464,1.971,.079,1.522,coal,0,0,-.117,.222)
    B(.674,1.346,-.124,.041,.38,.036,brass)
    range(36,i=>{
      let x=(i-17.5)*.048
      B(x,.929,.74,.044,.053,.288,china)
      if(i%7!==2&&i%7!==6&&i<35)B(x+.022,.968,.684,.03,.06,.145,black)
    })
    B(0,1.092,.569,1.834,.039,.043,brass)
    for(const s of pair){
      B(.208*s,1.359,.375,.4,.47,.044,china,0,0,-.42)
      for(let i=0;i<5;i++)B(.203*s,1.242+i*.051,.452-i*.023,.34,.014,.01,0x493641)
    }
    B(0,.562,1.391,1.209,.137,.519,black)
    B(0,.663,1.391,1.211,.113,.523,wine)
    for(const s of pair)B(.461*s,.244,1.391,.079,.477,.418,black)
    block(0,0,2.076,3.056)
   })
 }
 function bed(x,z){
   rug(x,z+.69,6.913,6.947,0x234056,brass)
   B(x,.39,z,4.001,.616,4.354,wood)
   B(x,.186,z,4.062,.077,4.414,brass)
   B(x,1.022,z-2.194,4.423,1.968,.237,suede)
   for(let i=-5;i<=5;i++)B(x+i*.389,1.166,z-2.053,.354,1.613,.118,0x29646c)
   B(x,2.026,z-2.142,4.566,.074,.264,brass)
   B(x,.774,z,3.99,.321,4.171,linen)
   B(x,.995,z+.663,4.038,.276,2.973,0xfff7ee)
   B(x,1.123,z-.636,4.097,.157,.443,0xe7c5a5)
   for(const s of pair){
     B(x+s*1.997,.873,z+.709,.096,.517,2.895,0xd3bda1)
     B(x+s*.879,1.109,z-1.564,1.476,.341,.659,linen,0,-.051*s,-.289)
     O(x+s*.879,1.149,z-1.561,.886,.276,.446,linen,0,-.054*s,-.289)
     B(x+s*.719,1.246,z-1.246,1.165,.234,.54,0xd2c5aa,0,.04*s,-.093)
     O(x+s*.718,1.242,z-1.238,.724,.22,.412,0xffe7d1,0,.043*s,-.093)
     O(x+s*.388,1.344,z-.934,.356,.216,.16,wine,0,.071*s,-.193,.11*s)
     B(x+s*.388,1.341,z-.934,.478,.344,.249,wine,0,.071*s,-.193,.11*s)
     const u=x+s*2.851
     B(u,.517,z-1.537,1.076,1.024,.99,wood)
     B(u,1.064,z-1.537,1.12,.076,1.032,brass)
     lamp(u,1.112,z-1.586)
     L(u,1.612,z-1.326,gold,4.219,.919)
     B(u+.241*s,1.119,z-1.242,.199,.061,.308,lapis,0,.143*s)
     B(u+.241*s,1.15,z-1.242,.16,.019,.243,steel,0,.143*s)
     block(u,z-1.537,1.083,.998)
   }
   B(x,1.176,z+.956,4.126,.091,.965,suede)
   for(const s of pair)B(x,1.225,z+.956+.342*s,4.142,.018,.062,brass)
   for(let i=-7;i<=7;i++){
     B(x+.25*i,1.229,z+.956,.029,.009,.582,0x819683)
     B(x+.25*i,1.139,z+1.848,.013,.011,.511,0xc7b08a)
     B(x+.25*i,1.139,z+.023,.013,.011,.697,0xdabb95)
   }
   for(const s of pair){
    B(x+s*2.036,.907,z+.96,.06,.59,.979,suede)
    for(const j of pair)B(x+s*2.068,.915,z+.96+j*.337,.023,.574,.036,brass)
   }
   block(x,z,4.079,4.402)
   B(x,.295,z+2.676,3.152,.485,.739,wood)
   for(let i=-2;i<3;i++){
     B(x+i*.621,.618,z+2.676,.595,.186,.762,wine)
     O(x+i*.621,.709,z+2.676,.297,.058,.379,wine)
   }
   block(x,z+2.676,3.148,.744)
 }
 function bath(x,z){
   B(x,.293,z,2.177,.59,3.563,linen)
   B(x,.616,z,1.971,.091,3.33,0x74c7d6,.679)
   outline(x,.662,z,2.249,3.653,.182,china,0,.211)
   outline(x,.776,z,2.256,3.666,.028,brass)
   B(x,.791,z+.878,2.224,.056,.623,wood)
   glass(x+.463,.828,z+.92)
   candle(x-.566,.828,z+.826)
   rod(x,.669,z-1.786,x,1.112,z-1.786,.045,brass)
   rod(x,1.112,z-1.786,x,1.112,z-1.265,.045,brass)
   rod(x,1.112,z-1.265,x,.997,z-1.265,.042,brass)
   // Steam bubbles and floating petals interrupt the light reflected on the bath.
   range(67,i=>{
    const dx=(rand()-.5)*1.79,dz=-.967+rand()*.61,d=.023+rand()*.118
    O(x+dx,.67,z+dz,d,.037,d,pick([0xc9f0f8,0xd4f8ff,china]),.786)
   })
   range(11,i=>O(x+(rand()-.5)*1.76,.681,z+rand()*.88-.344,.046,.015,.081,wine,.833,rand()*PI))
   ring(x,.677,z-.08,.275,.017,ice,.831,15,.008)
   F(x,z+2.73,1.88,.996,0xb69e7c,0,0,.019)
   outline(x,.028,z+2.73,1.783,.886,.04,brass)
   for(const s of pair) {
    let u=x+.521*s
    O(u,.055,z+2.747,.109,.057,.264,linen)
    C(u,.099,z+2.653,.101,.153,china,0,9,.112,R)
   }
   block(x,z,2.23,3.65)
 }


 shell(22,54,0x252237,slate,gold,4.2)
 F(0,18.4,22,17.2,0x978e82,.562,2)
 // Concierge. A compass rose is inlaid into pearl and onyx marble.
 outline(0,.013,18.413,21.471,16.536,.312,lapis)
 outline(0,.014,18.413,20.455,15.429,.078,brass)
 for(const s of pair) {
   place(s*10.72,18.372,-s*R,()=>{
    for(let i=-2;i<=2;i++){
      let u=i*3.057
      for(let j=-3;j<=3;j++){
       let h=1.818-.364*Math.abs(j)
       B(u+j*.188,h*.5+.559,.09,.071,h,.061,brass)
       B(u+j*.188,h*.5+.584,.121,.019,h,.018,trim,.871)
       B(u+j*.188,.406,.091,.036,.23,.048,brass)
      }
      B(u,1.289,.119,.682,.698,.046,brass,0,0,0,PI/4)
      B(u,1.289,.142,.548,.566,.049,lapis,0,0,0,PI/4)
      S("M",u,1.298,.179,.294,.37,trim)
     }
   })
   // Inlaid border and floor marker lights.
   for(let j=0;j<12;j++){
    const u=10.553+j*1.404
    B(s*10.39,.026,u,.093,.017,.338,trim,.863)
   }
   for(let j=0;j<6;j++){
    let x=s*(3.811+j*1.123)
    B(x,.012,24.686,.48,.018,.48,brass,0,PI/4)
    B(x,.023,24.686,.351,.014,.351,lapis,0,PI/4)
    B(x,.032,24.686,.197,.011,.197,brass,0,PI/4)
   }
 }
 C(0,.012,20.142,3.271,.016,lapis,0,48)
 ring(0,.022,20.142,3.124,.096,brass,0,48)
 ring(0,.024,20.142,2.581,.036,brass,0,40)
 for(let i=0;i<24;i++)place(0,20.142,i*TAU/24,()=>{
   const h=i%3===0?1.632:i%2===0?1:.72
   B(0,.024,2.837,.066,.015,.271,brass)
   B(.039,.028,2.217-h*.5,.096,.013,h,brass,0,.075)
   B(-.039,.029,2.217-h*.5,.096,.012,h,trim,0,-.075)
 })
 B(0,.04,20.142,.813,.014,.813,brass,0,PI/4)
 B(0,.052,20.142,.656,.018,.656,lapis,0,PI/4)
 S("M",0,.069,20.142,.428,.466,trim,null,0,-R)
 S("THE MERIDIAN",0,.033,25.629,4.387,.658,0xffdb9a,null,0,-R)
 S("NEW YORK",0,.033,26.123,1.749,.235,0xf2c987,null,0,-R)
 L(0,2.142,20.981,0xa6d8ff,8.39,.973)
 L(0,2.41,13.4,0xffeed6,4.761,.852)
 L(0,1.6,25.921,trim,5.31,.82)
 for(const s of pair){
   let x=s*7.788,z=s<0?19.665:14.843
   rug(x,z,4.753,6.67,suede,copper)
   place(x+s*1.375,z,-s*R,()=>settee(0,0,3.947,suede))
   for(const j of pair)place(x,j*2.443+z,-j<0?PI:0,()=>settee(0,0,1.511,wine))
   reading(x-s*.736,z,0xf1d2ad,.816)
   L(x,.977,z,0x67b9ff,5,.83)
   column(s*4.64,22.335,lapis,gold,1.187)
   sconce(s*4.64,22.335)
   for(const u of [11.644,24.87]){
     b.fragile('plant',()=>{
       plant(s*9.842,u,.67,1.774,wood)
       block(s*9.842,u,.92,.92)
     })
   }
   cart(s*7.349,s<0?13.553:21.527)
   b.fragile('plant',()=>{
     plant(s*4.719,12.844,.596,1.367,ebony)
     block(s*4.719,12.844,.828,.828)
   })
   divider(s*7.877,9.797,6.215,wood,trim)
   column(s*4.979,9.797,lapis,gold,1.278,.632,false)
   sconce(s*4.979,9.797)
   L(s*3.316,1.6,15.582,gold,4.49,.904)
 }
 // Reception desk, brass fluting, bell and paired terminals.
 b.fragile('counter',()=>{
   B(0,.618,13.556,6.586,1.222,1.276,lapis)
   B(0,1.224,13.556,6.77,.157,1.416,brass)
   B(0,1.312,13.556,6.741,.071,1.395,0xd4bb93)
   B(0,.161,14.215,6.637,.062,.064,gold,1.4)
   for(let i=-20;i<=20;i++)B(i*.158,.722,14.214,.047,.856,.066,brass)
   S("CONCIERGE",0,.761,14.291,2.216,.385,trim,lapis)
   for(const s of pair){
     lamp(s*2.914,1.353,13.534)
     B(s*1.52,1.407,13.447,.627,.086,.524,black)
     B(s*1.52,1.667,13.641,.681,.446,.06,ebony,0,0,.149)
     B(s*1.52,1.678,13.608,.636,.394,.038,0x6cbaef,.624,0,.149)
     B(s*.479,1.367,13.901,.346,.027,.416,china,0,s*.11)
     for(let j=0;j<4;j++)B(s*.479,1.386,13.758+j*.049,.201,.009,.017,iron,0,s*.11)
     B(s*.732,1.37,13.865,.018,.032,.311,iron,0,.179*s)
     B(s*2.307,1.396,13.383,.201,.081,.362,lapis,0,s*.16)
     B(s*2.305,1.461,13.385,.091,.076,.373,black,0,s*.16)
   }
   C(0,1.41,13.956,.11,.127,brass,0,10,.061)
   C(0,1.495,13.956,.037,.031,brass)
   block(0,13.556,6.581,1.275)
 })
 divider(0,9.798,4.533,wood,trim,1.232)
 S("MERIDIAN",0,.779,10.038,3.677,.47,gold,ebony)
 // Library and music salon.
 F(0,1.102,22,17.405,0x775345,.231,4)
 for(const s of pair){
  place(s*10.522,.842,-s*R,()=>{
    for(let i=-2;i<=2;i++){
      if(i===0&&s<0)continue
      books(i*3.018,0,2.972)
    }
    block(0,.113,15.2,.58)
    for(let j of pair)L(j*5,1.284,1.074,0xff8642,5.64,.889)
    if(s<0){
      B(0,.623,.194,2.799,1.274,.689,iron)
      B(0,1.325,.197,2.94,.159,.779,brass)
      B(0,.635,.54,2.352,.922,.056,black)
      range(13,i=>C((i-6)*.153,.443,.602,.128,.251+rand()*.414,pick([0xff6018,amber,red]),1.478,6,.013))
      G(0,.532,.762,0xff5922,2.074,.68)
      L(0,.891,1.11,0xff4813,4.532,1.395)
      S("M",0,2.114,.145,.98,1.123,gold,lapis)
    }
  })
  rug(s*5.736,4.233,6.979,7.28,0x681d30,copper)
  rug(s*5.74,-3.765,6.64,6.51,suede,copper)
  divider(8.933*s,-7.615,4.119,wood,gold)
  column(7.228*s,-7.615,ebony,gold,1.301,.62,false)
  L(7.222*s,1.266,-7.615,0x56a6ff,5.112,1.038)
 }
 escritorio(-5.817,4.066)
 piano(5.82,4.091)
 L(5.536,1.589,5.298,gold,4.89,.87)
 place(5.422,-5.668,0,()=>settee(0,0,3.411,wine))
 reading(5.411,-3.617,0x1f4352)
 place(5.411,-1.788,PI,()=>settee(0,0,2.934,wine))
 L(5.493,1.445,-3.651,amber,4.527,.96)
 // Gilded astrolabe on an octagonal plinth.
 place(-5.524,-3.714,0,()=>{
  C(0,.239,0,1.348,.438,lapis,0,8,1.21)
  C(0,.482,0,1.21,.073,brass)
  C(0,.627,0,.818,.251,0x314464)
  C(0,.761,0,.794,.031,gold,1.118)
  O(0,1.253,0,.496,.492,.494,0xf8b25e,1.102)
  G(0,1.224,0,amber,2.55,.48)
  for(let j of [-.53,.53])for(let i=0;i<24;i++){
    let a=i*TAU/24,e=(i+1)*TAU/24
    rod(Math.cos(a),1.253+j*Math.sin(a),Math.sin(a),Math.cos(e),1.253+j*Math.sin(e),Math.sin(e),.029,brass)
  }
  block(0,0,2.259,2.259)
  L(0,1.267,0,gold,5.328,1.116)
 })
 L(0,3,1,0x90b6fa,7.237,.95)
 divider(0,-7.615,6,wood,gold)
 S("PENTHOUSE",0,.714,-7.392,3.15,.38,trim,ebony)
 // A suite overlooking the city. Recessed bedroom, lounge and marble bath.
 F(0,-17.306,22,19.393,0x8f7965,.247,4)
 F(6.765,-21.64,8.402,10.503,0x9aafb0,.64,2,.005)
 for(const s of pair){
   for(let i=0;i<6;i++){
    let u=s*(2.661+i*1.42)
    b.fragile('window',()=>B(u,1.905,-26.88,1.304,2.956,.061,0x1a385e,.594))
    B(u,1.901,-26.81,.052,3,.081,brass)
   }
   // Layered silhouettes, lit windows and a spire beyond the penthouse glazing.
   for(let k=0;k<14;k++){
    let x=s*(2.346+k*.581),h=k===5?2.52:.602+rand()*1.317
    B(x,h*.5+.268,-26.754,.472,h,.018,pick([0x101a3d,0x192942,0x182243]))
    B(x,h+.313,-26.75,.268,.11,.021,0x111a32)
    if(k===5){
      B(x,h+.457,-26.741,.216,.269,.035,0x1b213f)
      B(x,h+.706,-26.73,.029,.417,.038,ice,1.212)
      O(x,h+.927,-26.722,.036,.041,.034,red,2)
    }
    for(let i=0;i<2;i++)for(let j=0;j<h/.219-1;j++){
     if(rand()>.535)B(x+(i-.5)*.186,.427+j*.216,-26.739,.076,.101,.017,pick([trim,steel,ice]),.95)
    }
   }
   for(let i=0;i<6;i++){
    let u=s*(2.661+i*1.42)
    B(u,1.898,-26.699,.04,3.189,.058,brass)
    B(u,1.126,-26.697,1.403,.034,.046,brass)
   }
   L(s*6,1.422,-25.722,0x438cff,7.366,1.133)
   S("PRIVATE",s*1.195,1.971,-26.921,.473,.176,trim)
   L(s*5.265,1.341,-13.622,gold,5.758,.924)
 }
 bed(-6.575,-22.975)
 place(-2.159,-20.695,R,()=>divider(0,0,8.941,wood,trim))
 place(2.539,-21.631,R,()=>divider(0,0,6.701,iron,ice))
 bath(6.952,-22.435)
 divider(5.256,-16.288,5.425,iron,ice)
 place(10.184,-21.696,-R,()=>{
  B(0,.462,0,6.154,.921,1.23,wood)
  B(0,.972,0,6.246,.113,1.288,linen)
  for(const s of pair){
   C(1.456*s,1.101,0,.306,.167,china,0,16,.46)
   C(1.456*s,1.188,0,.417,.049,0x879ba6,0,16)
   rod(1.456*s,1.024,-.479,1.456*s,1.449,-.479,.036,brass)
   rod(1.456*s,1.449,-.479,1.456*s,1.449,-.195,.036,brass)
   range(3,j=>B(2.619*s,1.077+.112*j,.023,.571,.106,.878,linen))
   bottle(.365*s,1.03,.124,.961,0x468e8e)
  }
  for(const s of pair) {
   O(s*.426,1.208,-.261,.086,.164,.086,s===1?wine:suede)
   C(s*.426,1.391,-.261,.039,.084,brass)
   B(s*.426,1.439,-.227,.035,.027,.137,brass)
   C(s*1.456,1.215,0,.072,.028,steel)
   for(let j=0;j<3;j++)B(2.619*s,1.087+.112*j,.455,.346,.026,.037,brass)
  }
  block(0,0,6.157,1.238)
  L(0,1.342,.422,ice,4.627,1.028)
 })
 rug(6.349,-12.08,7.423,6.24,0x233f58,brass)
 place(8.661,-12.079,-R,()=>settee(0,0,4.139,0xcbaf8e))
 reading(5.72,-12.08,lapis,1.164)
 rug(-6.638,-12.07,7.024,6.077,0x3e4861,copper)
 escritorio(-6.555,-12.851)
 b.fragile('plant',()=>{
   plant(-9.717,-13.661,.514,1.446)
   block(-9.717,-13.661,.826,.826)
 })
 L(0,1.665,-16.894,0x819fef,6.141,1.012)
 for(const a of [
  [-3.478,18.24],[3.45,19.06,'runner'],[7.83,18.884],[-5.488,14.537],[.299,11.885,'heavy'],
  [3.658,8.275,'ace'],[-3.593,7.157],[.338,3.172,'runner'],[8.931,3.094],[-8.872,1.262],
  [-2.823,-2.21,'heavy'],[3.139,-4.442],[8.93,-5.557,'runner'],
  [-4.445,-9.684],[.044,-11.178,'ace'],[6.792,-14.852],[-8.983,-16.295,'runner'],
  [-5.149,-18.077],[.513,-18.543,'heavy'],[4.672,-19.259],
  [5.865,-25.318,'ace'],[-.847,-23.545]
 ])b.enemy(...a)
 b.pick(2.922,24.573,3);b.pick(-2.615,11.016,'med');b.pick(2.846,1.517,2)
 b.pick(-8.938,-5.528,'med');b.pick(3.912,-13.996,3);b.pick(.87,-21.558,'med')
}


function eclipse(b,p){
 const {B,C,F,G,L,O,S,rod,ring,place,block,outline,shade,rand,pick,plant,bottle,glass,
  lamp,candle,couch,drinks,column,stool,liquorWall,counter,cocktailBar,lantern,divider,shell}=p
 const ultraviolet=0x8a27fb, neon=0xff086f, blue=0x148cff, lilac=0xd859ff
 const onyx=0x100e21, ink=0x151b35, violet=0x481d71, velvet=0x982057, peacock=0x12516e
 const aqua=0x34cbff, electric=0x4245ff
 function logo(x,y,z,r,accent){
   C(x,y,z,r,.008,accent,1.46,48)
   C(x+r*.143,y+.007,z-r*.055,r*.913,.009,onyx,0,48)
   ring(x,y+.018,z,r*.978,.034,accent,1.326,48)
   for(let i=0;i<4;i++)place(x,z,R*i+.189,()=>{
    B(0,y+.02,r*1.116,.032,.008,.546,accent,1.335)
    B(0,y+.02,r*1.183,.104,.008,.104,trim,.886,PI/4)
   })
 }
 function can(x,y,z){
  b.fragile('china',()=>{
    C(x,y+.068,z,.042,.136,pick([0xc16e5c,0x468197,0x891338,0xc07f44]),0,7)
    C(x,y+.142,z,.041,.012,steel)
  })
 }
 // Fan-shaped half-round leather seats, a cast pedestal table and drink service.
 function booths(x,z,dir,c,cloth,extra=false){
  place(x,z,dir,()=>{
   const n=10
   for(let i=0;i<n;i++){
    let theta=PI+(i-(n-1)*.5)*.274
    place(0,.734,theta,()=>{
     B(0,.235,1.842,.57,.377,.99,black)
     B(0,.174,1.332,.378,.041,.044,c,1.511)
     B(0,.519,1.882,.497,.216,.929,cloth)
     O(0,.633,1.898,.243,.059,.389,cloth)
     B(0,.812,2.224,.617,.758,.253,cloth,0,0,.112)
     B(0,1.211,2.267,.624,.037,.207,brass)
     B(0,1.247,2.268,.632,.023,.095,c,1.861)
     C(0,.927,2.091,.033,.046,brass,0,6,.031,R)
    })
   }
   b.fragile('wood',()=>{
     C(0,.089,.432,.445,.117,steel)
     C(0,.367,.432,.179,.564,black)
     C(0,.64,.432,.846,.091,black,0,18)
     C(0,.702,.432,.843,.048,c,1.267,18)
     C(0,.745,.432,.83,.047,0x281637,0,18)
     for(let i=0;i<4;i++)place(0,.436,TAU*i/4+.22,()=>{
      glass(.061,.776,1.045-.429,pick([pink,amber,ice]))
      if(rand()<.52)can(.196,.776,.292)
      else B(-.122,.787,.463,.15,.014,.214,0x9d99b4,0,.574)
     })
     bottle(-.16,.779,.25,1.663)
     bottle(.03,.773,.332,1.34)
     if(extra)candle(.274,.778,.622)
     block(0,.633,1.681,1.149)
   })
   block(0,-.827,4.54,1.696)
   block(-1.834,.047,.942,1.117,false)
   block(1.834,.047,.942,1.117,false)
   L(0,1.166,.206,c,5.915,1.236)
  })
 }
 function stack(x,z,c,dir=0){
  b.fragile('screen',()=>{
    place(x,z,dir,()=>{
     B(0,.943,0,1.175,1.826,.936,0x121320)
     B(0,.231,0,1.224,.362,.986,black)
     for(let k=0;k<2;k++){
      let h=.533+k*.843
      B(0,h,.466,1.078,.787,.079,coal)
      C(0,h,.528,.357,.076,black,0,14,.356,R)
      C(0,h,.573,.318,.037,c,1.38,14,.318,R)
      C(0,h,.597,.282,.046,iron,0,14,.271,R)
      C(0,h,.636,.134,.064,black,0,14,.097,R)
      for(const i of pair)for(const j of pair)
        C(i*.465,h+j*.32,.518,.023,.024,steel,0,6,.023,R)
     }
     for(const i of pair)B(.564*i,1,.479,.042,1.673,.035,c,1.448)
     B(0,1.872,0,1.21,.049,1.044,c,1.661)
     B(0,1.924,0,1.097,.072,.926,black)
     C(0,1.999,0,.288,.091,iron)
     C(0,2.106,.062,.225,.289,black,0,12,.222,.862)
     C(0,2.232,.214,.198,.055,c,2.068,12,.198,.862)
     G(0,2.221,.291,c,1.756,.652)
     L(0,.731,.547,c,4.413,1.226)
     block(0,0,1.163,1)
    })
  })
 }
 function mix(x,z){
   b.fragile('counter',()=>{
     B(x,.536,z,6.195,1.086,1.451,onyx)
     B(x,1.108,z,6.315,.116,1.545,black)
     B(x,1.162,z,6.316,.032,1.547,blue,1.581)
     B(x,1.227,z,6.122,.107,1.428,coal)
     for(const s of pair){
      let u=x+1.433*s
      B(u,1.314,z,1.423,.076,1.183,black)
      C(u,1.359,z,.456,.025,iron,0,20)
      C(u,1.381,z,.428,.034,s===1?neon:ice,1.644,24)
      C(u,1.41,z,.398,.045,onyx,0,24)
      C(u,1.439,z,.144,.025,steel,0,16)
      C(u,1.457,z,.051,.03,onyx)
      rod(u+.468,1.468,z-.412,u+.272,1.461,z+.221,.026,steel)
      C(u+.467,1.434,z-.412,.078,.129,iron)
      B(u-.534,1.38,z-.198,.062,.04,.462,steel)
      B(u-.534,1.425,z-.146,.121,.05,.078,s===1?pink:blue,1.603)
      can(u+s*1.311,1.282,z-.133)
     }
     B(x,1.324,z,1.342,.13,1.237,black)
     for(let i=0;i<7;i++){
       let u=x+(i-3)*.169
       range(3,j=>C(u,1.426,z+.171+j*.148,.041,.072,pick([steel,pink,blue]),.946))
       B(u,1.402,z-.215,.051,.028,.423,iron)
       B(u,1.439,z-.365+rand()*.31,.104,.037,.049,steel)
     }
     for(let j=0;j<61;j++){
      let hd=.123+Math.pow(rand(),1.55)*.683
      B(x+(j-30)*.095,.143+hd*.5,z+.741,.072,hd,.061,j%3===0?lilac:j%3===1?neon:blue,1.517)
     }
     S("ECLIPSE",x,.771,z+.794,2.457,.514,china,onyx)
     block(x,z,6.197,1.461)
     L(x,.75,z+.946,neon,5.983,1.286)
     G(x,1.082,z+.821,neon,4.786,.374)
   })
 }
 function danceFloor(z){

  // Individually addressable glass tiles under concentric chrome tracks.
  for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
   let r=Math.hypot(i,j),u=.717*i,v=.717*j
   if(r>7.47)continue
   let choice=pick([0x320e71,0x302255,0x13235a,0x332653,0x53327e,0x552869,0x704189])
   F(u,z+v,.678,.678,choice,.33,0,.007)
   if((i-j)%4===0)B(u,.02,z+v-.316,.676,.006,.023,i>0?neon:ice,1.317)
  }
  for(let [r,t,c,e] of [[6.29,.081,blue,1.746],[6.117,.024,ice,1.189],[5.681,.114,0x8537e2,.954],
     [5.427,.044,neon,1.61],[3.616,.032,lilac,1.35],[2.801,.035,blue,1.166]])ring(0,.029,z,r,t,c,e,60)
  for(let i=0;i<72;i++)place(0,z,TAU*i/72,()=>{
    B(0,.039,5.936,i%3===0?.157:.048,.011,.196,i%3===0?pink:blue,1.756)
    if(i%6===0)B(0,.041,3.637,.051,.01,.542,lilac,1.154)
  })
  C(0,.031,z,2.381,.016,onyx,0,48)
  logo(0,.043,z,1.587,neon)
  for(const s of pair){
   L(s*3.7,1.341,z+1.483,s===1?blue:neon,6.648,.74)
   L(s*3.531,1.544,z-3.371,s===1?lilac:electric,5.781,.834)
  }
 }
 function velvetLine(x,z,c){
   for(let i=-1;i<=1;i++){
    const v=z+i*1.408
    C(x,.053,v,.218,.101,steel)
    C(x,.51,v,.042,.932,brass)
    O(x,.991,v,.091,.094,.091,c,1.367)
    if(i!==1){
     for(let j=0;j<6;j++)rod(x,.872-Math.sin(PI*j/6)*.241,v+1.408*j/6,x,.872-Math.sin(PI*(j+1)/6)*.241,v+1.408*(j+1)/6,.034,velvet)
    }
   }
   block(x,z,.289,3.003)
 }


 shell(24,54,black,0x211950,ultraviolet,3.6)
 F(0,0,24,54,0x2f2040,.719,2)
 // Arrival hall and promenade.
 for(const s of pair){
   const c=s===1?neon:blue,c2=s===1?lilac:ice
   for(let j=-7;j<=7;j++){
     let z=j*3.526
     place(s*11.79,z,-s*R,()=>{
      for(let k=0;k<5;k++){
        let h=.721+1.946*Math.sin(.357+.551*k)
        B(.49*(k-2),.311+h*.5,0,.222,h,.128,k===2?c2:c,1.134)
        B(.49*(k-2),.399+h,.009,.211,.049,.111,c2,1.681)
      }
     })
   }
   velvetLine(s*4.22,23.448,c2)
   booths(s*9.985,22.719,-s*R,c,s===1?velvet:peacock)
   booths(s*9.985,16.091,-s*R,c,s===1?velvet:peacock)
   for(let z of [12,19.284,25.79]){
    column(s*10.56,z,onyx,c2,1.14,1.027)
    plant(s*10.56,z,.459,1.12,brass,1.221)
   }
   for(let i=0;i<14;i++){
    let z=20.927+i*.381
    B(s*3.471,.017,z,.81,.015,.118,i%2===1?c:c2,i%2===1?.871:1.018,s*.37)
   }
   L(s*4.152,1.14,24.03,c,6.155,.958)
   divider(9.137*s,10.617,5.727,black,c,.951)
   S("LOUNGE",9.136*s,.636,10.829,2.648,.371,c2,black)
   L(6.446*s,1.35,11.294,c,5.933,1.245)
 }
 logo(0,.013,21.729,1.44,lilac)
 S("E C L I P S E",0,.021,19.096,5.77,1.056,0xffddf3,null,0,-R)
 S("AFTER HOURS",0,.021,19.926,2.746,.376,0xff6ede,null,0,-R)
 L(0,1.861,22.453,ultraviolet,5.412,.967)
 cocktailBar(0,15.834,9.246,violet,neon)
 liquorWall(0,12.518,6.786,0x361574,lilac)
 block(0,12.618,6.823,.657)
 for(const s of pair){
    B(3.255*s,1.661,12.482,.107,2.776,.673,neon,1.622)
    G(3.256*s,2.23,12.529,neon,2.495,.471)
 }
 // Main floor. DJ, mixing stage and speaker arrays.
 danceFloor(1)
 mix(0,-6.848)
 for(const s of pair){
  let c=s===1?blue:neon
  stack(4.141*s,-6.693,c,-s*.146)
  stack(6.707*s,7.628,c,-s*2.426)
  S("E C L I P S E",8.554*s,.028,.551,3.097,.475,s===1?ice:pink,null,-s*R,-R)
  booths(10.143*s,4.221,-s*R,c,s>0?peacock:velvet,true)
  booths(10.143*s,-2.993,-s*R,c,s>0?peacock:velvet)
  for(let z of [-6.755,.522,7.681]){
   column(s*10.659,z,black,c,1.327,1.214)
   O(s*10.659,1.687,z,.296,.308,.296,c,1.587)
   G(s*10.659,1.674,z,c,2.026,.573)
  }
  divider(s*9.812,-9.01,4.373,black,neon)
  L(s*7.728,.948,-8.936,neon,5.432,.951)
  S("PRIVATE",9.752*s,.676,-8.776,2.749,.418,0xffc3de,black)
 }
 // The executive floor. Concentric tracks catch the moving lights.
 F(0,-17.904,24,18.152,0x422037,.64,2,.005)
 for(let i=0;i<8;i++){
  let a=i*PI*.25
  ring(0,.021,-17.5,5.257,.099,i%2===1?neon:amber,1.632,9,.017,a+.036,a+PI/4-.036)
  ring(0,.019,-17.5,4.849,.033,i%2===1?amber:pink,1.159,9,.017,a+.036,a+PI/4-.036)
 }
 ring(0,.021,-17.5,4.382,.166,brass,0,64)
 ring(0,.021,-17.5,3.126,.051,neon,1.376,48)
 for(let i=0;i<48;i++)place(0,-17.5,TAU*i/48,()=>{
   let isLong=i%2===0
   B(0,.021,3.687,isLong?.094:.05,.013,isLong?1.1:.647,isLong?brass:neon,isLong?0:1.08,.201)
 })
 logo(0,.016,-17.5,1.946,amber)
 L(0,2.912,-17.592,0xff296f,7.964,1.219)
 for(const s of pair){
   const c=neon
   stack(5.683*s,-17.5,neon,-s*R)
   stack(5.311*s,-23.522,amber,-s*.346)
   booths(s*9.92,-13.351,-s*R,c,velvet,true)
   booths(s*9.92,-20.967,-s*R,c,velvet,true)
   liquorWall(s*6.61,-26.576,7.912,0x65173a,0xff6445)
   block(s*6.61,-26.576,7.912,.625)
   S("ECLIPSE",s*6.712,2.851,-26.506,4.096,.564,trim,onyx)
   G(5.896*s,2.858,-26.652,pink,4.815,.441)
   for(let i=0;i<4;i++){
     let a=(i+1)*.319
     let radius=5.929
     let u=s*radius*Math.cos(a),v=-17.5+radius*Math.sin(a)
     B(u,.02,v,1.475,.019,.128,steel,0,s*(R-a))
     B(u,.021,-35-v,1.475,.021,.128,steel,0,-s*(R-a))
   }
   column(s*10.1,-17.57,ebony,amber,1.208,1.278)
   plant(s*10.1,-17.57,.544,1.411,brass,1.3)
   L(s*10.065,1.75,-17.573,amber,5.419,.95)
   L(s*3.466,.852,-13.328,pink,5.33,1.044)
   L(s*3.466,.852,-21.699,amber,5.33,1.044)
 }
 // The last elevator is flanked by lunar displays on the VIP wall.
 for(const s of pair){
  for(let i=0;i<20;i++){
    let u=s*(2.914+i*.419)
    let h=.289+.492*Math.sin(i*.427+1)**2
    B(u,2.94,-26.782,.112,h,.052,i%3===0?neon:amber,.75)
  }
  S("VIP",s*1.137,2.215,-26.914,.424,.246,amber)
 }
 // A trail of discarded drinks, receipts and metallic confetti along the perimeter.
 for(const s of pair)for(let i=0;i<13;i++){
   let x=s*(7.136+rand()*.729),z=-21.555+rand()*43.221
   if(i%2===0)can(x,.016,z)
   else C(x,.07,z,.057,.167,steel,0,8,.057,R)
   for(let j=0;j<6;j++){
    B(x+rand()-.5,.017,z+rand()-.5,.097+rand()*.052,.013,.032,pick([brass,steel,china]),0,rand()*PI)
   }
   if(i%2===0){
     place(x+rand()*.336,z+rand()*.421,rand()*PI,()=>{
      B(0,.012,0,.146,.022,.23,china)
      B(.039,.026,0,.031,.008,.221,pink)
      B(-.018,.026,-.037,.059,.008,.097,black)
     })
   }
 }
 for(const a of [
  [-5.59,19.217,'runner'],[5.786,18.674],[-2.513,18.628],[6.533,13.539,'heavy'],
  [-4.819,13.826],[.17,9.257,'ace'],[4.582,8.613,'runner'],[-6.223,4.785],
  [-1.16,2.821,'heavy'],[4.919,1.442],[-3.873,-2.372,'runner'],[2.429,-4.34,'ace'],
  [-6.794,-4.748,'heavy'],[6.37,-6.513],[-4.964,-9.985],[2.579,-11.553,'ace'],
  [-7.152,-12.172,'runner'],[7.137,-13.372],[-4.393,-15.055,'heavy'],[3.876,-16.29,'ace'],
  [0,-18.22,'boss'],[-7.373,-21.522,'runner'],[6.918,-20.445,'heavy'],[3.175,-23.782,'runner']
 ])b.enemy(...a)
 b.pick(2.522,24.958,5);b.pick(-6.546,11.911,'med');b.pick(6.875,4.534,4)
 b.pick(6.301,-8.398,'med');b.pick(-4.943,-11.746,3);b.pick(-6.683,-18.76,'med')
}


export function build(b,level){
 const p=furnish(b,level)
 if(level===1)fiveLanterns(b,p)
 if(level===3)meridian(b,p)
 if(level===5)eclipse(b,p)
}
