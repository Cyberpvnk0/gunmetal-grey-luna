import {privateRooms} from '../src/private.js'
import {beats} from '../src/operations.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign,validStory,current,campaignGame,complete,objective,storyStep,residentNames} from '../src/campaign.js'
import {crew,missions,favors,finales,opening} from '../src/frequency.js'
import {bosses,assignBoss,castMove,duelStep,touches} from '../src/bosses.js'
import {Game,clear,distance,wallDist,arsenal} from '../src/game.js'
import {floorMap} from '../src/floors.js'
import {newRun} from '../src/run.js'
import {routeFor,advanceRoute} from '../src/routes.js'

const settings={blood:false,easy:false}
const restore=s=>{
  const copy=JSON.parse(JSON.stringify(s))
  assert.ok(validStory(copy))
  return copy
}
function tick(g,take=false){
  const dt=1/60
  g.real+=dt
  if(g.story.helping)g.field.target(g.hero)
  storyStep(g,dt,{take})
}

// Walk the actual collision map. Cache one route to the objective before
// retargeting the live field for the passenger's independent pathfinding.
function walkTo(g,p){
  const f=g.field,h=g.hero
  f.target(p)
  let i=f.closest(h)
  assert.ok(f.dist[i]<30000,'Unreachable in '+g.map.venueName)
  const route=[f.nodes[i]]
  while(f.dist[i]){
    i=f.links[i].find(j=>f.dist[j]===f.dist[i]-1)
    assert.notEqual(i,undefined,'No path to '+(p.label||'exit'))
    route.push(f.nodes[i])
  }
  for(const q of route){
    for(let n=0;n<9&&distance(q,h)>.001;n++){
      const step=Math.min(1,.095/distance(q,h))
      g.walk(h,(q.x-h.x)*step,(q.z-h.z)*step)
      tick(g)
    }
    assert.ok(distance(q,h)<.001,'Hit a wall in '+g.map.venueName)
  }
}

test('Every approach and alternate route can be walked, completed, saved and resumed',()=>{
  const unique=new Set()
  for(const answer of [0,1]){
    const s=newCampaign()
    for(const job of missions){
      for(const side of [...favors.flatMap((m,i)=>m.at===s.next?[i]:[]),-1]){
        const save={...s,side,scene:'job',leg:0}
        const route=routeFor(save)
        assert.ok(route.length===(side>=0?2:s.next===5?4:3))
        for(const m of route){
          const cp=restore(save)
          if(m.approach&&!unique.has(m.venue)){
            unique.add(m.venue)
            const g=campaignGame(cp,settings),q=g.story
            assert.equal(q.m.venue,m.venue)
            assert.ok(q.destination)
            assert.equal(q.tape,null)
            assert.equal(q.radio,m.intro)
            for(const [i,t] of q.tasks.entries()){
              if(q.index>i){assert.equal(t.action,'hunt');continue}
              walkTo(g,t)
              if(t.action==='secure'){
                tick(g)
                for(const e of g.foes)if(!e.offstage)g.hit(e,99999,0)
              }
              for(let k=0;k<720&&q.index===i;k++){
                for(const e of t.squad||[])if(!e.dead)g.hit(e,99999,0)
                tick(g,true)
              }
              assert.equal(q.index,i+1,t.label+' at '+g.map.venueName)
            }
            assert.equal(objective(q,g),side>=0?'Continue to '+q.destination:'Return to The Perch  ·  '+m.asset)
            walkTo(g,g.map.exit)
            assert.equal(g.finish,'won')
          }
          const before=save.leg
          assert.equal(advanceRoute(save),before<route.length-1)
        }
      }
      complete(s,answer)
    }
  }
  assert.equal(unique.size,31)
})

test('Expired relay attempts reset to the source and malformed stage indices fail validation',()=>{
  const s={...newCampaign(),scene:'job',next:3,leg:1}
  for(const leg of [-1,1.1,3,'2'])assert.equal(validStory({...s,leg}),false)
  const g=campaignGame(s,settings),q=g.story
  walkTo(g,q.target);tick(g,true)
  assert.equal(q.index,1)
  q.elapsed+=15;tick(g)
  assert.equal(q.index,0)
  tick(g,true)
  assert.equal(q.index,1)
  assert.ok(q.limit>q.elapsed)
})

