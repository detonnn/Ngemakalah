import {S,FM,ui,auth} from '../store.js'
import {clearSession,ensureSession} from './auth.js'

function skeleton(){
  const t=S.topic.trim(),L=S.type==='laprak'
  S.sec.tujuan=`Memahami konsep ${t}.\n`+(L?`Mampu menerapkan ${t} pada studi kasus praktikum.`:`Menjelaskan penerapan ${t}.`)
  if(!L)S.sec.rumusan=`Apa yang dimaksud dengan ${t}?`
}
const txt=v=>Array.isArray(v)?v.join('\n'):String(v??'')
function snapshot(){
  const d=JSON.parse(JSON.stringify({type:S.type,c:S.c,topic:S.topic,soal:S.soal,sec:S.sec,useLogo:S.useLogo,logo:S.logo,logoCm:S.logoCm}))
  if(JSON.stringify(d).length>2e5){d.logo=null;d.soal.forEach(q=>q.imgs=[])} // shortcut: gambar besar tidak ikut tersimpan di riwayat
  return d
}

// Kontrak: POST /api/generate -> {sec:{tujuan,teori,...}, soal:["penjelasan", ...]}
export async function generate(){
  try{
    const token=await ensureSession()
    if(!token)return {ok:false,msg:'Isi nama dulu.',blocked:true}
    const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
      body:JSON.stringify({type:S.type,topic:S.topic,matkul:S.c.matkul||'',soal:S.soal.map(q=>({judul:q.j,deskripsi:q.d,code:q.code})),doc:snapshot(),fm:JSON.parse(JSON.stringify(FM))})})
    if(r.status===401){clearSession();auth.name='';auth.admin=false;ui.view='app';return {ok:false,msg:'Sesi habis. Silakan masuk lagi.',blocked:true}}
    if(r.status===429){const d=await r.json().catch(()=>({}));const m=Math.max(1,Math.ceil((d.retryAfter||0)/60));return {ok:false,msg:`Sudah menyusun dokumen dalam 24 jam terakhir. Coba lagi dalam ${m} menit.`,blocked:true}}
    if(!r.ok){const e=await r.json().catch(()=>({}));return {ok:false,msg:'Gagal menyusun: '+(typeof e.error==='string'?e.error:`HTTP ${r.status}`),blocked:true}}
    const d=await r.json()
    for(const [k,v] of Object.entries(d.sec||{}))S.sec[k]=txt(v)
    ;(d.soal||[]).forEach((t,i)=>{if(S.soal[i])S.soal[i].t=txt(t)})
    return {ok:true,id:d.id,msg:'Berhasil disusun. Unduh DOCX untuk menyelesaikan dan menyimpannya di riwayat admin.'}
  }catch(e){
    if(!ui.done)skeleton()
    return {ok:false,msg:`Gagal menyusun: ${String(e.message||e).slice(0,160)}. ${ui.done?'Hasil sebelumnya tetap dipakai.':'Baru kerangka tujuan yang terisi; sisanya tulis manual di preview.'}`}
  }
}

export async function runGen(){
  ui.gen=true;ui.msg='';ui.err=false
  const r=await generate();ui.msg=r.msg;ui.err=!r.ok;if(r.ok){ui.done=true;ui.genId=r.id}ui.gen=false
}
