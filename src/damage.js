import * as T from 'three'
import {random} from './build.js'

// A damaged prop keeps its original index spans. Save only the vertex
// attributes we actually touch, so a retry can restore them bit-for-bit.
const {min,max,abs,sin,cos,hypot,PI}=Math
const clamp=(x,lo,hi)=>max(lo,min(hi,x))
function dirty(attribute,start,count){
  attribute.addUpdateRange(start,count)
  attribute.needsUpdate=true
}
function capture(ranges){
  const parts=[]
  for(const {geo,spans} of ranges){
    if(!spans)continue
    const {position,baked}=geo.attributes
    for(const {p,first,count} of spans){
      const start=first*3,n=count*3
      const xyz=position.array.slice(start,start+n),rgb=baked.array.slice(start,start+n)
      const bounds=new T.Box3().setFromArray(xyz)
      parts.push({p,start,n,xyz,rgb,position,baked,bounds})
    }
  }
  return parts
}
function restore(parts){
  for(const {position,baked,start,n,xyz,rgb} of parts){
    position.array.set(xyz,start);dirty(position,start,n)
    baked.array.set(rgb,start);dirty(baked,start,n)
  }
}

// Select the largest exposed panel under the impact. Thin doors and
// storefront glazing use the vertical plane. The camera sees most other
// props from above, so the damage continues around the lip onto the top.
function panel(parts,p,x,z){
  let best=-Infinity,result
  for(const part of parts){
    const {min:l,max:h}=part.bounds,a=part.p
    const area=a.type==='box'?a.w*a.d:(h.x-l.x)*(h.z-l.z)
    const gap=hypot(x-clamp(x,l.x,h.x),z-clamp(z,l.z,h.z))
    // Prefer the full support surface, not an edge rail or a small item on it.
    const broad=p.kind==='counter'&&area>p.w*p.d*.56
    const score=h.y+.52*min(1,area)+(a.type==='box'?.14:0)-(broad?0:gap*1.7)
      -(a.type==='rod'||a.type==='ball'?.45:0)+(broad?1:0)
      -(p.kind==='car'&&(area<.57||a.h>.29)?.77:0)
    if(score>best){best=score;result=part}
  }
  return result
}

function deform(parts,p,stage,x,z,target,remove,rng){
  const heavy=stage===2,soft=p.kind==='wood'||p.kind==='plant'||p.kind==='counter'
  const table=p.kind==='counter'||p.kind==='wood'
  const width=max(.18,p.w),depth=max(.18,p.d)
  const dx=(p.x-x)/width,dz=(p.z-z)/depth
  for(const part of parts){
    const {position,baked,start,n,xyz,rgb}=part
    const center=part.p
    const near=hypot((center.x-x)/width,(center.z-z)/depth)<.46
    const trim=center.h>.38&&center.w*center.d<.009&&hypot(center.x-x,center.z-z)<.52
    const loose=table?trim:parts.length>4&&near&&center.y>.43&&
       center.w*center.d<width*depth*.16&&rng()<(soft?.64:.42)
    const lost=part===remove||heavy&&(loose||p.kind==='car'&&center.y>1.437)
    for(let i=0;i<n;i+=3){
      const j=start+i,u=xyz[i],v=xyz[i+1],w=xyz[i+2]
      const dist=hypot((u-x)/width,(w-z)/depth)
      const strain=max(0,1-dist*.93)*clamp(v/max(.22,p.y),.08,1)
      // The work surface supports independent props. Break its lip and
      // facing without pushing intact place settings or stools through it.
      const bend=part===target||table?0:strain*(heavy?soft?.71:.45:.026)
      // Identical world positions stay welded across split face normals.
      const ripple=sin(6*u+3.5*w)*.072
      position.array[j]=lost?center.x:u+bend*(dx*.37+ripple)
      position.array[j+1]=lost?center.y:v*(1-bend)
      position.array[j+2]=lost?center.z:w+bend*(dz*.37-ripple)
      const shade=1-(heavy?.17:.025)-strain*(heavy?.57:.34)
      for(let k=0;k<3;k++)baked.array[j+k]=rgb[i+k]*shade
    }
    dirty(position,start,n);dirty(baked,start,n)
  }
}

