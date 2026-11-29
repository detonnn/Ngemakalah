import {defineConfig,loadEnv} from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import session from './api/session.js'
import generate from './api/generate.js'
import history from './api/history.js'

export default defineConfig(({mode})=>{
  Object.assign(process.env,loadEnv(mode,process.cwd(),''))
  const api=[
    ['/api/session',session],['/api/generate',generate],['/api/history',history]
  ]
  return {plugins:[vue(),tailwindcss(),{
    name:'api-dev',
    configureServer(s){for(const [path,handler] of api)s.middlewares.use(path,(req,res)=>handler(req,res))}
  }]}
})
