import {body,send,get,set,setAt,range,sessionOf} from '../server/store.js'

export default async function handler(req,res){
  const token=sessionOf(req)
  const raw=token&&await get('sess:'+token)
  const s=raw?JSON.parse(raw):null
  const method=req.method||'GET'

  if(method==='POST'){
    if(!s)return send(res,401,{error:'Belum masuk'})
    const b=await body(req)
    const id=String(b.id||'').slice(0,64)
    if(!id)return send(res,400,{error:'Id dokumen wajib diisi'})
    const rows=await range('history',0,199)
    const i=rows.findIndex(x=>{try{return JSON.parse(x).id===id}catch{return false}})
    if(i<0)return send(res,404,{error:'Dokumen tidak ditemukan'})
    const r=JSON.parse(rows[i])
    if(!s.a&&(r.user!==s.n||r.d!==(s.d||'')))
      return send(res,403,{error:'Tidak berhak menandai dokumen ini'})
    if(!r.done){
      const now=await range('history',i,i)
      if(!now.length||JSON.parse(now[0]).id!==id)return send(res,409,{error:'Riwayat berubah. Coba lagi.'})
      await setAt('history',i,JSON.stringify({...r,done:true,doneAt:Date.now()}))
      await set('limit:done:'+r.d,String(Date.now()),86400)
      await set('limit:done:u:'+String(r.user||'').toLowerCase(),String(Date.now()),86400)
    }
    return send(res,200,{ok:true})
  }
  if(method!=='GET')return send(res,405,{error:'Method tidak didukung'})
  if(!raw)return send(res,401,{error:'Belum masuk'})
  if(!s.a)return send(res,403,{error:'Hanya admin yang bisa melihat riwayat'})

  const rows=(await range('history',0,199)).map(x=>{try{return JSON.parse(x)}catch{return null}}).filter(Boolean)
  const hari=t=>new Date(t+7*3600000).toISOString().slice(0,10)
  const today=hari(Date.now()),kemarin=hari(Date.now()-86400000),minggu=Date.now()-7*86400000
  const sum=f=>rows.reduce((n,r)=>n+(f(r)?Number(r.tok)||0:0),0)
  const budget=Number(process.env.TOKEN_BUDGET_HARIAN)||0
  const dipakai=sum(r=>hari(r.at)===today)
  send(res,200,{items:rows.slice(0,100),tokens:{today:dipakai,yesterday:sum(r=>hari(r.at)===kemarin),week:sum(r=>r.at>=minggu),budget,left:budget?Math.max(0,budget-dipakai):null}})
}
