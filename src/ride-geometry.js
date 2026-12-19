import * as T from 'three'

// Bake the fairings, suspension, wheels, bridge strips and road furniture
// into solid vertex-colored batches. Every vehicle body costs one draw.
const shapes=new Map()
const color=new T.Color(),pos=new T.Vector3(),normal=new T.Vector3(),matrix=new T.Matrix4()
const quat=new T.Quaternion(),scale=new T.Vector3(),basis=new T.Matrix3(),rot=new T.Euler()
const up=new T.Vector3(0,1,0)
export class Model{
 positions=[]
 normals=[]
 indices=[]
 colors=[]
 part(id,x,y,z,w,h,d,paint,rx=0,ry=0,rz=0,align=null){
   if(!shapes.has(id))shapes.set(id,id===0?new T.BoxGeometry():id===1?new T.SphereGeometry(1,10,7):new T.CylinderGeometry(1,1,1,id))
   const m=shapes.get(id)
   const base=this.positions.length/3
   if(align)quat.setFromUnitVectors(up,align)
   else quat.setFromEuler(rot.set(rx,ry,rz,'YXZ'))
   matrix.compose(pos.set(x,y,z),quat,scale.set(w,h,d))
   basis.getNormalMatrix(matrix)
   color.set(paint)
   const {position,normal:n}=m.attributes
   for(let i=0;i<position.count;i++){
     pos.fromBufferAttribute(position,i).applyMatrix4(matrix)
     normal.fromBufferAttribute(n,i).applyNormalMatrix(basis)
     this.positions.push(pos.x,pos.y,pos.z)
     this.normals.push(normal.x,normal.y,normal.z)
     this.colors.push(color.r,color.g,color.b)
   }
   for(let i=0;i<m.index.count;i++)this.indices.push(base+m.index.array[i])
 }
 box(...args){this.part(0,...args)}
 ball(...args){this.part(1,...args)}
 rod(x,y,z,a,b,c,r,paint,sides=6){
   normal.set(a-x,b-y,c-z)
   const len=normal.length()
   if(len>.0001)this.part(sides,(x+a)/2,(y+b)/2,(z+c)/2,r,len,r,paint,0,0,0,normal.normalize())
 }
 geometry(){
   const m=new T.BufferGeometry()
   m.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
   m.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
   m.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
   m.setIndex(this.indices)
   return m
 }
}

const gloss=0x121729,glass=0x162f4c,rim=0x68768e,rubber=0x090e19,steel=0xb8c5ce
const sides=[-1,1]
// Forward is local +Z. Tires sit on the road and the rider folds around
// the tank. The seat and grip centers also define the rider's IK anchors.
export function bike(paint,trim){
 const m=new Model()
 for(const z of [-.78,.81]){
   m.part(18,0,.338,z,.335,z<0?.218:.154,.335,rubber,0,0,Math.PI*.5)
   for(const side of sides){
     const x=(z<0?.108:.077)*side
     m.part(16,x,.338,z,.248,.024,.248,rim,0,0,Math.PI*.5)
     m.part(16,x+side*.009,.338,z,.22,.018,.22,gloss,0,0,Math.PI*.5)
     m.part(10,x+side*.021,.338,z,.133,.018,.133,0x8c7568,0,0,Math.PI*.5)
     for(let j=0;j<6;j++){
       const a=j*Math.PI/3
       m.rod(x+.02*side,.338,z,x+.02*side,.338+.233*Math.cos(a),z+.233*Math.sin(a),.012,paint)
     }
   }
 }
 m.box(0,.463,-.06,.24,.27,.62,gloss)
 m.ball(0,.688,.225,.238,.241,.401,paint,-.16)
 m.ball(0,.837,.191,.107,.098,.244,gloss,-.18)
 m.box(0,.912,.185,.056,.024,.204,trim,-.15)
 m.box(0,.768,-.257,.305,.142,.462,0x161822,.06)
 m.box(0,.788,-.624,.296,.13,.44,paint,.19)
 m.box(0,.812,-.827,.279,.074,.062,0xff1531,.19)
 m.box(0,.707,-.874,.12,.096,.014,0xffc195,-.33)
 m.ball(0,.723,.825,.113,.07,.205,paint,.15)
 m.ball(0,.938,.655,.224,.173,.184,paint,.39)
 m.box(0,.95,.809,.257,.062,.056,0xdaffff,.37)
 m.box(0,1.094,.632,.296,.192,.047,glass,-.41)
 m.rod(-.338,1.009,.42,.338,1.009,.42,.025,steel)
 for(const s of sides){
   m.rod(s*.131,.34,.815,s*.131,1.015,.562,.038,0xe5a95d,8)
   m.rod(s*.13,.36,.807,s*.13,.518,.756,.048,steel,8)
   m.rod(s*.133,.34,-.776,s*.12,.421,-.065,.049,rim)
   m.rod(s*.149,.352,-.415,s*.148,.748,-.224,.029,trim)
   m.rod(s*.142,.38,-.39,s*.153,.741,.353,.029,paint)
   m.rod(s*.24,.394,-.322,s*.233,.558,-.76,.057,steel,9)
   m.rod(s*.231,.565,-.76,s*.231,.582,-.808,.043,rubber)
   m.rod(s*.172,.417,-.175,s*.298,.411,-.179,.024,rim)
   m.rod(s*.21,1.009,.42,s*.342,1.009,.42,.031,rubber)
   m.rod(s*.23,1.009,.54,s*.333,1.082,.62,.012,rim)
   m.ball(s*.348,1.09,.62,.062,.041,.029,steel)
   m.box(s*.177,.69,.29,.097,.179,.62,paint,-.38)
   m.box(s*.221,.717,.29,.029,.05,.48,trim,-.38)
   m.box(s*.154,.841,-.613,.032,.056,.273,trim,.17)
   m.part(11,s*.149,.485,.031,.122,.065,.122,0x313a49,0,0,Math.PI*.5)
   for(let j=0;j<4;j++)m.box(s*.16,.44+.033*j,.245,.051,.019,.133,rim)
 }
 return m.geometry()
}