// Small non-indexed fragments share one draw call across the whole level.
// Build only on stage changes, never on animation frames.
class Fragments{
  xyz=[];rgb=[]
  tri(a,b,c,color,light=1){
    this.xyz.push(...a,...b,...c)
    const {r,g,b:blue}=dye.setHex(color)
    for(let k=0;k<3;k++)this.rgb.push(r*light,g*light,blue*light)
  }
  quad(a,b,c,d,color,light=1){
    this.tri(a,b,c,color,light);this.tri(c,d,a,color,light)
  }
}
const dye=new T.Color()
const tones={
  car:[0x252a36,0x656e7a,0x293546],metal:[0x46515e,0x89939d,0x292939],
  wood:[0x73432b,0xa56f45,0x4d2d26],counter:[0x68595c,0x97969c,0x464551],
  window:[0x9cc5d6,0x478095,0x649ba9],glass:[0x699c98,0x6fadc6,0xbad9d4],
  china:[0xc7bbaa,0x948679,0xebe2c8],screen:[0x354659,0x1e202e,0x6f9ab2],
  bag:[0x151924,0x464453,0x9b948b],plant:[0x4d863f,0x62493a,0x426145]
}
function scraps(p,rng,mesh,stage){
  const colors=tones[p.kind]||tones.metal,car=p.kind==='car'
  const glass=p.kind==='window'||p.kind==='glass'||p.kind==='china'
  const big=p.solid||car||p.kind==='window'
  const count=(stage===3?(car?19:big?10:4):stage===2?4:2)
  const scale=big?clamp(max(p.w,p.d)*.35,.38,1.28):.27
  for(let i=0;i<count;i++){
    const a=rng()*PI*2,h=.081+.017*rng()
    const x=p.x+(rng()-.5)*(p.w+.49),z=p.z+(rng()-.5)*(p.d+.49)
    const c=cos(a),s=sin(a),size=stage===3?1:.52
    const w=(.085+.24*rng())*scale*size,d=w*(p.kind==='wood'?.19:.29+.38*rng())
    const color=car&&i%4===1&&Number.isInteger(p.paint)?p.paint:colors[i%3]
    const point=(u,v,lift=0)=>[x+u*w*c-v*d*s,h+lift,z+u*w*s+v*d*c]
    const A=point(-1,-.6),B=point(.81,-1),C=point(1,.45),D=point(-.62,1)
    const tip=point(.18,.11,.011+w*(glass?.07:.21))
    if(glass){
      mesh.tri(A,B,D,color,.83)
      mesh.tri(A,point(-.82,-.46,.004),B,0xb0d7eb)
    }else{
      mesh.tri(A,B,tip,color,.61);mesh.tri(B,C,tip,color,.83)
      mesh.tri(C,D,tip,color,.47);mesh.tri(D,A,tip,color,.74)
    }
  }
}

function fracture(p,part,stage,x,z,rng,mesh,props){
  const a=part.p,pane=p.kind==='window'
  const round=a.type==='cyl'&&abs(a.rx)+abs(a.rz)<.04&&a.ratio>.24
  if(!round&&a.type!=='box')return null
  const glass=pane||p.kind==='glass'||p.kind==='china'||p.kind==='screen'
  const metal=p.kind==='car'||p.kind==='metal'
  const wood=p.kind==='wood'||p.kind==='plant'
  const w=round?a.w*a.ratio:a.w*.5
  const d=round?w:(pane?a.h:a.d)*.5
  if(w<.012||d<.012)return null
  const rot=new T.Quaternion().setFromEuler(new T.Euler(a.rx,a.ry,a.rz,'YXZ'))
  const local=new T.Vector3(x-a.x,pane?1.32-a.y:0,z-a.z).applyQuaternion(rot.clone().invert())
  const face=cos(a.ry)<-.001?-1:1
  const span=round?.62:.79
  let U=clamp(local.x,-span*w,span*w)
  let V=clamp(pane?local.y:local.z,-.71*d,.71*d)
  if(p.kind==='car'&&a.y>1.31&&abs(V)<.37)V=V<0?-.37:.37
  // Independent glassware may have survived the hit on the supporting
  // surface. Keep a lip of solid material beneath those props.
  let reach=pane?.75:.61
  if(p.kind==='counter'){
    const inverse=rot.clone().invert(),stops=[]
    for(const c of props){
      if(c.parent!==p.id||!c.life||c.y<a.y)continue
      const q=new T.Vector3(c.x-a.x,0,c.z-a.z).applyQuaternion(inverse)
      const pad=min(.24,c.w*.55)
      if(hypot(q.x-U,q.z-V)>1.2)continue
      stops.push({q,pad})
      if(hypot(q.x-U,q.z-V)<pad+.27){
        if(w>d)U=clamp(q.x+(U<q.x?-1:1)*(pad+.29),-span*w,span*w)
        else V=clamp(q.z+(V<q.z?-1:1)*(pad+.29),-.71*d,.71*d)
      }
    }
    for(const {q,pad} of stops)reach=min(reach,max(.18,hypot(q.x-U,q.z-V)-pad))
  }
  const vertex=new T.Vector3()
  function point(u,v,out=.015){
    if(pane)vertex.set(u,v,(a.d*.5+out)*face)
    else vertex.set(u,a.h*.5+out,v)
    vertex.applyQuaternion(rot)
    return [a.x+vertex.x,a.y+vertex.y,a.z+vertex.z]
  }
  const rim=glass?0xb8dce6:wood?0xd3a068:metal?0x9da6b1:0xbba9a0
  const panelColor=part.p.color?.color??part.p.color
  const shade=glass?.83:wood?.65:.58
  const open=stage===2
  // A ring from each edge to a jagged opening. Keep exact rectangle
  // corners and extrude the broken edge to expose material underneath.
  const edge=[[-w,-d],[w,-d],[w,d],[-w,d]],border=[]
  for(let i=0;i<4;i++){
    const [ax,az]=edge[i],[bx,bz]=edge[(i+1)%4]
    for(let j=0;j<4;j++){
      const theta=(i*4+j)*PI/8
      const u=round?w*cos(theta):ax+(bx-ax)*j/4,v=round?d*sin(theta):az+(bz-az)*j/4
      const length=hypot(u-U,v-V)
      const radius=open?min(length*(.32+.39*rng()),reach*(.63+.37*rng())):
        min(length*.65,.114*(.65+.58*rng()))
      const k=radius/length
      const du=(u-U)*k,dv=(v-V)*k
      const lip=pane?.1:min(.105,a.h*.84)
      const lift=open?-lip*(.08+rng()*.23):.023
      border.push({u,v,du,dv,outer:point(u,v,.003),inner:point(U+du,V+dv,lift),
        bevel:point(U+du*.85,V+dv*.85,lift-(open?lip*.46:.005))})
    }
  }
  for(let i=0;i<border.length;i++){
    const a=border[i],b=border[(i+1)%border.length]
    if(open){
      mesh.quad(a.outer,b.outer,b.inner,a.inner,panelColor,shade*(.84+rng()*.26))
      if(!pane){
        const depth=part.p.h,factor=round?1/part.p.ratio:1
        mesh.quad(a.outer,b.outer,point(b.u*factor,b.v*factor,-depth),
          point(a.u*factor,a.v*factor,-depth),panelColor,.38)
      }
    }
    mesh.quad(a.inner,b.inner,b.bevel,a.bevel,rim,.4+.47*rng())
    if(!open||!pane)mesh.tri(a.bevel,b.bevel,point(U,V,open?-min(.135,part.p.h*.8):.018),0x15141b)
    if(i%2===0){
      const extent=min(open?.59:glass?.78:.37,.59/hypot(a.u-U,a.v-V))
      const tip=point(U+a.du+(a.u-U-a.du)*extent,V+a.dv+(a.v-V-a.dv)*extent,.018)
      const mid=point(U+a.du+(a.u-U-a.du)*extent*.46,V+a.dv+(a.v-V-a.dv)*extent*.53,.021)
      const side=point(U+a.du+.018,V+a.dv-.012,.024)
      mesh.tri(a.inner,side,mid,glass?rim:0x221a1c)
      mesh.tri(mid,side,tip,glass?0x79a5bd:0x201619)
    }
  }
  return open?part:null
}

