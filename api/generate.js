// Vercel serverless. Set env GROQ_API_KEY (dapat gratis di console.groq.com/keys).
export default async function handler(req,res){
  if(req.method!=='POST')return res.status(405).end()
  const key=process.env.GROQ_API_KEY
  if(!key)return res.status(500).json({error:'GROQ_API_KEY belum diset'})
  const {type,topic,matkul,soal=[]}=req.body||{}
  const laprak=type==='laprak'
  const keys=laprak?'tujuan (satu poin per baris), teori, kendala, kesimpulan, saran, pustaka':'latar, rumusan, tujuan (satu poin per baris), kesimpulan, saran, pustaka'
  const prompt=`Tulis ${laprak?'laporan praktikum':'makalah'} berbahasa Indonesia baku untuk mata kuliah "${matkul}" dengan topik "${topic}".
Balas HANYA JSON: {"sec":{${keys}},"soal":[...]}. Semua nilai berupa string.
"soal" berisi ${soal.length} string, urut sesuai input: ${laprak?'penjelasan singkat cara kerja program berdasarkan source code':'isi pembahasan sub-bab'}.
Daftar pustaka: satu referensi per baris, hanya buku/sumber yang benar-ada dan kamu yakin; kalau ragu, kosongkan.
Input: ${JSON.stringify(soal)}`
  const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},body:JSON.stringify({model:'llama-3.3-70b-versatile',response_format:{type:'json_object'},messages:[{role:'user',content:prompt}]})})
  if(!r.ok)return res.status(502).json({error:await r.text()})
  try{res.status(200).json(JSON.parse((await r.json()).choices[0].message.content))}
  catch{res.status(502).json({error:'Respons AI bukan JSON valid'})}
}
