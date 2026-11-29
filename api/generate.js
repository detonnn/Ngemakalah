// Vercel serverless. Set env GROQ_API_KEY (gratis di console.groq.com/keys),
// UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, dan ADMIN_PASSWORD.
import {randomUUID} from 'node:crypto'
import {body,send,get,set,ttl,push,trim,sessionOf} from '../server/store.js'

export default async function handler(req,res){
  if(req.method!=='POST')return send(res,405,{error:'Method tidak didukung'})

  const token=sessionOf(req)
  let sess=null
  if(token){
    const raw=await get('sess:'+token)
    if(!raw)return send(res,401,{error:'Sesi admin berakhir. Silakan masuk lagi.'})
    sess=JSON.parse(raw)
  }
  const b=await body(req)
  if(!sess){
    const n=String(b.user||'').trim().slice(0,40),d=String(b.deviceId||'').slice(0,100)
    if(!n||!d)return send(res,401,{error:'Isi nama dulu.'})
    sess={n,d,a:false}
  }
  const {type,topic,matkul,soal=[],doc=null,fm=null}=b
  const key=process.env.GROQ_API_KEY
  if(!key)return send(res,500,{error:'GROQ_API_KEY belum diset'})

  if(!sess.a){
    const k='limit:'+(sess.d||token)
    if(await get(k))return send(res,429,{error:'Sudah menyusun dokumen dalam 24 jam terakhir.',retryAfter:await ttl(k)})
    await set(k,String(Date.now()),86400,true)
  }

  const laprak=type==='laprak'
  const keys=laprak?'tujuan (satu poin per baris), teori, kendala, kesimpulan, saran, pustaka':'latar, rumusan, tujuan (satu poin per baris), kesimpulan, saran, pustaka'
  const prompt=`Tulis ${laprak?'laporan praktikum':'makalah'} berbahasa Indonesia baku untuk mata kuliah "${matkul}" dengan topik "${topic}".
Balas HANYA JSON: {"sec":{${keys}},"soal":[...]}. Semua nilai berupa string.
"soal" berisi ${soal.length} string, urut sesuai input: ${laprak?'penjelasan singkat cara kerja program berdasarkan source code':'isi pembahasan sub-bab'}.
Daftar pustaka: satu referensi per baris, hanya buku/sumber yang benar-ada dan kamu yakin; kalau ragu, kosongkan.
Input: ${JSON.stringify(soal)}`
  try{
    const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},body:JSON.stringify({model:'llama-3.3-70b-versatile',response_format:{type:'json_object'},messages:[{role:'user',content:prompt}]})})
    if(!r.ok)return send(res,502,{error:await r.text()})
    const d=JSON.parse((await r.json()).choices[0].message.content)
    await push('history',JSON.stringify({id:randomUUID(),at:Date.now(),user:sess.n,admin:!!sess.a,type,topic,matkul,doc,fm}))
    await trim('history',0,199)
    send(res,200,d)
  }catch(e){
    send(res,502,{error:'Respons AI bukan JSON valid: '+e.message})
  }
}
