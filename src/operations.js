// Additional bays use the same solid geometry as each venue. The two
// thresholds and interior furniture belong to the mission, never Endless.
const wings={
 0:['FERRY RAMP','--..- c.|.b d.|.c -..--'],
 4:['RELAY DECK','-.--- a.b.d c.d.b ---.-'],
 6:['TOW YARD','---.. a.b.a c.b.d ..---'],
 7:['GLASSHOUSE','++..+ b...b c.d.a +..++'],
 9:['COLD STORAGE','--.-- a.|.a a.|.a ..---'],
 11:['THIRD CAR','-..-- a...b b...a --..-'],
 15:['BINDERY','..--- b.|.a c.|.b ---..'],
 16:['LOT 17','+...+ b...a .c.c. ++..+'],
 17:['COLD CHAIN','--..- d.a.d c..cb -.---'],
 19:['LOCKER ROOM','--.-- b...b d.c.d -..--'],
 20:['MAST ACCESS','---.. d.|.c b.|.d ..---'],
 25:['OUTBOUND','-.--- a..bc a.c.d ---.-'],
 26:['COURTYARD','--..- d.c.a b.|.b -..--'],
 27:['NORTHBOUND','-..-- c...b a..dc --..-'],
 28:['B STUDIO','++..+ a.a.a d.b.c +..++'],
 33:['WEIGH STATION','---.. d.a.d b...c ..---'],
 36:['RETURN LINE','-..-- a.|.a b.|.c --..-'],
 43:['GATE 14','--..- c.a.c b.d.b -..--'],
 44:['DEAD LETTERS','..--- a.a.b a.c.d ---..'],
 46:['PRIVATE TABLES','-...- b.a.b d...c --..-'],
 49:['MAIN BUS','--..- c.a.c b...a -..--'],
 50:['WEST GALLERY','---.. a.|.a b.|.b ..--- c...d .#.#. ++..+ a...a'],
 21:['STRONG ROOM','--.-- a...a c.b.c -..-- b.|.b d.|.d --..- c...a'],
 40:['PIER FOUR','..--- a.b.a c...a ---.. d.c.d b.#.b -..-- a...c'],
 51:['PRIVATE DINING','-..-- a.a.a d.|.d --..- b...c a.b.a ++..+ d...b'],
 35:['BACKSTAGE','++..+ b.c.b a...d -.--- d...a .#.#. ---.- c...b'],
 52:['ORCHESTRA PIT','--.-- a...a c.b.c -..-- d...b c...c --..- a.#.b'],
 53:['BOARD ACCESS','-.--- a.a.a b.|.b ---.- c...d b.b.b ++..+ d...c'],
 5:['CHAMBERS','--..- a...a b.c.b -..-- d.|.d c.|.c --.-- b...b'],
 45:['WINTER GARDEN','++..+ d.b.d a...a ---.. c...d d.#.d ..--- a...b'],
 47:['NORTH STACK','---.. d.b.d a.|.a ..--- d...d b.c.b --.-- a...b'],
 54:['QUIET CAR','--.-- a...b b...a --.-- b...b a...a --.-- b...a'],
 55:['PRESIDENTIAL','--..- a.b.a d...d -.--- b.|.b c.|.c ---.- a...a']
}
export function extend(v){
 const spec=wings[v.index]
 if(!spec)return v
 const [wing,plan]=spec,rows=plan.split(' ')
 return {...v,wing,d:v.d+rows.length*6,rows:[...v.rows.slice(0,4),...rows,...v.rows.slice(4)]}
}

