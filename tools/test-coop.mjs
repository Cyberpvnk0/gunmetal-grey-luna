import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Vector3} from 'three'
import {newCampaign,campaignGame} from '../src/campaign.js'
import {setParty} from '../src/party.js'
import {collectEvents,packRoom,mirror} from '../src/coop-state.js'

test('Host bone caches stay local when a guest mirrors a prologue knockout',()=>{
 const save={...newCampaign('hard'),scene:'prologue'}
 const host=campaignGame(save,{blood:true})
 const roster=[{id:0,name:'Ro'},{id:1,name:'Brook'}]
 setParty(host,roster)
 const foe=host.foes[0]
 host.hit(foe,9999,1)
 // The host renderer attaches scratch Three objects to the same cut
 // referenced by the death event and the actor state. A JSON round trip
 // would turn them into plain objects without .copy or .set methods.
 const info={part:'waist',side:1,duration:.5,yaw:1}
 foe.cuts.splice(0,foe.cuts.length,{...info,socket:new Vector3(),end:new Vector3(),
   upperQ:new Quaternion(),lowerQ:new Quaternion()})
 const events=[]
 collectEvents(host,events)
 const wire=JSON.parse(packRoom(host,4,{mode:'play'},events))
 const guest=mirror(wire,null,roster,1,{blood:true})
 assert.deepEqual(guest.foes[0].cuts,[info])
 assert.deepEqual(guest.events.find(e=>e.type==='death').cuts,[info])
 assert.ok(foe.cuts[0].socket.isVector3)
 assert.ok(foe.cuts[0].upperQ.isQuaternion)
})
