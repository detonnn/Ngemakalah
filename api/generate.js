// Vercel serverless. Set env GROQ_API_KEY (gratis di console.groq.com/keys),
// UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, dan ADMIN_PASSWORD.
import {randomUUID} from 'node:crypto'
import {body,send,get,set,del,ttl,push,trim,sessionOf} from '../server/store.js'

export default async function handler(req,res){
  if(req.method!=='POST')return send(res,405,{error:'Method tidak didukung'})

  const token=sessionOf(req)
  if(!token)return send(res,401,{error:'Belum masuk. Isi nama dulu.'})
  const raw=await get('sess:'+token)
  if(!raw)return send(res,401,{error:'Sesi berakhir. Silakan masuk lagi.'})
  const sess=JSON.parse(raw)
  const b=await body(req)
  const {type,doc=null,fm=null}=b
  const topic=String(b.topic||'').slice(0,300),matkul=String(b.matkul||'').slice(0,120)
  const soal=Array.isArray(b.soal)?b.soal.slice(0,30):[]
  const key=process.env.GROQ_API_KEY
  if(!key)return send(res,500,{error:'GROQ_API_KEY belum diset'})

  // shortcut: user login tanpa akun, nama ikut jadi identitas kuota supaya ganti akun tidak mengulang generate
  const dev=sess.d||token,uname=String(sess.n||'').toLowerCase()
  const limits=sess.a?[]:['limit:'+dev,'limit:u:'+uname]
  const locks=sess.a?[]:['limit:done:'+dev,'limit:done:u:'+uname]
  const release=ks=>Promise.all(ks.map(k=>del(k).catch(()=>{})))
  let held=[]
  try{
    for(const k of [...locks,...limits]){
      if(await get(k)){await release(held);return send(res,429,{error:'Sudah menyusun dokumen dalam 24 jam terakhir.',retryAfter:await ttl(k)})}
    }
    for(const k of limits){
      if(await set(k,String(Date.now()),86400,true)!=='OK'){await release(held);return send(res,429,{error:'Sudah menyusun dokumen dalam 24 jam terakhir.',retryAfter:await ttl(k)})}
      held.push(k)
    }
  }catch(e){
    await release(held)
    return send(res,502,{error:'Gagal menyiapkan kuota: '+String(e.message||e).slice(0,160)})
  }
  let sukses=false

  const laprak=type==='laprak'
  const keys=laprak?'tujuan (satu poin per baris), teori, kendala, kesimpulan, saran, pustaka':'latar, rumusan, tujuan (satu poin per baris), kesimpulan, saran, pustaka'
  const prompt=`Tulis ${laprak?'laporan praktikum':'makalah'} berbahasa Indonesia baku untuk mata kuliah "${matkul}" dengan topik "${topic}".
Balas HANYA JSON: {"sec":{${keys}},"soal":[...]}. Semua nilai berupa string.
"soal" berisi ${soal.length} string, urut sesuai input: ${laprak?'penjelasan singkat cara kerja program berdasarkan source code':'isi pembahasan sub-bab'}.
Daftar pustaka: satu referensi per baris, hanya buku/sumber yang benar-benar ada dan kamu yakin; kalau ragu, kosongkan.
Input: ${JSON.stringify(soal)}`
  try{
    const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},body:JSON.stringify({model:'openai/gpt-oss-120b',response_format:{type:'json_object'},messages:[{role:'user',content:prompt}]})})
    if(!r.ok){const e=await r.text();await release(held);return send(res,502,{error:String(e).slice(0,160)})}
    const g=await r.json()
    const ai=JSON.parse(g.choices[0].message.content)
    const asText=v=>Array.isArray(v)?v.join('\n'):String(v??'')
    const base=doc&&typeof doc==='object'&&!Array.isArray(doc)?doc:{type,c:{matkul},topic,soal:soal.map(q=>({j:q.judul||'',d:q.deskripsi||'',code:q.code||'',imgs:[],t:''}))}
    const saved={...base,sec:{...(base.sec||{}),...(ai.sec||{})},soal:(base.soal||[]).map((q,i)=>({...q,t:asText(ai.soal?.[i]??q.t)}))}
    const id=randomUUID()
    await push('history',JSON.stringify({id,at:Date.now(),user:sess.n,admin:!!sess.a,type,topic,matkul,tok:Number(g.usage?.total_tokens)||0,d:sess.d||'',done:false,doc:saved,fm}))
    await trim('history',0,199)
    sukses=true
    send(res,200,{...ai,id})
  }catch(e){
    if(!sukses)await release(held)
    send(res,502,{error:'Respons AI bukan JSON valid: '+e.message})
  }
}