const hunt=(label,line)=>['hunt',label,line]
const stand=(label,line)=>['stand',label,line]
const passenger=(who,where,start,end)=>[['escort',who,start],['lead',where,end]]
// Insert beats on the correct side of the handoff. Timed runs always keep
// their start and finish adjacent so a miss can be retried in place.
export function beats(m){
 const [a,b,c]=m.tasks
 const v=m.venue
 if(!m.approach){
   if(m.boss==null)return m.tasks
   const checkpoint=[
     hunt('Stop Ward’s gallery detail','june|I’ve got the book. They’d taped it to the back of the horse.'),
     stand('Protect the auditors’ vote','harry|Three in favor. Edna, for God’s sake, raise your hand.'),
     hunt('Intercept the second buyer’s escort','kit|Both crews brought money. Nobody brought a truck.'),
     hunt('Clear the supper club back stairs','june|I’m still at the table. Come get me.'),
     stand('Keep the last carriage connected','kit|Dog’s through. Give me your hand, ma’am.'),
     hunt('Cut off the booth crew','kit|Leon’s still here. See the guy pretending to fix the speakers?'),
     stand('Keep the musicians’ passage open','ox|Last one out is carrying a cello. Hold the doors.'),
     hunt('Break the cordon around the lift','june|I can get him in now. Keep the car here.'),
     hunt('Stop the deputy’s retrieval team','aaron|That’s my old unit. What the hell did he tell them?'),
     stand('Protect the archive during the count','inez|I’ve got forty. Alex, your folder’s missing.'),
     hunt('Isolate the summit floor','june|Rosa’s gone. Vincent stayed behind.'),
     stand('Keep the evacuation lift running','aaron|Hold it, I’ve got a stroller caught in the door.')]
   return m.tasks[0][0]==='escort'?[a,b,checkpoint[m.boss],c]:[a,checkpoint[m.boss],b,c]
 }
 switch(v){
 case 16:return [a,b,hunt('Stop the men following Dominic','kit|Little change of plan. I’m taking the painting with me.')]
 case 46:return [a,b,hunt('Get Dominic past Rosa’s detail','kit|She kissed me on the cheek. I should’ve known.') ]
 case 20:return [hunt('Break through to the garden','ox|I see you from the next roof. Keep coming.'),a,b]
 case 44:return [a,hunt('Stop the collection crew','harry|One of those envelopes has my handwriting on it.'),b]
 case 15:return [stand('Protect the running press','harry|Page sixteen. We’re nearly there.'),b,...passenger('Find the night printer','Get him to the union car','ro|He wants to come with us.','harry|Good. We’ll need him at the vote.')]
 case 17:return [hunt('Catch the men dumping the cargo','ox|One crate left. Get the numbers off it.'),['use','Lift the false bottom',a[2]],b]
 case 33:return [hunt('Clear the scales for Dominic','kit|Wait for my signal before you punch in.'),a,b]
 case 26:return [a,b,...passenger('Find the tailor','Lead him across the courtyard','june|He didn’t sign up for this. Bring him.','june|He remembered you. Apparently you still owe him for a pair of trousers.')]
 case 28:return [a,stand('Keep the recording alive','kit|I hear it now. That’s the studio phone ringing.'),b]
 case 19:return [hunt('Draw the doormen away from Jonathan','ox|Good. The guy I need is still in the ring.'),a,b]
 case 6:return [stand('Hold the tow lift for Jonathan',a[2]),hunt('Stop the impound crew','ox|Bike’s loose. Turn it round.'),b]
 case 25:return [a,hunt('Recover the courier’s satchel','aaron|Check the lining. It’s in there.'),b]
 case 9:return [a,hunt('Stop the payroll purge team','lucas|Hey, leave the blue racks alone. That’s our copy.'),b]
 case 11:return [a,...passenger('Find the conductor','Bring the conductor to Caldwell','aaron|He saw who dropped the docket.','aaron|He’s willing to testify.'),b]
 case 7:return [hunt('Break the greenhouse cordon','kit|Someone’s here for our flowers.'),['use','Read the ribbon on Rosa’s order',a[2]],b]
 case 49:return [hunt('Clear the generator hall','inez|I’m at the first panel. Ready?'),a,b]
 case 43:return [a,...passenger('Reach the stranded driver','Get the driver to gate fourteen','kit|He went back to get somebody’s suitcase.','aaron|All right. Start her up.'),stand('Cover the departing bus',b[2])]
 case 27:return [stand('Keep the express on this track','ox|Switch is yours. Start it when you’re ready.'),a,b]
 case 36:return [a,hunt('Break through the steam plant','kit|The lift’s still moving. I’ll meet you downstairs.'),b]
 case 4:return [a,stand('Keep the line to Elena open',b[2])]
 case 0:return [a,b,stand('Cover the ferry’s departure','aaron|They’re clear of the dock.')]
 default:return m.tasks
 }
}
