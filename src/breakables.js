// Small, nonblocking dressing. The first shape defines each object's hit box.
const props=[
 'buoy','lacquer discs','memorial urn','token hopper','receiver','case files','traffic barrel','orchid pot','brine tank','patch panel',
 'footlights','ticket roll','soap jug','ceramic vase','votives','ink drums','glass prism','fish crate','chalk box','round bell',
 'amplifier','bullion case','medical cooler','stone planter','coffee urn','parcel stack','traveler case','signal lamp','record crate','bowling pins',
 'monitor speaker','ice bucket','press bundles','cargo case','gem display','cocktail tray','pressure gauge','oil can','citrus crate','weight rack',
 'cargo drums','seedling tub','barber tonic','departure sign','mail tray','champagne bucket','chip stacks','star globe','film canisters','transformer',
 'news box','porcelain bowls','luggage','crystal lamp','junction box','bass cabinet','produce bin'
]
const families=[0,1,2,3,4,5,0,6,0,4,7,1,8,2,9,0,10,11,5,2,4,5,3,6,0,5,3,7,11,9,4,2,5,3,10,9,7,8,11,1,0,6,8,4,5,2,1,10,1,4,3,1,3,7,4,4,11]
export function scatterProps(m,index,color=0xff7934){
 const shape=families[index],trim=m.neon(color,1.16),ink=0x202331,steel=0x9097ac
 let placed=0
 for(let j=0;j<112&&placed<10;j++){
   const x=(j%2?1:-1)*(m.w*.5-.93-(j%7)*.53),z=(.5-((j*31+index*11)%113)/113)*(m.d-6)
   if(m.walls.some(w=>Math.abs(x-w.x)<w.w/2+.6&&Math.abs(z-w.z)<w.d/2+.6)||
     m.props.some(p=>Math.abs(x-p.x)<p.w/2+.52&&Math.abs(z-p.z)<p.d/2+.52)||
     [m.start,m.exit,...m.items,...m.foes].some(p=>Math.hypot(p.x-x,p.z-z)<1.22))continue
   const k=placed%3===2?(index+placed)%12:shape
   const c=(y,r,h,t,n=12,top=r)=>m.cyl(x,y,z,r,h,t,n,top)
   const b=(y,w,h,d,t)=>m.box(x,y,z,w,h,d,t)
   const prop=m.fragile(['metal','china','china','wood','screen','wood','plant','glass','glass','china','glass','wood'][k],()=>{
    const n=3+index%4
    switch(k){
    case 0:c(.45,.32,.9,color);for(const y of [.12,.55,.86])c(y,.334,.042,y===.55?trim:steel);c(.95,.14,.1,ink);break
    case 1:c(.28,.31,.56,ink);for(let i=0;i<n;i++)c(.57+i*.061,.32,.054,i%2?color:steel);c(.59+n*.061,.1,.04,trim);break
    case 2:c(.26,.2,.52,color,12,.34);c(.61,.34,.18,color,12,.19);c(.74,.21,.08,steel);c(.81,.1,.06,trim);break
    case 3:b(.37,.78,.74,.52,ink);b(.64,.8,.085,.54,color);b(.81,.29,.13,.08,steel);b(.81,.2,.08,.09,ink);break
    case 4:b(.52,.77,1.04,.53,ink);m.box(x,.83,z+.27,.63,.22,.02,trim);for(let i=0;i<n;i++)m.box(x,.18+i*.08,z+.27,.54,.03,.02,steel);break
    case 5:b(.17,.74,.34,.57,0x765339);for(let i=0;i<n;i++)m.box(x,.39+i*.087,z,.66,.08,.47,i%2?color:0xdedaca,i*.06);break
    case 6:c(.25,.24,.5,color,9,.38);c(.51,.4,.08,steel);for(let i=0;i<n;i++)m.ball(x+Math.cos(i*2)*.16,.75,z+Math.sin(i*2)*.16,.15,.21+i*.04,.15,i%2?0x458861:trim);break
    case 7:b(.29,.55,.58,.5,ink);c(.84,.2,.52,trim);c(1.12,.25,.08,steel);break
    case 8:c(.34,.23,.68,color);c(.77,.23,.18,color,10,.09);c(.93,.094,.15,steel);c(1.04,.11,.08,trim);break
    case 9:b(.24,.81,.48,.54,ink);for(let i=-1;i<=1;i++){m.cyl(x+i*.24,.68,z,.095,.4,0xf6e4cb,8,.06);m.ball(x+i*.24,.91,z,.066,.09,.066,trim)}break
    case 10:b(.35,.58,.7,.58,steel);b(.71,.61,.05,.61,ink);if(index===47)m.ball(x,1,z,.26,.26,.26,trim);else m.box(x,1,z,.36,.36,.36,trim,.77,.71,.68);break
    case 11:b(.25,.87,.5,.68,0x744935);for(const y of [.1,.44])b(y,.9,.07,.7,0xa46939);for(let i=0;i<6;i++)m.ball(x+(i%3-1)*.24,.54,z+(i%2-.5)*.28,.132,.12,.132,i%2?color:steel);break
    }
   })
   prop.signature=true
   prop.model=props[placed%3===2?families.indexOf(k):index]
   placed++
 }
}