function buffer(capacity){
  const geo=new T.BufferGeometry()
  for(const name of ['position','color']){
    const a=new T.BufferAttribute(new Float32Array(capacity*3),3)
    geo.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
  }
  return geo
}

export function damageVisuals(b,group,mat,ranges){
  const saved=new Map(),pieces=new Map()
  let mesh,history,cursor=0
  function upload(){
    let n=0
    for(const m of pieces.values())n+=m.xyz.length
    if(!n){if(mesh)mesh.visible=false;return}
    if(!mesh){
      mesh=new T.Mesh(buffer(max(1024,n/3)),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
      mesh.frustumCulled=false;mesh.layers.enable(1);mesh.layers.enable(3)
      group.add(mesh)
    }
    if(mesh.geometry.attributes.position.array.length<n){
      mesh.geometry.dispose()
      mesh.geometry=buffer(2*n/3)
    }
    const {position,color}=mesh.geometry.attributes
    let i=0
    for(const m of pieces.values()){
      position.array.set(m.xyz,i);color.array.set(m.rgb,i)
      i+=m.xyz.length
    }
    dirty(position,0,i);dirty(color,0,i)
    mesh.geometry.setDrawRange(0,i/3)
    mesh.visible=true
  }
  return {
    sync(stages,props){
      if(!stages)return
      if(history!==stages||stages.length<cursor){
        for(const parts of saved.values())restore(parts)
        saved.clear();pieces.clear()
        if(mesh)mesh.visible=false
        cursor=0;history=stages
      }
      if(cursor===stages.length)return
      while(cursor<stages.length){
        const e=stages[cursor++],p=props[e.id]
        if(!p)continue
        const rng=random((b.level+1)*12367+p.id*757+e.stage*101)
        const fragments=new Fragments()
        if(e.stage<3&&p.life>0){
          const parts=saved.get(p.id)??capture(ranges[p.id])
          saved.set(p.id,parts)
          const x=e.px??p.x,z=e.pz??p.z,target=panel(parts,p,x,z)
          if(target){
            const remove=fracture(p,target,e.stage,x,z,rng,fragments,props)
            deform(parts,p,e.stage,x,z,target,remove,rng)
          }
        }
        scraps(p,rng,fragments,e.stage)
        // Cache the generated patch in the same format as the GPU buffers.
        // Later impacts can bulk-copy unchanged fragments without conversion.
        pieces.set(p.id,{xyz:new Float32Array(fragments.xyz),rgb:new Float32Array(fragments.rgb)})
      }
      upload()
    },
    dispose(){
      if(mesh){
        mesh.removeFromParent()
        mesh.geometry.dispose();mesh.material.dispose()
      }
      saved.clear();pieces.clear()
    }
  }
}
