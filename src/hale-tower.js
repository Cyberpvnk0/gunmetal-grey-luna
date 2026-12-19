// The chase and the interactive street share a lobby and an uninterrupted
// stone podium. Above it the gameplay camera sees only a cutaway facade.
export function towerFront({box,sign,pane},full){
  const slate=0x0b1625,glass=0x193347,bronze=0xad8151,light=0xffdc9b,stone=0x394254
  const h=full?7:4.35
  box(0,h/2,-1.17,33,h,1.75,slate)
  for(let i=-11;i<=11;i++){
    const x=i*1.38
    if(i){
      pane(x,()=>{
        box(x,h*.5,-.14,1.32,h-.21,.105,glass)
        box(x-.46,h*.53,-.078,.035,h*.85,.02,0x477996,.73)
        box(x+.38,h*.54,-.075,.077,h*.84,.02,0x3d556e,.67)
        box(x,h*.23,-.07,1.32,.035,.02,light,.64)
      })
    }
    box(x,.165,.012,1.39,.33,.22,stone)
    for(const a of [-1,1])box(x+a*.665,h*.5,.015,.054,h,.15,bronze)
    if(Math.abs(i)%3===2){
      box(x,h*.5,.016,.52,h,.58,stone)
      for(let j=-2;j<=2;j++)box(x+j*.086,h*.5,.327,.036,h,.071,bronze)
      box(x,h*.52,.37,.041,h*.82,.05,light,1.86)
    }
  }
  for(const a of [-1,1]){
    box(a*.34,1.35,.065,.66,2.7,.12,0x28465a)
    box(a*.33,2.66,.154,.66,.091,.128,bronze)
    box(a*.119,1.25,.211,.036,1.41,.067,light,.74)
    box(a*.61,1.35,.137,.051,2.71,.11,bronze)
    for(let j=0;j<3;j++)box(a*(3.75+j*.28),1.35,.105,.05,2.3,.05,light,1.41)
  }
  box(0,2.85,.54,10.42,.17,1.68,bronze)
  box(0,3.21,.5,10.42,.63,1.69,slate)
  box(0,3.545,.52,10.45,.05,1.73,light,1.24)
  if(full)sign('HALE   INTERNATIONAL',0,3.217,1.359,6.46,.46)
  for(const side of [-1,1]){
    box(side*4.54,3.21,1.365,.034,.47,.031,light,1.9)
    box(side*4.64,3.21,1.365,.034,.47,.031,light,1.9)
    box(side*4.59,3.21,1.365,.1,.032,.031,light,1.9)
  }
  const levels=full?49:3,base=h-.02
  box(0,base+levels*1.63,-8.9,32,levels*3.26,17.6,0x132133)
  for(let i=-11;i<=11;i++){
    const x=i*1.38
    box(x-.673,base+levels*1.63,.012,.081,levels*3.26,.32,Math.abs(i)%3===2?bronze:stone)
    for(let j=0;j<levels;j++){
      const y=base+3.26*j
      const lit=Math.sin(17*i+31*j+11*i*j)>.52||j===48
      box(x,y+1.84,-.04,1.31,2.54,.11,lit?(j%3?0xffc68a:0x94cdeb):0x1d3750,lit?.54:.26)
      box(x,y+2.79,.043,1.32,.039,.05,lit?light:stone,lit?1.33:0)
    }
  }
  for(let j=0;j<=levels;j++)box(0,base+j*3.26,.028,32,.22,.23,j===levels?bronze:slate)
  if(full){
    for(const x of [-15.96,-8.28,8.28,15.96])box(x,83,.22,.12,166,.19,light,.94)
    box(0,166,-8.2,30,4,16,slate)
    box(0,166.2,.095,28,2.73,.19,slate)
    sign('HALE   INTERNATIONAL',0,166.2,.21,23,1.85)
  }
}
