import {send,get,range,sessionOf} from '../server/store.js'

export default async function handler(req,res){
  const token=sessionOf(req)
  const raw=token&&await get('sess:'+token)
  if(!raw)return send(res,401,{error:'Belum masuk'})
  const s=JSON.parse(raw)
  if(!s.a)return send(res,403,{error:'Hanya admin yang bisa melihat riwayat'})

  const rows=await range('history',0,99)
  send(res,200,{items:rows.map(x=>{try{return JSON.parse(x)}catch{return null}}).filter(Boolean)})
}
