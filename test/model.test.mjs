import {test} from 'node:test'
import assert from 'node:assert/strict'
import {S,FM} from '../src/store.js'
import {model} from '../src/lib/model.js'

test('daftar isi memuat judul, titik, dan nomor halaman', () => {
  S.type='makalah'; S.topic='Topik uji'
  S.soal=[{id:1,j:'Sub bab',d:'',code:'',imgs:[],t:'Isi'}]
  FM.numFrom='cover'
  const toc=model().filter(b=>b.t==='toc')
  assert.deepEqual(toc.slice(0,2).map(e=>[e.x,e.page]),[['Kata Pengantar',2],['Daftar Isi',3]])
  assert.equal(toc.find(e=>e.x==='BAB I PENDAHULUAN').page,4)
  assert.equal(toc.find(e=>e.x==='BAB II PEMBAHASAN').page,5)
})

test('nomor halaman mulai ulang di isi kalau diatur demikian', () => {
  S.type='laprak'; S.topic='Praktikum uji'
  S.soal=[]
  FM.numFrom='isi'
  const toc=model().filter(b=>b.t==='toc')
  assert.equal(toc[0].page,'')
  assert.equal(toc.find(e=>e.x===S.topic).page,1)
})

test('setiap bab mulai di halaman baru', () => {
  S.type='makalah'; S.topic='Topik uji'
  S.soal=[{id:1,j:'Sub bab',d:'',code:'',imgs:[],t:'Isi'}]
  FM.numFrom='cover'
  assert.deepEqual(model().filter(b=>b.pb).map(b=>b.x),
    ['Kata Pengantar','Daftar Isi','BAB I PENDAHULUAN','BAB II PEMBAHASAN','BAB III PENUTUP','DAFTAR PUSTAKA'])
})
