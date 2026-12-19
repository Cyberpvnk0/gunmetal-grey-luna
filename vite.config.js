import {defineConfig} from 'vite'
import ascent from './multiplayer/ascent.mjs'
import {attachCoop} from './multiplayer/coop.mjs'
import {attachArena} from './multiplayer/server.mjs'
export default defineConfig({
 plugins:[{name:'local-play',configureServer(server){
   server.middlewares.use('/api/ascent',ascent)
   if(server.httpServer){
     attachCoop(server.httpServer)
     attachArena(server.httpServer)
   }
 }}]
})