export function interceptor(){
 const m=new Model(),paint=0x232636
 m.box(0,.435,0,1.86,.407,4.342,gloss)
 m.box(0,.756,0,1.972,.315,4.514,paint)
 m.box(0,.963,1.495,1.908,.126,1.51,paint,.038)
 m.box(0,.962,-1.797,1.94,.148,.864,paint,-.024)
 m.box(0,1.188,.599,1.689,.07,.85,glass,.596)
 m.box(0,1.191,-1.275,1.709,.082,.712,glass,-.73)
 m.box(0,1.424,-.321,1.54,.147,1.216,paint)
 m.box(0,1.499,-.214,1.032,.021,.685,glass)
 m.box(0,.652,2.247,1.279,.386,.037,gloss)
 for(let j=0;j<5;j++)m.box(0,.494+.063*j,2.272,1.269,.013,.016,rim)
 m.box(0,.689,-2.264,.373,.162,.024,0xffc57d)
 for(const side of sides){
   for(const z of [-1.476,1.412]){
     m.part(15,.934*side,.388,z,.37,.234,.37,rubber,0,0,1.57)
     m.part(14,1.053*side,.388,z,.27,.03,.27,rim,0,0,1.57)
     m.part(12,1.069*side,.388,z,.213,.02,.213,gloss,0,0,1.57)
     m.box(.937*side,.773,z,.141,.235,.876,paint)
   }
   m.box(.866*side,1.136,-.3,.052,.457,2.187,glass,0,0,.339*side)
   for(const z of [-.949,-.382,.299]){
     m.box(.891*side,1.144,z,.067,.644,.096,paint,0,0,.392*side)
   }
   m.rod(.749*side,1.442,.219,.925*side,.883,1.049,.057,paint)
   m.rod(.777*side,1.416,-.846,.925*side,.911,-1.638,.092,paint)
   m.box(.951*side,.945,-.12,.046,.045,2.62,rim)
   m.box(.99*side,.688,.144,.024,.078,1.583,0x9f172a)
   m.box(1.047*side,1,.648,.208,.129,.177,gloss)
   m.box(.731*side,.83,2.239,.415,.118,.118,0xc7ecff)
   m.box(.574*side,.782,-2.269,.792,.076,.054,0xff1233)
   m.box(.63*side,.521,-2.195,.367,.127,.124,steel)
   m.box(.392*side,1.039,1.435,.195,.046,.571,gloss,.035)
   m.box(.452*side,1.567,-.614,.446,.09,.16,0xef2630)
 }
 return m.geometry()
}
