import {test} from 'node:test'
import assert from 'node:assert/strict'
import session from '../api/session.js'
import generate from '../api/generate.js'
import history from '../api/history.js'

delete process.env.UPSTASH_REDIS_REST_URL
delete process.env.UPSTASH_REDIS_REST_TOKEN
process.env.ADMIN_PASSWORD = 'secret'
process.env.GROQ_API_KEY = 'test'

const res = () => ({statusCode:200,setHeader(){},end(s){this.body=s}})
const req = (method,body={},token='') => ({method,body,headers:token?{authorization:'Bearer '+token}:{}})
const data = r => JSON.parse(r.body)

const realFetch = global.fetch
test.after(() => { global.fetch = realFetch })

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
  global.fetch = async () => ({ok:true,json:async()=>({choices:[{message:{content:'{"sec":{},"soal":[]}'}}]})})
  const user = res(); await session(req('POST',{name:'Siti',deviceId:'dev-b'}),user)
  const admin = res(); await session(req('POST',{adminPassword:'secret'}),admin)
  const ut = data(user).token, at = data(admin).token
  const userReq = t => req('POST',{type:'makalah',topic:t,soal:[],user:'Siti',deviceId:'dev-b'})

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
  global.fetch = async () => ({ok:true,json:async()=>({choices:[{message:{content:'{"sec":{},"soal":[]}'}}]})})
  const admin = res(); await session(req('POST',{adminPassword:'secret'}),admin)
  const at = data(admin).token
  const genReq = (device,topic) => req('POST',{type:'makalah',topic,soal:[],user:'Rani',deviceId:device})

  const gen = res(); await generate(genReq('dev-e','Topik E'),gen)
  assert.equal(gen.statusCode,200)
  const id = data(gen).id
  assert.ok(id)

  const asing = res(); await history(req('POST',{id,user:'Orang Lain',deviceId:'dev-e'}),asing)
  assert.equal(asing.statusCode,403)

  const done = res(); await history(req('POST',{id,user:'Rani',deviceId:'dev-e'}),done)
  assert.equal(done.statusCode,200)

  const rows = res(); await history(req('GET',{},at),rows)
  assert.equal(data(rows).items.find(r=>r.id===id).done,true)

  const lagi = res(); await generate(genReq('dev-baru','Topik F'),lagi)
  assert.equal(lagi.statusCode,429)
})

test('generate gagal melepaskan kuota', async () => {
  global.fetch = async () => ({ok:false,text:async()=>'groq error'})
  const fail = res(); await generate(req('POST',{type:'makalah',topic:'G',soal:[],user:'Dewi',deviceId:'dev-f'}),fail)
  assert.equal(fail.statusCode,502)

  global.fetch = async () => ({ok:true,json:async()=>({choices:[{message:{content:'{"sec":{},"soal":[]}'}}]})})
  const retry = res(); await generate(req('POST',{type:'makalah',topic:'G',soal:[],user:'Dewi',deviceId:'dev-f'}),retry)
  assert.equal(retry.statusCode,200)
})

test('laporan token harian, 7 hari, dan sisa budget', async () => {
  process.env.TOKEN_BUDGET_HARIAN = '1000'
  global.fetch = async () => ({ok:true,json:async()=>({choices:[{message:{content:'{"sec":{},"soal":[]}'}}],usage:{total_tokens:120}})})
  const admin = res(); await session(req('POST',{adminPassword:'secret'}),admin)
  const at = data(admin).token
  const gen = res(); await generate(req('POST',{type:'makalah',topic:'Token',soal:[],user:'TokenUser',deviceId:'dev-token'}),gen)
  assert.equal(gen.statusCode,200)

  const rows = res(); await history(req('GET',{},at),rows)
  const d = data(rows)
  assert.equal(d.items.find(r=>r.topic==='Token').tok,120)
  assert.equal(d.tokens.today,120)
  assert.equal(d.tokens.week,120)
  assert.equal(d.tokens.budget,1000)
  assert.equal(d.tokens.left,880)
})
