import * as T from 'three'
import {firearms} from './arsenal.js'

// One batch per held item. X points down the barrel in the modelling frame.
// The large preview and the field mesh share profiles, finish and attachment anchors.
export function firearmGeometry(id,parts=[],preview=false){
 const w=firearms[id]||firearms[0],kit=new Set(parts),base=w.base??w.id
 const edition=id>=68&&id<99?2:id>=37&&id<68?1:0
 const L=w.size*1000,short=w.family===0,smg=w.family===1,shot=w.family===2
 const marksman=w.family===4,belt=w.family===5,ion=w.ion,launcher=w.blast
 const style=(base+edition)%3,heavy=w.model===5
 const c=new T.Color(),p=[],rgb=[],finish=[],idx=[]
 const rubber=0x181d26,grip=0x2a303b,steel=0x526070,black=0x242b37,edge=0x86909c
 const bore=0x070b11,brass=0xc69355,glass=0x56ced9
 const accent=ion?w.tint:edition===2?0xd29856:0xc35339
 const enamel=new T.Color(w.tint).lerp(new T.Color(edition===1?0x151c2a:0x30343a),ion?.78:edition===2?.46:.63).getHex()
 const top=ion?0x3b4958:edition===1?0x303c49:enamel
 const wood=shot&&!ion&&!launcher&&style!==2
 const furniture=wood?(edition===2?0x814731:0x684334):grip
 function paint(col){
   c.setHex(col)
   return col===accent&&ion||col===glass?2:col===bore?.03:col===grip||col===rubber?.13:wood&&col===furniture?.28:col===edge||col===brass?.95:.67
 }
 function vertex(a,shade,f){
   p.push(a[0]*.001,a[1]*.001,a[2]*.001)
   rgb.push(c.r*shade,c.g*shade,c.b*shade)
   finish.push(f)
 }
 function face(col,points,shade=1){
   const start=p.length/3,f=paint(col)
   for(const a of points)vertex(a,shade,f)
   for(let i=2;i<points.length;i++)idx.push(start,start+i-1,start+i)
 }
 // Convex profile with a narrow highlight bevel, independent normals at each crease.
 function plate(col,xy,width,b=2,z=0){
   const n=xy.length/2,h=width/2
   let x0=0,y0=0
   for(let i=0;i<xy.length;i+=2){x0+=xy[i]/n;y0+=xy[i+1]/n}
   b=Math.min(b,h*.65)
   const ring=(s,inset)=>Array.from({length:n},(_,j)=>{
     const x=xy[2*j],y=xy[2*j+1]
     return [x+Math.sign(x0-x)*Math.min(inset,Math.abs(x0-x)*.28),y+Math.sign(y0-y)*Math.min(inset,Math.abs(y0-y)*.28),z+s*(inset?h:h-b)]
   })
   const join=(a,d,shade)=>{for(let i=0;i<n;i++){
     const k=(i+1)%n
     face(col,[a[i],a[k],d[k],d[i]],shade)
   }}
   const l=ring(-1,0),r=ring(1,0)
   join(l,r,.86)
   for(const s of [-1,1]){
     const rim=ring(s,b)
     if(b)join(s>0?r:rim,s>0?rim:l,1.32)
     face(col,s>0?rim:rim.reverse())
   }
 }
 const box=(col,x,y,l,h,width,b=1,z=0,rake=0)=>plate(col,[
   x-l/2-rake,y-h/2,x+l/2-rake,y-h/2,x+l/2,y+h/2,x-l/2,y+h/2],width,b,z)
 // Turned sections use smooth radial normals, with flat annular faces at the ends.
 function tube(col,x,end,y,r,r2=r,z=0,hole=0,side=false){
   const n=preview?20:10,at=(x,a,t)=>side?[z+Math.sin(a)*t,y+Math.cos(a)*t,x]:[x,y+Math.cos(a)*t,z+Math.sin(a)*t]
   const band=(col,x1,x2,r1,r2,shade)=>{
     const k=p.length/3,f=paint(col)
     for(let i=0;i<n;i++){
       const a=i*Math.PI*2/n,u=k+2*i,v=k+2*((i+1)%n)
       vertex(at(x1,a,r1),shade,f);vertex(at(x2,a,r2),shade,f)
       if(side)idx.push(u,u+1,v,v,u+1,v+1)
       else idx.push(u,v,u+1,v,v+1,u+1)
     }
   }
   band(col,x,end,r,r2,1)
   band(col,x,x,0,r,.78)
   band(col,end,end,r2,hole,1.18)
   if(hole){
     const inset=end-Math.min(end-x,10)
     band(bore,end,inset,hole,hole,.4)
     band(bore,inset,inset,hole,0,.32)
   }
 }
 const sides=[-1,1]
 const pin=(x,y,z,r=3,col=steel)=>tube(col,-z,z,y,r,r,x,0,true)
 const slit=(col,x,y,l,h,z,rake=0)=>{
   for(const s of sides)box(col,x,y,l,h,1.4,0,s*z,rake)
 }
 const marks=(x,y,z,count,pitch,h,rake=0,col=rubber)=>{
   for(let i=0;i<count;i++)slit(col,x+i*pitch,y,pitch*.48,h,z,rake)
 }
 const slide=heavy?29:short?23:belt?42:smg?27:32
 const extension=kit.has('barrel')?151:kit.has('choke')?94:0
 const depth=short?58:smg?74:90
 const gripEnd=-depth-(kit.has('mag')?43:0)
 const guard=short?77:91
 // Raked palm swell, inset side scales, magwell, trigger and open bow.
 const butt=short?-51:-56
 plate(black,[butt,gripEnd-5,9,gripEnd,35,34,22,54,-24,52,butt+11,-4],40,3)
 plate(kit.has('light')?enamel:grip,[butt+6,-depth+5,5,-depth+10,24,26,-21,31],44,2.4)
 for(let j=0;j<(preview?10:5);j++){
   const t=j/(preview?10:5)
   slit(rubber,-21+t*19,-depth+15+t*(depth+7),37,preview?2.4:3,22.3,-2)
 }
 box(kit.has('speed')?accent:rubber,-20,gripEnd-5,69,13,46,2,0,2)
 pin(-18,12,23.6,3.7)
 if(kit.has('light'))marks(-28,-12,23,3,11,19,4,steel)
 box(black,guard-1,14,8,44,18,1,0,6)
 box(black,(guard+17)*.5,-8,guard-15,7,18,1)
 plate(kit.has('trigger')?accent:steel,[41,5,54,2,46,12,51,33,39,33,36,15],9,1)
 if(short){
   const roof=heavy?112:style===1?103:107
   const nose=L-(heavy?35:12)
   plate(black,[-48,39,-34,27,74,24,nose-15,37,nose-5,67,-46,69],slide*1.83,3)
   plate(top,[-49,61,nose,61,nose,roof-10,nose-11,roof,-37,roof,-52,94],slide*2,4.4)
   tube(steel,nose-2,L,81,heavy?19:15,heavy?17:14,0,10)
   tube(black,nose-15,nose+2,50,9,8)
   box(black,-20,roof+4,20,10,31)
   box(black,nose-21,roof+4,10,11,9)
   box(accent,nose-24,roof+6,6,6,10,0)
   marks(-39,83,slide,5+style,7,26,6)
   if(style!==0||ion)marks(nose-52,82,slide,4,8,23,5)
   box(rubber,55,roof,56,2,26,0)
   box(steel,57,roof+1,47,2,19,0)
   slit(steel,56,88,49,14,slide)
   slit(black,nose*.62,77,nose*.32,4,slide)
   if(heavy)marks(nose-25,81,slide,3,9,18,0,bore)
   box(rubber,17,53,42,9,slide*2+3)
   pin(-18,47,slide+1,4)
   if(kit.has('grip')){
     box(black,nose-41,22,63,29,39,4)
     tube(rubber,nose-21,nose+2,22,12)
     tube(0xff3825,nose+1,nose+3,22,7)
   }
 }else{
   const front=smg?155:belt?243:shot?223:202
   const woodStock=wood||marksman&&style===0
   const rear=smg?-189:marksman?-330:style===1?-285:-254
   const stock=woodStock?(wood?furniture:0x594037):black
   const topY=belt?133:shot?111:119
   // Solid comb, wire or adjustable shoulder stock.
   if(smg&&style===0){
     tube(steel,rear,-12,78,8);tube(steel,rear,-21,29,6)
   }else{
     tube(black,rear+36,-17,71,24)
     if(!woodStock)for(let j=0;j<3;j++)tube(steel,-86+j*14,-81+j*14,71,25)
     const end=woodStock?-13:smg?-64:-105
     plate(stock,[rear,-36,rear+28,-28,end,42,end,95,rear+24,96,rear,82],57,6)
     if(!woodStock){
       plate(grip,[rear+13,58,end-12,66,end-12,94,rear+21,103,rear+9,88],62,3)
       slit(rubber,rear+42,29,39,42,28.6,13)
     }
   }
   box(rubber,rear-4,29,18,135,62,3,0,4)
   if(preview)for(let j=0;j<7;j++)box(grip,rear-14,-24+j*17,5,7,55,0)
   // Forged receiver and stepped lower.
   plate(black,[-39,39,-16,23,79,22,106,3,front-17,10,front,65,front-17,85,-42,80],slide*1.84,4)
   plate(top,[-49,54,front,51,front+6,topY-19,front-8,topY,-25,topY,-49,topY-19],slide*2,5)
   slit(steel,70,topY-25,99,17,slide)
   slit(bore,62,topY-25,72,10,slide+1)
   box(black,32,topY-26,16,14,slide*2+24)
   for(const x of [-17,87,front-13])pin(x,61,slide+1,5)
   slit(rubber,5,50,27,6,slide+1,3)
   if(!shot&&!belt&&!launcher){
     const z=smg?118:145,mag=smg?42:68
     const low=-(smg?128:marksman?71:105)-(kit.has('mag')?49:0)
     const curve=smg?(style===1?-11:9):marksman?6:style===0?19:39
     const shell=style===2?steel:grip
     box(shell,z,-15,mag,79,45,3,0,-curve*.24)
     box(shell,z+curve*.24,(low-47)/2,mag,Math.abs(low)-38,45,3,0,-curve*.76)
     box(kit.has('speed')?accent:rubber,z+curve,low,mag+6,15,51,2)
     for(let i=-1;i<=1;i++){
       slit(rubber,z+i*mag*.23,-18,5,51,22.8,-curve*.16)
       slit(rubber,z+curve*.27+i*mag*.23,(low-43)/2,5,-low-63,22.8,-curve*.59)
     }
   }
   if(belt){
     box(rubber,171,-55,126,149,135,9)
     box(enamel,171,-59,115,110,139,5)
     box(kit.has('speed')?accent:black,171,-126,124,16,141,2)
     marks(132,-62,70,5,19,80,0,grip)
     box(black,83,topY+2,209,19,88,4)
     for(let j=0;j<7;j++)tube(brass,106,181,60+j*2,8,7,42+j*15)
   }
   if(launcher||shot&&style===2){
     const rad=launcher?99:68
     pin(167,-32,58,rad,black);pin(167,-32,62,rad*.83,enamel)
     pin(167,-32,65,rad*.31,steel)
     for(let i=0;i<8;i++)pin(167+Math.cos(i*.7854)*rad*.63,-32+Math.sin(i*.7854)*rad*.63,64,rad*.135,rubber)
   }
   const muzzle=launcher?50:shot?25:belt?22:16
   tube(black,front-17,L-8,80,muzzle,muzzle*.83)
   const sleeveEnd=L*(launcher?.78:smg?.77:shot?.69:marksman?.62:style===1?.68:.79)
   const span=sleeveEnd-front
   if(launcher){
     tube(steel,front,sleeveEnd,80,66,61)
     for(let i=0;i<6;i++)tube(i===1?accent:rubber,front+span*i/6,front+span*i/6+17,80,67)
   }else if(shot){
     tube(steel,front-33,L*.84,33,18,16)
     tube(black,L*.82,L*.85,33,20)
     box(furniture,front+span/2,30,span+24,62,76,8)
     for(let j=0;j<8;j++)box(rubber,front+span*(j+.5)/8,27,6,61,77,1)
     if(kit.has('speed'))for(let j=0;j<4;j++)slit(brass,42+j*24,69,16,52,slide+1)
   }else{
     const shell=belt?37:smg?30:33
     plate(edition===1?enamel:black,[front,34,sleeveEnd-24,35,sleeveEnd,58,sleeveEnd,103,sleeveEnd-13,113,front,113],shell*2,6)
     const count=Math.max(3,Math.floor(span/(style===1?41:55)))
     const step=(span-27)/count
     for(let i=0;i<count;i++){
       const x=front+13+(i+.5)*step
       slit(bore,x,85,step*.69,14,shell+.1,4)
       slit(steel,x,78,step*.62,2,shell+.8,0)
       if(preview||style===2)slit(grip,x,58,step*.63,8,shell+.1,4)
     }
     if(!smg){
       tube(steel,sleeveEnd-3,sleeveEnd+16,80,23)
       box(black,sleeveEnd+6,106,20,56,25,2)
       box(steel,sleeveEnd+6,139,7,16,8)
     }
   }
   // Rail, front post and barrel crown.
   const endRail=shot||launcher||belt?front-20:sleeveEnd-7
   box(black,endRail/2,topY+3,endRail,9,35)
   for(let x=7;x<endRail-6;x+=preview?16:26)box(steel,x,topY+10,preview?10:17,6,42,1)
   tube(steel,L-76,L-62,80,muzzle*1.28)
   tube(black,L-62,L,80,muzzle*1.32,muzzle*1.22,0,muzzle*.78)
   for(let j=0;j<3;j++)slit(bore,L-53+j*15,80,8,muzzle*.74,muzzle*1.27-j*.5)
   if(!kit.has('sight')&&marksman){
     const y=topY+63
     box(rubber,83,topY+18,161,18,44,2)
     tube(black,-59,211,y,22)
     tube(grip,-76,-18,y,32,28)
     tube(black,173,227,y,22,36)
     tube(grip,227,259,y,36)
     tube(0x244757,259,260,y,30)
     for(const x of [25,132]){
       box(black,x,y-26,23,47,48,3)
       tube(steel,x-11,x+11,y,27)
     }
     pin(83,y,35,15,steel);box(black,83,y+25,28,28,31,4)
   }else if(!kit.has('sight')){
     box(black,10,topY+21,24,19,37,2)
     if(smg||shot)box(steel,endRail-12,topY+19,15,16,13,1)
   }
   if(kit.has('grip')){
     const x=front+span*.62,y=shot?-2:launcher?15:34
     box(steel,x,y,78,19,64,2)
     box(grip,x,y-63,47,121,49,5,0,20)
     for(let j=0;j<5;j++)box(rubber,x-4-j*3,y-32-j*17,51,6,53,1)
   }
 }
 if(ion){
   const x=L*(short?.59:.56),span=L*(short?.55:.41),z=short?slide+5:46
   for(const s of sides){
     box(black,x,77,span,56,12,4,s*z)
     box(accent,x,77,span*.88,9,3,0,s*(z+6))
     for(let i=0;i<6;i++)box(steel,x+span*(i-2.5)/7,77,span*.05,55,5,1,s*(z+8),7)
   }
   if(id===106){
     // Daybreak splits the emitter into three separate optical channels.
     for(const side of sides){
       const y=80+side*45
       plate(top,[L-172,80,L-124,y-18,L-28,y-18,L-12,y+18,L-124,y+18],49,4)
       tube(black,L-71,L+3,y,18)
       tube(accent,L+3,L+6,y,12)
       for(const z of sides)box(accent,L-78,y,89,5,4,1,z*26)
     }
   }else if(id===107){
     // Split rail with floating copper induction collars.
     for(let j=0;j<5;j++){
       const x=L-310+j*50,r=54+8*Math.sin(j*Math.PI/4)
       tube(steel,x-6,x+10,80,r,r,0,r-9)
       tube(accent,x,x+5,80,r+2,r+2,0,r-2)
     }
     for(const y of [16,144]){
       box(black,L-214,y,368,21,44,4)
       box(accent,L-196,y,312,6,46,1)
     }
   }
   tube(black,L-54,L+3,80,short?21:34,short?20:32)
   tube(accent,L+3,L+5,80,short?14:23)
   for(let i=0;i<3;i++)tube(accent,L-21-i*12,L-16-i*12,80,short?22:35)
 }
 if(extension){
   const r=shot?33:launcher?61:short?22:28
   tube(black,L-4,L+extension,80,r,r*.94,0,r*.54)
   for(let j=0;j<4;j++)tube(j===0?steel:grip,L+5+j*13,L+12+j*13,80,r+1)
   tube(steel,L+extension-14,L+extension-9,80,r)
 }
 if(kit.has('sight')){
   const y=short?(heavy?112:style===1?103:107):belt?146:shot?124:132,x=short?18:74
   box(rubber,x,y+7,short?59:88,17,50,2)
   for(const s of sides)box(steel,x+13,y+29,20,42,7,1,s*21,6)
   box(black,x+13,y+51,24,8,49,2)
   box(0x275369,x+12,y+31,4,32,35,0,0,5)
   box(glass,x+12,y+32,12,5,5)
 }
 const g=new T.BufferGeometry()
 g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('finish',new T.Float32BufferAttribute(finish,1))
 g.computeVertexNormals()
 if(!preview)g.rotateY(-Math.PI/2)
 return g
}

