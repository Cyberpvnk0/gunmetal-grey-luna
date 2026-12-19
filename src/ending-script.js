import {finales} from './frequency.js'
import {phrasing} from './dialogue.js'

const reels={
 'The cost of a name':{id:'record',place:'Northlight Inquiry  /  One month later',time:'06:09 AM',color:'#ff767d',lead:'inez'},
 'Under oath':{id:'witness',place:'Centre Street  /  One month later',time:'09:12 AM',color:'#f8c784',lead:'inez'},
 'Safe passage':{id:'crossing',place:'East River  /  One month later',time:'06:03 AM',color:'#67e7ef',lead:'ox'},
 'The other shareholders':{id:'tape',place:'Hale International  /  One month later',time:'06:22 AM',color:'#ff9f70',lead:'june'}
}
const messages=[
 [0,'ox|Moved the clerk in Sunday. Six flights. My back’s still out.','ox|The clerk testified for six hours. Didn’t look down once.'],
 [2,'inez|Six more families came by from the docks. We need more chairs.','inez|Dad traced Rosa’s payment to Zurich. He’s fishing out his passport.'],
 [5,'kit|Jamie’s mom let me wind his watch. Still fifteen minutes fast.','kit|Caldwell gave me the watch to take over to Jamie’s mom.'],
 [9,'june|Harry resigned on Friday. He was in before me on Monday.','ro|Harry asked me to hold his coffee while he took the oath.']
]
export const endingDuration=40
export function endingScript(s){
 const [,title,,verdict,coda]=finales(s)[s.ending]
 const reel=reels[title]
 const line=(start,end,text)=>{
   const [who,words]=text.split('|')
   const voice=phrasing(words,who)
   // Fit long phrases to the shot, leaving room to close on a breath.
   const pace=Math.max(1,voice.duration/(end-start-.15))
   return {start,end,who,words,voice,pace}
 }
 const cues=[line(3.35,9.85,verdict)]
 for(const [i,[index,a,b]] of messages.entries()){
   const start=10.1+i*4.96
   cues.push(line(start,start+4.71,s.answers[index]===1?b:a))
 }
 cues.push(line(30,35.44,coda))
 return {...reel,title,cues}
}
