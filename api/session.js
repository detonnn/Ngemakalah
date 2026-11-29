import {randomBytes,timingSafeEqual} from 'node:crypto'
import {body,send,get,set,del,sessionOf} from '../server/store.js'

export default async function handler(req,res){
  const method=req.method||'GET'
  const token=sessionOf(req)

  if(method==='GET'){
    const raw=token&&await get('sess:'+token)
    if(!raw)return send(res,401,{error:'Belum masuk'})
    const s=JSON.parse(raw)
    return send(res,200,{name:s.n,admin:!!s.a})
  }
  if(method==='DELETE'){
    if(token)await del('sess:'+token)
    return send(res,200,{ok:true})
  }
  if(method!=='POST')return send(res,405,{error:'Method tidak didukung'})

  const b=await body(req)
  const t=randomBytes(24).toString('hex')

  if('adminPassword' in b){
    // Password dev default hanya dipakai saat tidak production; production wajib ADMIN_PASSWORD.
    const pwd=process.env.ADMIN_PASSWORD||(process.env.NODE_ENV!=='production'?'admin':'')
    const ip=String(req.headers?.['x-forwarded-for']||req.socket?.remoteAddress||'?').split(',')[0].trim(),rk='rl:admin:'+ip
    const fails=Number(await get(rk))||0
    if(fails>=5)return send(res,429,{error:'Terlalu banyak percobaan. Coba lagi sekitar 15 menit.'})
    const x=Buffer.from(String(b.adminPassword)),y=Buffer.from(pwd)
    if(!pwd||x.length!==y.length||!timingSafeEqual(x,y)){await set(rk,String(fails+1),900);return send(res,401,{error:'Password admin salah'})}
    await del(rk)
    await set('sess:'+t,JSON.stringify({n:'admin',a:true}),7*86400)
    return send(res,200,{token:t,name:'admin',admin:true})
  }

  const name=String(b.name||'').trim().slice(0,40),device=String(b.deviceId||'').slice(0,100)
  if(!name||!device)return send(res,400,{error:'Nama dan ID perangkat wajib diisi'})
  await set('sess:'+t,JSON.stringify({n:name,d:device,a:false}),30*86400)
  return send(res,200,{token:t,name,admin:false})
}
