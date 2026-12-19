import {PI,sin,cos,ease,mix,ramp} from './intro-art.js'

// Sedan-local distances. The driver exits toward -Z and the passenger
// toward +Z. Both the panel and the actor rig sample this same timeline.
export const carX=6.88,carZ=6.19,hinge=1.19,skin=.961,panel=1.16
export const doorAngle=u=>1.31*ease(u,.09,.82)
export const exitTime=(t,index)=>t-34.16-.259*index
export function exitPose(t,index){
 const u=exitTime(t,index),side=index?1:-1
 const turn=ease(u,.04,.85)
 const lean=ease(u,.07,.42)-ease(u,.98,1.74)
 const hip=ease(u,.51,1.55),stand=ease(u,1.01,1.77)
 const x=carX+.336-.064*hip
 const z=carZ+side*(.53+.272*ease(u,.28,.94)+.79*hip)
 const yaw=PI/2-side*(PI/2+.07)*turn
 const height=.558+.116*hip+.245*stand
 const stoop=.374+.49*lean-.334*stand
 const walk=ramp(u,1.61,1.94)
 return {u,side,x,z,yaw,height,stoop,turn,stand,walk,lean}
}

// Rest the shoes in the footwell, pivot while seated, pass the sill one
// foot at a time and plant on the street before pushing up to stand.
export function exitShoe(state,leg,v){
 const {u,side}=state
 const outer=leg!==side
 const swivel=ease(u,outer?.22:.54,outer?.78:1.04)
 const lower=ease(u,outer?.76:1.04,outer?1.12:1.49)
 const x=.829-.53*swivel+side*leg*.121*swivel
 const z=.514-side*leg*.13+swivel*(outer?.56:.78)+lower*(outer?.31:.532)
 const y=.431+.151*sin(swivel*PI)-.327*lower
 v.set(carX+x,y,carZ+side*z)
 return .28*sin(lower*PI)
}
export function exitHand(state,arm,v){
 const {u,side,x,z,turn,stand}=state
 if(arm===side){
   // Inside hand braces the upper body, then follows the trailing leg.
   const free=ease(u,.64,1.48)
   v.set(mix(carX+.756,x+side*arm*.279,turn),mix(.93,.698,turn)+.156*stand,
     mix(carZ+side*.31,carZ+side*.702,turn)+side*.663*free)
 }else{
   // Outside hand finds the recess and gives the panel a shove.
   const arc=doorAngle(u)
   const free=ease(u,.32,.79)
   v.set(mix(carX+hinge-.87*cos(arc)-.103*sin(arc),x-.264,free),
     .896+.11*free-.107*stand,
     mix(carZ+side*(skin+.87*sin(arc)-.122*cos(arc)),z+side*(.44-.22*stand),free))
 }
}