test('The Perch tracks the crew before and after the betrayal and every terminal is in interaction range',()=>{
  const s=newCampaign()
  assert.equal(s.scene,'intro')
  const core=['june','ox','kit','harry']
  const milestones=[[0,[...core,'lucas']],[6,[...core,'lucas']],[7,core],[9,[...core,'inez']]]
  for(const [next,people] of milestones){
    while(s.next<next)complete(s,0)
    s.scene='base'
    const g=campaignGame(restore(s),settings)
    assert.ok(g.story.hub&&g.hero.civil)
    assert.equal(g.foes.length,0)
    assert.deepEqual(residentNames(s),people)
    assert.deepEqual(g.story.terminals.map(t=>t.key),['board','locker','record',...people])
    for(const terminal of g.story.terminals){
      walkTo(g,terminal)
      tick(g,true)
      assert.equal(g.story.request,terminal.key)
      g.story.request=null
    }
  }
})

function playJob(s,side=-1){
  const next=s.next,previous=s.guns.slice()
  s.side=side
  s.scene='job'
  const job=current(s)
  assert.equal(job,side<0?missions[next]:favors[side])
  assert.ok(residentNames(s).includes(job.giver))
  const g=campaignGame(s,settings),q=g.story
  assert.equal(g.map.venue,job.venue)
  assert.equal(g.hero.gun,s.gun)
  assert.equal(g.hero.hp,s.favors.includes(1)?120:100)
  assert.equal(q.tasks.length,beats(job).length)
  assert.ok(q.tasks.length>=2)
  assert.equal(g.items.filter(p=>p.kind==='med').length,2)
  assert.ok(g.foes.length>0)
  assert.deepEqual(g.foes.filter(p=>p.duel).map(p=>p.duel.id),job.boss==null?[]:[job.boss])
  const targets=[...q.tasks,...q.tape?[q.tape]:[]]
  for(const [i,p] of targets.entries()){
    assert.ok(clear(g.map,p.x,p.z,.46))
    assert.ok(targets.slice(i+1).every(t=>distance(p,t)>=2.8))
  }
  for(const p of [...targets,...g.foes,...g.items,g.map.exit]){
    assert.ok(g.field.dist[g.field.closest(p)]<30000,job.name)
  }
  for(const [index,p] of q.tasks.entries()){
    assert.equal(q.index,index)
    assert.ok(objective(q,g).startsWith(beats(job)[index][1]))
    walkTo(g,p)
    if(p.action==='sync'){
      // A miss must leave the tuner active and able to accept another tap.
      while(Math.abs(Math.sin((q.elapsed+1/60)*2.75))<.8)tick(g)
      tick(g,true)
      assert.equal(q.index,index)
      assert.ok(q.miss>g.real)
    }
    if(p.action==='hold'||p.action==='listen'){
      assert.ok(q.link>0&&q.link<.3)
      tick(g,true)
      assert.equal(q.index,index)
    }
    for(let i=0;i<720&&q.index===index;i++){
      for(const e of p.squad||[])if(!e.dead)g.hit(e,99999,0)
      tick(g,true)
    }
    assert.equal(q.index,index+1,job.name+' stalled at '+p.label)
    assert.equal(q.radio,p.line)
    if(p.action==='escort')assert.ok(q.helping&&q.rescue.civil)
    if(p.action==='lead'){
      assert.ok(!q.helping)
      assert.ok(distance(q.rescue,p)<3.4,'Passenger failed to arrive in '+job.name)
    }
  }
  if(side<0){
    assert.equal(q.tape.action,'tape')
    walkTo(g,q.tape)
    tick(g,true)
    assert.ok(q.banked)
    assert.equal(q.tape,null)
    assert.equal(q.radio,job.archive)
    assert.equal(s.tapes.filter(i=>i===next).length,1)
    const replay=campaignGame(restore(s),settings)
    assert.equal(replay.story.tape,null)
    assert.equal(replay.story.index,0)
  }else assert.equal(q.tape,null)
  walkTo(g,g.map.exit)
  tick(g)
  assert.equal(g.finish,'','Objectives alone opened the exit')
  if(job.boss!=null){
    assert.equal(objective(q,g),'Clear remaining hostiles')
    assert.ok(q.chief.posted&&!q.chief.dead)
    for(const enemy of g.foes)if(!enemy.duel)g.hit(enemy,100000,0)
    tick(g)
    assert.ok(!q.chief.dead&&!q.chief.posted)
    assert.equal(objective(q,g),'Face '+q.chief.duel.name)
  }
  // Exercise the normal elimination and objective gates, independently
  // from the duel timing tests below.
  for(const enemy of g.foes)g.hit(enemy,100000,0)
  assert.equal(objective(q,g),q.room?'Enter '+q.room.place:'Reach the exit')
  tick(g)
  assert.equal(g.finish,'won')
  s.scene='report'
  s.score=g.score
  assert.equal(current(restore(s)),job)
  complete(s,0)
  assert.equal(s.side,-1)
  if(side<0){
    assert.equal(s.next,next+1)
    assert.ok(arsenal[job.gun])
    assert.deepEqual(s.guns,[...previous,job.gun])
    s.gun=job.gun
  }else{
    assert.equal(s.next,next)
    assert.deepEqual(s.guns,previous)
    assert.equal(s.favors.at(-1),side)
  }
  assert.equal(s.scene,s.next===12?'finale':'base')
  return restore(s)
}

