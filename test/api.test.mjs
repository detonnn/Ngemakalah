import {test} from 'node:test'
import assert from 'node:assert/strict'
import session from '../api/session.js'
import generate from '../api/generate.js'
import history from '../api/history.js'
import {push} from '../server/store.js'

delete process.env.UPSTASH_REDIS_REST_URL
delete process.env.UPSTASH_REDIS_REST_TOKEN
process.env.ADMIN_PASSWORD = 'secret'
process.env.GROQ_API_KEY = 'test'

const res = () => ({statusCode:200,setHeader(){},end(s){this.body=s}})
const req = (method,body={},token='') => ({method,body,headers:token?{authorization:'Bearer '+token}:{}})
const data = r => JSON.parse(r.body)

const realFetch = global.fetch
test.after(() => { global.fetch = realFetch })

const okFetch = () => { global.fetch = async () => ({ok:true,json:async()=>({choices:[{message:{content:'{"sec":{},"soal":[]}'}}]})}) }
async function userToken(name,device){
  const r=res(); await session(req('POST',{name,deviceId:device}),r)
  assert.equal(r.statusCode,200)
  return data(r).token
}
async function adminToken(){
  const r=res(); await session(req('POST',{adminPassword:'secret'}),r)
  assert.equal(r.statusCode,200)
  return data(r).token
}

test('login user vs admin', async () => {
  const user = res(); await session(req('POST',{name:'Budi',deviceId:'dev-a'}),user)
  assert.equal(user.statusCode,200)
  assert.equal(data(user).admin,false)

  const wrong = res(); await session(req('POST',{adminPassword:'salah'}),wrong)
  assert.equal(wrong.statusCode,401)

  const admin = res(); await session(req('POST',{adminPassword:'secret'}),admin)
  assert.equal(admin.statusCode,200)
  assert.equal(data(admin).admin,true)
})

test('limit 24 jam per perangkat, admin lolos, history hanya admin', async () => {
  okFetch()
  const ut = await userToken('Siti','dev-b')
  const at = await adminToken()
  const userReq = t => req('POST',{type:'makalah',topic:t,soal:[]},ut)

  const first = res(); await generate(userReq('A'),first)
  assert.equal(first.statusCode,200)

  const second = res(); await generate(userReq('B'),second)
  assert.equal(second.statusCode,429)
  assert.ok(data(second).retryAfter > 0)

  const bypass = res(); await generate(req('POST',{type:'laprak',topic:'C',soal:[]},at),bypass)
  assert.equal(bypass.statusCode,200)

  const denied = res(); await history(req('GET',{},ut),denied)
  assert.equal(denied.statusCode,403)

  const ok = res(); await history(req('GET',{},at),ok)
  assert.equal(ok.statusCode,200)
  assert.deepEqual(data(ok).items.map(r=>r.topic),['C','A'])
})

test('selesai saat unduh tercatat di history dan mengunci kuota 24 jam', async () => {
  global.fetch = async () => ({ok:true,json:async()=>({choices:[{message:{content:'{"sec":{"pustaka":"Referensi lengkap"},"soal":["Isi pembahasan lengkap"]}'}}]})})
  const at = await adminToken()
  const rt = await userToken('Rani','dev-e')
  const genReq = (topic,token=rt) => req('POST',{type:'makalah',topic,soal:[{judul:'Sub bab',deskripsi:'',code:''}]},token)

  const gen = res(); await generate(genReq('Topik E'),gen)
  assert.equal(gen.statusCode,200)
  const id = data(gen).id
  assert.ok(id)

  const other = await userToken('Orang Lain','dev-e')
  const asing = res(); await history(req('POST',{id},other),asing)
  assert.equal(asing.statusCode,403)

  const done = res(); await history(req('POST',{id},rt),done)
  assert.equal(done.statusCode,200)

  const rows = res(); await history(req('GET',{},at),rows)
  const row = data(rows).items.find(r=>r.id===id)
  assert.equal(row.done,true)
  assert.equal(row.doc.sec.pustaka,'Referensi lengkap')
  assert.equal(row.doc.soal[0].t,'Isi pembahasan lengkap')

  const baru = await userToken('Rani','dev-baru')
  const lagi = res(); await generate(genReq('Topik F',baru),lagi)
  assert.equal(lagi.statusCode,429)
})

test('generate gagal melepaskan kuota', async () => {
  global.fetch = async () => ({ok:false,text:async()=>'groq error'})
  const t = await userToken('Dewi','dev-f')
  const fail = res(); await generate(req('POST',{type:'makalah',topic:'G',soal:[]},t),fail)
  assert.equal(fail.statusCode,502)

  okFetch()
  const retry = res(); await generate(req('POST',{type:'makalah',topic:'G',soal:[]},t),retry)
  assert.equal(retry.statusCode,200)
})

test('laporan token harian, 7 hari, dan sisa budget', async () => {
  process.env.TOKEN_BUDGET_HARIAN = '1000'
  global.fetch = async () => ({ok:true,json:async()=>({choices:[{message:{content:'{"sec":{},"soal":[]}'}}],usage:{total_tokens:120}})})
  const at = await adminToken()
  const t = await userToken('TokenUser','dev-token')
  const gen = res(); await generate(req('POST',{type:'makalah',topic:'Token',soal:[]},t),gen)
  assert.equal(gen.statusCode,200)

  const rows = res(); await history(req('GET',{},at),rows)
  const d = data(rows)
  assert.equal(d.items.find(r=>r.topic==='Token').tok,120)
  assert.equal(d.tokens.today,120)
  assert.equal(d.tokens.week,120)
  assert.equal(d.tokens.budget,1000)
  assert.equal(d.tokens.left,880)
})

test('generate dan tandai selesai wajib sesi', async () => {
  okFetch()
  const noToken = res(); await generate(req('POST',{type:'makalah',topic:'X',soal:[],user:'Hacker',deviceId:'dev-x'}),noToken)
  assert.equal(noToken.statusCode,401)

  const post = res(); await history(req('POST',{id:'x',user:'Hacker',deviceId:'dev-x'}),post)
  assert.equal(post.statusCode,401)
})

test('body null tidak merusak endpoint', async () => {
  const s = res(); await session(req('POST',null),s)
  assert.equal(s.statusCode,400)
  const g = res(); await generate(req('POST',null),g)
  assert.equal(g.statusCode,401)
  const h = res(); await history(req('POST',null),h)
  assert.equal(h.statusCode,401)
})

test('reservasi kuota atomik untuk request bersamaan', async () => {
  okFetch()
  const t = await userToken('Bersama','dev-race')
  const r1 = res(), r2 = res()
  await Promise.all([
    generate(req('POST',{type:'makalah',topic:'Race1',soal:[]},t),r1),
    generate(req('POST',{type:'makalah',topic:'Race2',soal:[]},t),r2)
  ])
  assert.deepEqual([r1.statusCode,r2.statusCode].sort(),[200,429])
})

test('tandai selesai pada riwayat ke-100 ke atas', async () => {
  okFetch()
  for(let i=0;i<100;i++)await push('history',JSON.stringify({id:'old-'+i,at:Date.now(),user:'old',d:'old',tok:0,done:false}))
  const t = await userToken('Jauh','dev-jauh')
  const gen = res(); await generate(req('POST',{type:'makalah',topic:'Row100',soal:[]},t),gen)
  assert.equal(gen.statusCode,200)
  const done = res(); await history(req('POST',{id:data(gen).id},t),done)
  assert.equal(done.statusCode,200)
})
