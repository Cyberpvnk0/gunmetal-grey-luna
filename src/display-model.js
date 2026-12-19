import * as T from 'three'
import {augment} from './augment-model.js'
import {gallery} from './close-art.js'
import {runGear} from './melee.js'
import {firearmGeometry,firearmMaterial} from './firearm-model.js'

export function displayModel(id,tone,parts=[]){
 const w=runGear[id]||runGear[0]
 if(w.cast)return augment(w)
 if(w.melee)return gallery(w.melee,w)
 const model=new T.Group()
 model.name=w.name
 const geo=firearmGeometry(w.id,parts,true)
 const mesh=new T.Mesh(geo,firearmMaterial(true))
 model.add(mesh)
 if(w.model===4){
   const twin=mesh.clone()
   mesh.rotation.z=-.07;twin.rotation.z=.07
   mesh.position.set(-.041,.036,-.052)
   twin.position.set(.041,-.036,.052)
   model.add(twin)
 }
 const center=new T.Box3().setFromObject(model).getCenter(new T.Vector3())
 for(const item of model.children)item.position.sub(center)
 return model
}
