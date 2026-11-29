<script setup>
import {ref,computed,onMounted} from 'vue'
import {api,clearSession} from '../lib/auth.js'
import {auth,ui,S,FM,resetDoc} from '../store.js'
import {exportDocx} from '../lib/docx.js'
import Paper from './Paper.vue'

const items=ref([]),tokens=ref({today:0,yesterday:0,week:0,budget:0,left:null}),busy=ref(false),err=ref(''),selected=ref(null),dlBusy=ref(false),dlErr=ref('')
async function download(){
  dlBusy.value=true;dlErr.value=''
  try{await exportDocx()}catch(e){dlErr.value=e.message}
  dlBusy.value=false
}
let saved=null
const load=async()=>{busy.value=true;err.value='';try{const d=await api('/api/history');items.value=d.items;tokens.value=d.tokens||tokens.value}catch(e){err.value=e.message}busy.value=false}
const fmt=n=>Number(n||0).toLocaleString('id-ID')
onMounted(load)
const stats=computed(()=>({
  total:items.value.length,
  users:new Set(items.value.map(r=>r.user)).size,
  recent:items.value.filter(r=>r.done&&Date.now()-r.doneAt<86400000).length
}))
const when=t=>new Date(t).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'})

function open(r){
  saved={S:JSON.parse(JSON.stringify(S)),FM:{...FM}}
  for(const k of Object.keys(S))delete S[k]
  Object.assign(S,{type:'laprak',c:{},topic:'',soal:[],sec:{},useLogo:false,logo:null,logoCm:3},JSON.parse(JSON.stringify(r.doc||{})))
  if(r.fm){for(const k of Object.keys(FM))delete FM[k];Object.assign(FM,r.fm)}
  selected.value=r
}
function close(){
  if(!saved)return
  for(const k of Object.keys(S))delete S[k];Object.assign(S,saved.S)
  for(const k of Object.keys(FM))delete FM[k];Object.assign(FM,saved.FM)
  saved=null;selected.value=null
}
function back(){close();ui.view='app'}
function logout(){
  close();resetDoc();api('/api/session',{method:'DELETE'}).catch(()=>{});clearSession();auth.name='';auth.admin=false;ui.step=0;ui.max=0;ui.done=false;ui.genId='';ui.view='app'
}
</script>
<template>
<div class="min-h-screen">
  <header class="print:hidden sticky top-0 z-10 bg-page/90 backdrop-blur border-b border-line">
    <div class="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-3">
      <button type="button" class="wordmark text-xl" @click="back">ngemakalah</button>
      <div class="flex items-center gap-2 text-[13px]">
        <span class="text-mute">admin</span>
        <button type="button" class="btn" @click="load" :disabled="busy">Muat ulang</button>
        <button type="button" class="btn-pri" @click="back">Buat dokumen</button>
        <button type="button" class="lnk" @click="logout">Keluar</button>
      </div>
    </div>
  </header>
  <main class="mx-auto max-w-6xl px-4 py-8">
    <h1 class="step-h">Dashboard admin</h1>
    <p class="step-p">Aktivitas pembuat dan dokumen yang baru saja disusun.</p>
    <p v-if="err" role="alert" class="text-[13px] text-err mb-4">{{err}}</p>

    <template v-if="!selected">
      <div class="grid grid-cols-3 gap-3 mb-6">
        <div class="bg-white border border-line rounded-sm p-4"><b class="block text-2xl">{{stats.total}}</b><span class="text-[13px] text-mute">Dokumen tercatat</span></div>
        <div class="bg-white border border-line rounded-sm p-4"><b class="block text-2xl">{{stats.users}}</b><span class="text-[13px] text-mute">Pembuat unik</span></div>
        <div class="bg-white border border-line rounded-sm p-4"><b class="block text-2xl">{{stats.recent}}</b><span class="text-[13px] text-mute">Selesai 24 jam</span></div>
      </div>
      <h2 class="text-[13px] text-mute mb-2">Pemakaian token (WIB)</h2>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div class="bg-white border border-line rounded-sm p-4"><b class="block text-2xl">{{fmt(tokens.today)}}</b><span class="text-[13px] text-mute">Hari ini</span></div>
        <div class="bg-white border border-line rounded-sm p-4"><b class="block text-2xl">{{fmt(tokens.yesterday)}}</b><span class="text-[13px] text-mute">Kemarin</span></div>
        <div class="bg-white border border-line rounded-sm p-4"><b class="block text-2xl">{{fmt(tokens.week)}}</b><span class="text-[13px] text-mute">7 hari terakhir</span></div>
        <div class="bg-white border border-line rounded-sm p-4"><b class="block text-2xl">{{tokens.left===null?'—':fmt(tokens.left)}}</b><span class="text-[13px] text-mute">Sisa budget harian{{tokens.budget?' / '+fmt(tokens.budget):''}}</span></div>
      </div>
      <div class="bg-white border border-line rounded-sm overflow-x-auto">
        <table class="w-full text-[13px] text-left">
          <thead class="text-mute border-b border-line"><tr><th class="p-3">Waktu (WIB)</th><th class="p-3">User</th><th class="p-3">Jenis</th><th class="p-3">Topik</th><th class="p-3">Status</th><th class="p-3"></th></tr></thead>
          <tbody>
            <tr v-for="r in items" :key="r.id" class="border-b border-line last:border-0">
              <td class="p-3 whitespace-nowrap text-mute">{{when(r.at)}}</td>
              <td class="p-3">{{r.user}}</td>
              <td class="p-3">{{r.type==='laprak'?'Laprak':'Makalah'}}</td>
              <td class="p-3">{{r.topic||'-'}}</td>
              <td class="p-3"><span :class="r.done?'text-ink':'text-mute'">{{r.done?'Selesai':'Belum diunduh'}}</span></td>
              <td class="p-3"><button type="button" class="lnk" @click="open(r)">Lihat</button></td>
            </tr>
            <tr v-if="!items.length"><td colspan="6" class="p-6 text-center text-mute">Belum ada dokumen yang tersimpan.</td></tr>
          </tbody>
        </table>
      </div>
    </template>

    <template v-else>
      <div class="flex flex-wrap items-center gap-3 mb-5 print:hidden">
        <button type="button" class="btn" @click="close">Kembali ke daftar</button>
        <button type="button" class="btn-pri" :disabled="dlBusy" @click="download">{{dlBusy?'Menyiapkan…':'Unduh DOCX'}}</button>
        <b>{{selected.user}} · {{selected.type==='laprak'?'Laporan praktikum':'Makalah'}}</b>
        <span class="text-[13px] text-mute">{{when(selected.at)}} — pratinjau dari riwayat, edit tidak disimpan.</span>
      </div>
      <p v-if="dlErr" role="alert" class="text-[13px] text-err mb-3">{{dlErr}}</p>
      <Paper :scale="0.6"/>
    </template>
  </main>
</div>
</template>