test('All twelve missions and three optional jobs play through with escorts, tapes, retries and locker rewards',()=>{
  let s=newCampaign()
  assert.equal(missions.length,12)
  assert.equal(new Set(missions.map(m=>m.venue)).size,12)
  assert.equal(favors.length,3)
  for(let i=0;i<12;i++){
    for(const [id,f] of favors.entries())if(f.at===i)s=playJob(s,id)
    s=playJob(s)
  }
  assert.deepEqual(s.favors,[0,1,2])
  assert.deepEqual(s.tapes,missions.map((_,i)=>i))
  assert.equal(s.guns.length,13)
  assert.equal(finales(s).length,4)
  assert.ok(s.score>0)
})

test('A cleared map still requires mission tasks, and the optional tape never blocks completion',()=>{
  const s={...newCampaign(),scene:'job'},g=campaignGame(s,settings)
  for(const p of g.foes)g.hit(p,100000,0)
  walkTo(g,g.map.exit)
  assert.equal(g.finish,'')
  for(const p of g.story.tasks){
    walkTo(g,p)
    for(let i=0;i<300&&g.story.target===p;i++)tick(g,true)
  }
  tick(g)
  assert.equal(g.story.chief.dead,true,'A defeated guard must never respawn')
  walkTo(g,g.map.exit)
  assert.equal(g.finish,'won')
  assert.deepEqual(s.tapes,[])
})

test('Crew job rewards affect live Focus recovery, mission health and reload speed',()=>{
  function progress(favors){
    const s={...newCampaign(),scene:'job',next:7,favors}
    const g=campaignGame(s,settings)
    g.focus=0
    g.ammo[g.hero.gun]=1
    g.reload()
    const start=g.hero.reload
    g.step(.05,{x:0,z:0})
    return [g.focus,g.hero.maxHp,g.hero.reload-start]
  }
  const before=progress([]),after=progress([0,1,2])
  for(const [i,ratio] of [1.25,1.2,1.2].entries()){
    assert.ok(Math.abs(after[i]/before[i]-ratio)<1e-8)
  }
})

test('All sixteen decision paths, crew gates and recording thresholds expose exactly four possible endings',()=>{
  const speakers=new Set(),ends=new Set()
  function dialogue(lines){
    for(const text of lines){
      const [role,words]=text.split('|')
      assert.ok(crew[role]&&words?.trim(),text)
      speakers.add(role)
    }
  }
  dialogue(opening)
  for(const room of privateRooms)dialogue(room.lines)
  for(const m of [...missions,...favors]){
    dialogue([...m.scenes,...(m.briefing||[]),...m.report,...m.tasks.map(t=>t[2])])
    if(m.archive)dialogue([m.archive])
    if(m.question){
      assert.equal(m.question.length,5)
      assert.notEqual(m.question[1],m.question[2])
      dialogue(m.question.slice(3))
    }
  }
  const questions=missions.flatMap((m,i)=>m.question?[i]:[])
  assert.deepEqual(questions,[0,2,5,9])
  for(let mask=0;mask<16;mask++){
    const s=newCampaign()
    for(let i=0;i<missions.length;i++){
      const answer=(mask>>questions.indexOf(i))&1
      complete(s,answer)
      if(questions.includes(i))assert.equal(s.answers[i],answer)
    }
    assert.equal(s.scene,'finale')
    assert.equal(Object.keys(s.answers).length,4)
    for(const tapeCount of [0,7,8,12])for(const jobs of [[],[0,1],[0,1,2]]){
      s.tapes=Array.from({length:tapeCount},(_,i)=>i)
      s.favors=jobs
      const options=finales(restore(s)),names=options.map(o=>o[1])
      assert.deepEqual(names.slice(0,2),['The cost of a name','Under oath'])
      assert.equal(names.includes('Safe passage'),(mask&3)===0)
      assert.equal(names.includes('The other shareholders'),tapeCount>=8&&jobs.length===3)
      for(const [i,o] of options.entries()){
        ends.add(o[1])
        dialogue(o.slice(2))
        const saved=restore({...s,scene:'credits',ending:i})
        assert.deepEqual(finales(saved)[saved.ending],o)
      }
    }
  }
  assert.equal(ends.size,4)
  assert.deepEqual([...speakers].sort(),Object.keys(crew).sort())
})

