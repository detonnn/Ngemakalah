import {S,ui} from '../store.js'

function skeleton(){
  const t=S.topic.trim(),L=S.type==='laprak'
  S.sec.tujuan=`Memahami konsep ${t}.\n`+(L?`Mampu menerapkan ${t} pada studi kasus praktikum.`:`Menjelaskan penerapan ${t}.`)
  if(!L)S.sec.rumusan=`Apa yang dimaksud dengan ${t}?`
}
const txt=v=>Array.isArray(v)?v.join('\n'):String(v??'')

// Kontrak: POST /api/generate -> {sec:{tujuan,teori,...}, soal:["penjelasan", ...]}
export async function generate(){
  try{
    const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:S.type,topic:S.topic,matkul:S.c.matkul||'',soal:S.soal.map(q=>({judul:q.j,deskripsi:q.d,code:q.code}))})})
    if(!r.ok)throw new Error(r.status)
    const d=await r.json()
    for(const [k,v] of Object.entries(d.sec||{}))S.sec[k]=txt(v)
    ;(d.soal||[]).forEach((t,i)=>{if(S.soal[i])S.soal[i].t=txt(t)})
    return {ok:true,msg:'Selesai. Klik teks di preview untuk mengedit, dan cek ulang daftar pustaka.'}
  }catch{
    skeleton()
    return {ok:false,msg:'API AI belum tersambung (/api/generate). Baru kerangka tujuan yang terisi; sisanya tulis manual di preview.'}
  }
}

export async function runGen(){
  ui.gen=true;ui.msg='';ui.err=false
  const r=await generate();ui.msg=r.msg;ui.err=!r.ok;ui.gen=false
}
