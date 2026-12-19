import * as T from 'three'
// Cut the elemental core along its own radial profile and set it in a
// different open frame for each cast. The crystal sits above the suit palm.
export function augment(w){
 const root=new T.Group(),s=w.shape,m=w.mode
 root.name=w.name
 const metal=new T.MeshStandardMaterial({color:0x33435d,metalness:.65,roughness:.31,flatShading:true})
 const vein=new T.MeshBasicMaterial({color:w.tint})
 const heart=new T.MeshStandardMaterial({color:w.tint,emissive:w.tint,emissiveIntensity:.36,flatShading:true,roughness:.25,metalness:.26})
 const white=new T.MeshBasicMaterial({color:new T.Color(w.tint).lerp(new T.Color(0xffffff),.68)})
 function mesh(geo,mat,x=0,y=0,z=0){
   const o=new T.Mesh(geo,mat);o.position.set(x,y,z);root.add(o);return o
 }
 function crystal(x,y,z,r,h,a=0,mat=heart){
   const o=mesh(new T.OctahedronGeometry(1),mat,x,y,z)
   o.scale.set(r,h,r);o.rotation.z=a;return o
 }
 function stroke(points,r,mat=vein){
   const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
   mesh(new T.TubeGeometry(line,18,r,6,false),mat)
 }
 // Ten element silhouettes. No camera-facing sprites in the inspection rig.
 switch(m){
  case 0:for(let j=0;j<3;j++){
    const o=mesh(new T.TorusGeometry(.135+j*.045,.022,6,26,4.92),j===1?white:heart,0,.083*(j-1))
    o.rotation.set(1.19,.19,j*2)
  }break
  case 1:for(let i=-2;i<=2;i++)crystal(.078*i,.03,0,.062,.29-.045*Math.abs(i),-.22*i);break
  case 2:for(const k of [-1,1])stroke([[.13*k,.22,0],[-.04*k,.025,.05],[.087*k,0,0],[-.13*k,-.22,.04]],.043,k>0?white:heart);break
  case 3:for(let i=-2;i<=2;i++)stroke([[0,-.15,0],[i*.068,-.014,i*.024],[i*.046+.044,.18-.045*Math.abs(i),0],[i*.06-.034,.34-.075*Math.abs(i),0]],.07-.014*Math.abs(i),i?heart:white);break
  case 4:mesh(new T.TorusKnotGeometry(.144,.044,72,7,2,3),heart);break
  case 5:mesh(new T.DodecahedronGeometry(.17),heart);mesh(new T.ConeGeometry(.14,.24,9),heart,0,.166).rotation.z=-.3;break
  case 6:for(let i=-1;i<=1;i++)mesh(new T.BoxGeometry(.124,.26-.064*Math.abs(i),.17),heart,i*.132,.018*i).rotation.set(.3,.1,.18);break
  case 7:for(let j=0;j<7;j++){const a=j*Math.PI*2/7;crystal(Math.sin(a)*.117,Math.cos(a)*.117,0,.063,.146,-a,white)}break
  case 8:for(let j=0;j<5;j++)mesh(new T.IcosahedronGeometry(.12-.01*j,1),heart,.11*Math.cos(j*2),.086*(j-2),.07*Math.sin(j*2));break
  case 9:mesh(new T.IcosahedronGeometry(.18,2),new T.MeshBasicMaterial({color:0x0c0319}));mesh(new T.TorusGeometry(.21,.028,8,36),vein);break
 }
 if(m!==9)crystal(0,0,.13,.054,.11,.22,white)
 for(const k of [-1,1]){
   const n=k*.32
   switch(s){
    case 0:crystal(k*.41,0,0,.09,.24,Math.PI/2,metal);crystal(k*.46,0,.065,.024,.13,Math.PI/2,white);break
    case 1:mesh(new T.TorusGeometry(.338,.032,8,26),k>0?metal:vein).rotation.y=k*.73;break
    case 2:for(let i=0;i<3;i++)crystal(n+k*i*.069,.12-i*.09,0,.061,.19,-k*(.25+i*.42),i===1?vein:metal);break
    case 3:mesh(new T.TorusGeometry(.41,.027,6,32),k>0?metal:vein).rotation.set(1.1,0,.17*k);crystal(k*.4,0,.05,.054,.085);break
    case 4:for(const y of [-1,1])stroke([[n*.74,0,0],[n,.09*y,.05],[.5*k,.12*y,0]],.037,y>0?vein:metal);break
    case 5:stroke([[n*.74,.18*k,0],[n,-.085*k,.03],[n*1.25,.064*k,0],[n*1.48,-.155*k,0]],.037);break
    case 6:crystal(n,0,0,.048,.31,-k*.24,metal);crystal(n*1.22,.03,0,.03,.26,-k*.24);break
    case 7:for(let j=0;j<3;j++)mesh(new T.BoxGeometry(.115,.12+j*.047,.14),j===1?heart:metal,n+k*j*.078,-.13+j*.085,0).rotation.z=-k*.53;break
    case 8:mesh(new T.TorusGeometry(.363,.034,6,4),metal).rotation.y=k*.74;crystal(n,0,0,.05,.111);break
    case 9:for(let j=-1;j<=1;j++)crystal(n*Math.cos(j*.74),.32*Math.sin(j*.74),.044*k,.059,w.unique?.226:.11,-k*(1.57-j*.74),j?vein:metal);break
   }
 }
 return root
}