test('A malformed checkpoint cannot supply dialogue text, illegal IDs, duplicate rewards or a missing ending',()=>{
  const start=newCampaign(),pending=restore(start)
  assert.equal(validStory(null),false)
  for(const bad of [
    {gun:999,guns:[999]}, {gun:'0',guns:['0']},{guns:[0,0]},{guns:[0,-1]},
    {gun:1},{score:'100'},{answers:null},{spoken:[]},{tapes:[1]},{favors:[0]},
    {scene:'credits',ending:0},{scene:'finale'},{scene:'report',side:2},{side:0},
    {scene:'job',side:-2},{scene:'job',side:99},{scene:'job',side:'0'},
    {answers:{0:0}},{spoken:{ox0:'<tag>'}},{ending:0},{scene:'base',next:12}
  ])assert.equal(validStory({...start,...bad}),false,JSON.stringify(bad))
  pending.scene='job'
  pending.tapes.push(0)
  restore(pending)
  complete(pending,0)
  pending.spoken.ox0=true
  restore(pending)
  for(const answers of [{0:'<tag>'},{0:'0'},{0:2},{0:null},{1:0},{'00':1},{constructor:1}]){
    assert.equal(validStory({...pending,answers}),false)
  }
  while(pending.next<12)complete(pending,1)
  const credits={...pending,scene:'credits',ending:1}
  restore(credits)
  for(const corrupt of [{ending:-1},{ending:2},{ending:'0'},{ending:1.2},
    {favors:[0,0,1]},{favors:[3]},{tapes:[0,0]},{tapes:[12]},{tapes:['0']}]) {
    assert.equal(validStory({...credits,...corrupt}),false)
  }
})

// The simulation checks the exact same markers that the camera displays.
// Use a small empty stage to isolate move timing from pursuit, cover and
// post-hit invulnerability. The real wall ray is still used for beams.
function duel(id,opts={}){
  const events=[],hits=[]
  const g={
    hero:{x:1,z:3},map:{walls:[],bossId:id},easy:!!opts.easy,run:opts.run,
    emit:type=>events.push(type),hit:(who,power)=>hits.push({who,power})
  }
  const p={x:0,z:0,hp:100,maxHp:100}
  const b=assignBoss(g,p)
  const move=(_,actor,x,z)=>{actor.x+=x;actor.z+=z}
  const step=(visible=true,d=distance(g.hero,p))=>duelStep(g,p,1/60,visible,d,10,wallDist,move)
  return {g,p,b,step,events,hits}
}

function samples(m){
  if(m.r!=null){
    assert.ok(Number.isFinite(m.hole)&&m.r>m.hole&&m.hole>=0)
    const pt=r=>({x:m.x+r,z:m.z})
    if(m.hole>0)assert.equal(touches(m,pt(0)),false,'Center of a ring must be safe')
    return [pt((m.hole+m.r)/2),pt(m.r+.01)]
  }
  assert.ok(m.w>0&&m.len>0&&Number.isFinite(m.a))
  const sin=Math.sin(m.a),cos=Math.cos(m.a)
  const pt=(along,across)=>({x:m.x+along*sin+across*cos,z:m.z+along*cos-across*sin})
  assert.equal(touches(m,pt(-.01,0)),false)
  assert.equal(touches(m,pt(m.len+.01,0)),false)
  return [pt(m.len/2,m.w-.01),pt(m.len/2,m.w+.01)]
}

