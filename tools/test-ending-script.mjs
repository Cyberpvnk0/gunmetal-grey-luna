import test from 'node:test'
import assert from 'node:assert/strict'
import {endingScript,endingDuration} from '../src/ending-script.js'
import {finales,crew} from '../src/frequency.js'

test('Ending films reflect all sixteen answer histories and both optional broadcasts',()=>{
  const variants=Array.from({length:4},()=>new Set())
  for(let mask=0;mask<16;mask++){
    const answers={0:mask&1,2:mask>>1&1,5:mask>>2&1,9:mask>>3&1}
    for(const nt of [7,8])for(const nf of [2,3]){
      const s={answers,tapes:Array.from({length:nt},(_,i)=>i),favors:[0,1,2].slice(0,nf)}
      const expected=['record','witness']
      if(!(mask&3))expected.push('crossing')
      if(nt===8&&nf===3)expected.push('tape')
      const films=finales(s).map((reel,ending)=>{
        const movie=endingScript({...s,ending})
        assert.equal(movie.title,reel[1])
        const cues=movie.cues
        assert.equal(cues.length,6)
        assert.equal(cues[0].who+'|'+cues[0].words,reel[3])
        assert.equal(cues[5].who+'|'+cues[5].words,reel[4])
        for(const [i,cue] of cues.entries()){
          assert.ok(crew[cue.who])
          assert.ok(cue.start>(cues[i-1]?.end??0))
          assert.ok(cue.start+cue.voice.duration/cue.pace<cue.end)
          assert.ok(cue.end<endingDuration)
          if(i>=1&&i<=4)variants[i-1].add(cue.words)
        }
        return movie.id
      })
      assert.deepEqual(films,expected)
    }
  }
  assert.deepEqual(variants.map(s=>s.size),[2,2,2,2])
})
