export function random(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
// The same layout data drives the city mesh, solid queries and navigation.
export class Builder {
  constructor(level=0){
    this.level=level
    this.rand=random(31793+level*931)
    this.props=[];this.parts=[];this.floors=[];this.labels=[];this.pools=[];this.shadows=[];this.lamps=[];this.flares=[]
    this.walls=[];this.foes=[];this.items=[]
  }
  // Bind a prop's geometry, collision and dressing while the level is built.
  // Nested props (a glass on a bar, for example) can break independently.
  fragile(kind,paint){
    const id=this.props.length
    const hp={bag:1,car:242,counter:149,wood:91,glass:1,china:1,metal:120,plant:42,screen:78,window:65}[kind]
    const prop={id,kind,hp,parent:this.owner}
    this.props.push(prop)
    const groups=[this.parts,this.walls,this.labels,this.flares,this.shadows,this.lamps]
    const starts=groups.map(a=>a.length)
    this.owner=id
    paint()
    this.owner=prop.parent
    for(let n=0;n<groups.length;n++){
      const a=groups[n]
      for(let j=starts[n];j<a.length;j++)a[j].prop??=id
    }
    const wall=this.walls[starts[1]],parts=this.parts.slice(starts[0])
    const base=parts[0]
    const c=Math.abs(Math.cos(base.ry||0)),s=Math.abs(Math.sin(base.ry||0))
    const k=base.type==='box'?1:2
    const x=wall?.x??base.x,z=wall?.z??base.z
    const w=wall?.w??Math.max(.235,k*(base.w*c+base.d*s))
    const d=wall?.d??Math.max(.235,k*(base.w*s+base.d*c))
    Object.assign(prop,{x,z,w,d,l:x-w/2,r:x+w/2,t:z-d/2,b:z+d/2,
      y:Math.max(.21,Math.min(1.68,Math.max(...parts.map(a=>a.y+a.h*.5))-.07)),
      solid:!!wall,paint:kind==='car'?parts[1].color:undefined,color:base.color?.color??base.color})
    return prop
  }
  bounds(width,depth,startX=0,startZ=depth/2-2,exitX=0,exitZ=-depth/2+2){
    this.w=width;this.d=depth;this.start={x:startX,z:startZ};this.exit={x:exitX,z:exitZ}
  }
  box(x,y,z,w,h,d,color,ry=0,rx=0,rz=0){this.parts.push({type:'box',x,y,z,w,h,d,color,ry,rx,rz})}
  cyl(x,y,z,r,h,color,n=12,top=r,ry=0,rx=0,rz=0){this.parts.push({type:'cyl',x,y,z,w:r,h,d:r,color,ry,rx,rz,n,ratio:top/r})}
  ball(x,y,z,w,h,d,color,ry=0){this.parts.push({type:'ball',x,y,z,w,h,d,color,ry,rx:0,rz:0})}
  rod(x,y,z,a,b,c,r,color,n=7){
    const h=Math.hypot(a-x,b-y,c-z)
    if(h>.00001)this.parts.push({type:'rod',x:(x+a)/2,y:(y+b)/2,z:(z+c)/2,w:r,h,d:r,color,n,ratio:1,v:[(a-x)/h,(b-y)/h,(c-z)/h]})
  }
  sign(text,x,y,z,w,h,ink,bg=null,yaw=0,pitch=0){this.labels.push({text,x,y,z,w,h,ink,bg,yaw,pitch})}
  metal(color){return {color,metal:1}}
  neon(color,strength=1.3){return {color,energy:strength}}
  floor(x,z,w,d,color,wet=0,pattern=0,y=0){this.floors.push({x,z,w,d,color,wet,pattern,y})}
  puddle(x,z,rx,rz,y=.01,yaw=0){this.pools.push({x,z,rx,rz,y,yaw})}
  shadow(x,z,rx,rz,opacity=.55,y=.023,yaw=0){this.shadows.push({x,z,rx,rz,opacity,y,yaw})}
  light(x,y,z,color,radius=5,strength=1){this.lamps.push({x,y,z,color,radius,strength})}
  glow(x,y,z,color,size=2,opacity=.55){this.flares.push({x,y,z,color,size,opacity})}
  block(x,z,w,d){this.walls.push({x,z,w,d,l:x-w/2,r:x+w/2,t:z-d/2,b:z+d/2})}
  enemy(x,z,kind='guard'){this.foes.push({x,z,kind})}
  pick(x,z,kind){this.items.push({x,z,kind})}
}