test('All twelve bosses have distinct openings and schedule their whole decks across three phases',()=>{
  assert.equal(bosses.length,12)
  const openings=new Set(),patterns=new Set()
  for(const {id,deck} of bosses){
    const {p,b,step,events,hits}=duel(id)
    assert.equal(b.id,id)
    assert.equal(new Set(deck).size,3)
    for(let i=0;i<60;i++)step(false)
    assert.equal(b.cycle,0)
    step(true,12)
    assert.equal(b.cycle,0)
    const moves=new Set()
    for(const hp of [100,60,26]){
      p.hp=hp
      const phase=hp===100?1:hp===60?2:3
      for(let i=0;i<(phase===1?2:3);i++){
        const cycle=b.cycle,n=hits.length
        for(let t=0;t<120&&b.cycle===cycle;t++)step()
        assert.equal(b.cycle,cycle+1)
        assert.equal(b.phase,phase)
        assert.ok(b.marks.length)
        assert.equal(hits.length,n,'Hit occurred before warning')
        if(!cycle){
          assert.equal(b.active,deck[0])
          openings.add(JSON.stringify(b.marks))
        }
        for(const m of b.marks)assert.ok(m.total>.8&&m.life>0&&m.delay>=-1/60)
        moves.add(b.active)
        patterns.add(b.active)
        // The current cast must resolve even if the target leaves sight.
        for(let t=0;t<300&&(b.marks.length||b.charge);t++)step(false)
        assert.ok(!b.charge&&!b.marks.length&&b.wait>0)
        assert.equal(b.cycle,cycle+1)
      }
    }
    assert.deepEqual([...moves].sort(),[...deck].sort())
    assert.equal(events.filter(t=>t==='warning').length,8)
    assert.ok(events.includes('discharge'))
  }
  assert.equal(openings.size,12)
  assert.equal(patterns.size,15)
})

test('Every warning shape hits once on expiry, misses outside and leaves the inside of rings safe',()=>{
  for(const {id,deck} of bosses)for(const action of deck){
    const {g,p,b,step,hits}=duel(id)
    b.phase=3
    castMove(g,p,action,wallDist)
    const marks=b.marks.slice()
    for(const original of marks){
      assert.ok([original.x,original.z,original.delay,original.total,original.weight].every(Number.isFinite))
      const [inside,outside]=samples(original)
      assert.ok(touches(original,inside))
      assert.equal(touches(original,outside),false)
      for(const target of [inside,outside]){
        b.charge=null
        // Freeze the marked position for the geometry test. The delayed
        // re-targeting behavior of Echo is exercised independently below.
        const m={...original,snapshot:false}
        b.marks=[m]
        Object.assign(g.hero,target)
        hits.length=0
        for(let t=0;t<240&&m.life>0;t++){
          assert.equal(hits.length,0,action+' connected early')
          step(false)
        }
        assert.ok(m.life<=0)
        const count=target===inside?1:0
        assert.equal(hits.length,count,action)
        if(count){
          assert.equal(hits[0].who,g.hero)
          assert.equal(hits[0].power,10*m.weight)
        }
        for(let t=0;t<55;t++)step(false)
        assert.equal(hits.length,count,'Repeated '+action)
      }
    }
  }
})

test('Delayed pulses lock once, wall-clipped beams stop at cover and Story assist extends the warning',()=>{
  const {g,b,p,step}=duel(9)
  castMove(g,p,'echo',wallDist)
  const delayed=b.marks.find(m=>m.snapshot)
  g.hero.x=4
  while(delayed.delay>0)step()
  assert.equal(delayed.x,4)
  g.hero.x=-4
  step()
  assert.equal(delayed.x,4)
  for(const easy of [false,true]){
    const stage=duel(5,{easy})
    stage.g.map.walls=[{l:-1,r:1,t:2,b:3}]
    stage.g.hero.x=0
    castMove(stage.g,stage.p,'rush',wallDist)
    const m=stage.b.marks[0]
    assert.equal(m.len,2)
    assert.equal(touches(m,stage.g.hero),false)
    assert.equal(m.total,easy?1.38:1.14)
  }
})

test('Endless rotates all twelve headliners every five floors before adding remixed attacks',()=>{
  const route=[]
  for(let i=0;i<12;i++){
    const run={...newRun(312),floor:5*(i+1)}
    const g=new Game(floorMap(run),{run})
    const duelists=g.foes.filter(p=>p.duel)
    assert.equal(duelists.length,1)
    route.push(duelists[0].duel.id)
    assert.equal(duelists[0].duel.remix,0)
  }
  assert.equal(new Set(route).size,12)
  for(const [i,id] of route.entries()){
    let previous=0
    for(let cycle=0;cycle<3;cycle++){
      const run={...newRun(312),floor:5*(i+1)+cycle*60}
      const {b,p,g}=duel(undefined,{run})
      assert.equal(b.id,id)
      assert.equal(b.remix,cycle)
      b.phase=2
      castMove(g,p,b.deck[0],wallDist)
      assert.ok(b.marks.length>previous)
      previous=b.marks.length
    }
  }
  assert.notEqual(duel(undefined,{run:{...newRun(313),floor:5}}).b.id,route[0])
})