// Baked vertex finishes keep the full prop in one draw. The inspection light
// picks up brushed steel and fine stipple without loading any texture maps.
export function firearmMaterial(preview=false){
 const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x8792a1,shininess:48})
 m.customProgramCacheKey=()=>preview?'inspect-metal':'field-metal'
 m.onBeforeCompile=s=>{
   s.vertexShader='attribute float finish; varying float vFinish; varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish;localP=position;')
   s.fragmentShader='varying float vFinish; varying vec3 localP;\n'+s.fragmentShader
   s.fragmentShader=s.fragmentShader.replace('#include <specularmap_fragment>',`
     float specularStrength=vFinish*.56;
     ${preview?`vec3 q=floor(localP*vec3(vFinish>.4?115.:1100.,1380.,1170.));
     float grain=fract(52.982*fract(dot(q,vec3(.06711,.005837,.213))));
     diffuseColor.rgb*=1.+(grain-.5)*(vFinish>.4?.085:.20);`:''}
   `).replace('#include <opaque_fragment>',`
     vec3 reflection=reflect(-normalize(vViewPosition),normal);
     float strip=smoothstep(.67,.92,abs(reflection.y+.16*reflection.x));
     outgoingLight+=vec3(.54,.72,.93)*vFinish*(.026+.14*strip);
     if(vFinish>1.5)outgoingLight+=diffuseColor.rgb*.92;
     #include <opaque_fragment>
   `)
 }
 return m
}
